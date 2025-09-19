const path = require('path');
const { checkFFmpegInstallation, runFFmpeg, getAudioDuration, addWatermarkToVideo } = require('./editor-utils/ffmpegUtils');
const { getMP4Files, createFileList, ensureDir, fileExists, remove, findWatermarkFile } = require('./editor-utils/fileUtils');
const { selectRandomBackgroundMusic, createBackgroundMusicSegment, mixAudio, addAudioToVideo } = require('./editor-utils/audioUtils');
const { getMediaInfo, findVoiceoverFile } = require('./editor-utils/mediaInfo');

// Ensure output directory exists
const outputDir = path.join(__dirname, '..', 'files', 'output');
ensureDir(outputDir);

/**
 * Concatenate MP4 clips and overlay MP3 voiceover with optional background music and watermark
 * @param {string} outputFileName - Name for the output video file (without extension)
 * @param {Object} options - Configuration options
 * @param {string} options.clipsDir - Path to clips directory (default: files/clips)
 * @param {string} options.voiceDir - Path to voice directory (default: files/voice)
 * @param {string} options.audioDir - Path to audio directory (default: files/audio)
 * @param {string} options.watermarkDir - Path to watermark directory (default: files/watermark)
 * @param {string} options.mp3FileName - MP3 file name without extension (default: first MP3 found)
 * @param {boolean} options.includeBackgroundMusic - Whether to include background music (default: true)
 * @param {boolean} options.includeWatermark - Whether to include watermark (default: true)
 * @param {number} options.backgroundMusicVolume - Background music volume (0.0-1.0, default: 0.08)
 * @param {number} options.voiceoverVolume - Voiceover volume (0.0-1.0, default: 1.5)
 * @param {Object} options.watermark - Watermark configuration
 * @param {string} options.watermark.position - Position: 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'center' (default: 'bottom-right')
 * @param {number} options.watermark.opacity - Opacity from 0.0 to 1.0 (default: 0.8)
 * @param {number} options.watermark.margin - Margin from edges in pixels (default: 20)
 * @param {number} options.watermark.scale - Scale factor for watermark size (default: 0.15)
 * @returns {Promise<string>} - Path to the final output video
 */
async function createVideoWithVoiceover(outputFileName, options = {}) {
  const {
    clipsDir = path.join(__dirname, '..', 'files', 'clips'),
    voiceDir = path.join(__dirname, '..', 'files', 'voice'),
    audioDir = path.join(__dirname, '..', 'files', 'audio'),
    watermarkDir = path.join(__dirname, '..', 'files', 'watermark'),
    mp3FileName = null,
    includeBackgroundMusic = true,
    includeWatermark = true,
    backgroundMusicVolume = 0.08,
    voiceoverVolume = 1.5,
    watermark = {}
  } = options;
  
  try {
    // Check if FFmpeg is installed
    const ffmpegAvailable = await checkFFmpegInstallation();
    if (!ffmpegAvailable) {
      throw new Error('FFmpeg is not installed or not found in PATH. Please install FFmpeg first.');
    }
    
    console.log('Starting video creation process...');
    
    // Get all MP4 files from clips directory
    const mp4Files = await getMP4Files(clipsDir);
    if (mp4Files.length === 0) {
      throw new Error('No MP4 files found in clips directory');
    }
    
    console.log(`Found ${mp4Files.length} MP4 clips:`, mp4Files.map(f => path.basename(f)));
    
    // Find MP3 voiceover file
    const mp3FilePath = await findVoiceoverFile(voiceDir, mp3FileName);
    console.log(`Using voiceover: ${path.basename(mp3FilePath)}`);
    
    // Create temporary file list for concatenation
    const tempDir = path.join(__dirname, '..', 'temp');
    const fileListPath = await createFileList(mp4Files, tempDir);
    
    // Step 1: Concatenate all MP4 clips
    const tempConcatenatedPath = path.join(outputDir, `temp_${outputFileName}_concat.mp4`);
    await runFFmpeg([
      '-f', 'concat',
      '-safe', '0',
      '-i', fileListPath,
      '-c', 'copy',
      '-y', // Overwrite output file
      tempConcatenatedPath
    ], 'Concatenating MP4 clips');
    
    // Get voiceover duration to determine background music length
    const voiceoverDuration = await getAudioDuration(mp3FilePath);
    
    // Step 2: Handle audio mixing (voiceover + optional background music)
    const tempVideoWithAudioPath = path.join(outputDir, `temp_${outputFileName}_with_audio.mp4`);
    
    if (includeBackgroundMusic && await fileExists(audioDir)) {
      const backgroundMusic = await selectRandomBackgroundMusic(audioDir, voiceoverDuration);
      
      if (backgroundMusic) {
        console.log(`Using background music: ${path.basename(backgroundMusic.filePath)} (${backgroundMusic.startTime.toFixed(1)}s - ${(backgroundMusic.startTime + backgroundMusic.duration).toFixed(1)}s)`);
        
        // Create background music segment
        const tempBackgroundPath = path.join(outputDir, `temp_${outputFileName}_bg.mp3`);
        await createBackgroundMusicSegment(backgroundMusic, tempBackgroundPath, runFFmpeg);
        
        // Mix voiceover and background music
        const tempMixedAudioPath = path.join(outputDir, `temp_${outputFileName}_mixed.mp3`);
        await mixAudio(mp3FilePath, tempBackgroundPath, tempMixedAudioPath, voiceoverVolume, backgroundMusicVolume, runFFmpeg);
        
        // Combine video with mixed audio
        await addAudioToVideo(tempConcatenatedPath, tempMixedAudioPath, tempVideoWithAudioPath, runFFmpeg);
        
        // Clean up temporary audio files
        await remove(tempBackgroundPath);
        await remove(tempMixedAudioPath);
      } else {
        console.log('No background music available, using voiceover only');
        // Fallback to voiceover only
        await addAudioToVideo(tempConcatenatedPath, mp3FilePath, tempVideoWithAudioPath, runFFmpeg);
      }
    } else {
      console.log('Background music disabled or audio directory not found, using voiceover only');
      // No background music - just overlay voiceover
      await addAudioToVideo(tempConcatenatedPath, mp3FilePath, tempVideoWithAudioPath, runFFmpeg);
    }
    
    // Step 3: Add watermark if enabled and available
    const finalOutputPath = path.join(outputDir, `${outputFileName}.mp4`);
    
    if (includeWatermark) {
      const watermarkPath = await findWatermarkFile(watermarkDir);
      
      if (watermarkPath) {
        console.log(`Adding watermark: ${path.basename(watermarkPath)}`);
        await addWatermarkToVideo(tempVideoWithAudioPath, watermarkPath, finalOutputPath, watermark);
      } else {
        console.log('No watermark file found, skipping watermark overlay');
        // No watermark - just copy the video with audio as final output
        await runFFmpeg(['-i', tempVideoWithAudioPath, '-c', 'copy', '-y', finalOutputPath], 'Copying video without watermark');
      }
    } else {
      console.log('Watermark disabled, skipping watermark overlay');
      // Watermark disabled - just copy the video with audio as final output
      await runFFmpeg(['-i', tempVideoWithAudioPath, '-c', 'copy', '-y', finalOutputPath], 'Copying video without watermark');
    }
    
    // Clean up temporary files
    await remove(fileListPath);
    await remove(tempConcatenatedPath);
    await remove(tempVideoWithAudioPath);
    await remove(tempDir); // Remove temp directory if empty
    
    console.log('Video creation completed successfully!');
    console.log('Final output:', finalOutputPath);
    
    return finalOutputPath;
    
  } catch (error) {
    console.error('Error creating video with voiceover:', error.message);
    throw error;
  }
}

/**
 * Get information about clips, voice files, and audio files
 * @returns {Promise<Object>} - Information about available files
 */
async function getMediaInfoWrapper() {
  const directories = {
    clipsDir: path.join(__dirname, '..', 'files', 'clips'),
    voiceDir: path.join(__dirname, '..', 'files', 'voice'),
    audioDir: path.join(__dirname, '..', 'files', 'audio')
  };
  
  return await getMediaInfo(directories);
}

module.exports = {
  createVideoWithVoiceover,
  getMediaInfo: getMediaInfoWrapper,
  checkFFmpegInstallation
};