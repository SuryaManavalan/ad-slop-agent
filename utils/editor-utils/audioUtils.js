const path = require('path');
const { getAudioDuration } = require('./ffmpegUtils');
const { getMP3Files } = require('./fileUtils');

/**
 * Select a random background music segment
 * @param {string} audioDir - Path to the audio directory
 * @param {number} targetDuration - Desired duration in seconds
 * @returns {Promise<Object|null>} - Object with file path, start time, and duration, or null if no audio files
 */
async function selectRandomBackgroundMusic(audioDir, targetDuration) {
  try {
    const mp3Files = await getMP3Files(audioDir);
    if (mp3Files.length === 0) {
      return null;
    }
    
    // Select a random MP3 file
    const randomFile = mp3Files[Math.floor(Math.random() * mp3Files.length)];
    
    // Get the duration of the selected file
    const audioDuration = await getAudioDuration(randomFile);
    
    // If the audio file is shorter than target, use the whole file
    if (audioDuration <= targetDuration) {
      return {
        filePath: randomFile,
        startTime: 0,
        duration: audioDuration
      };
    }
    
    // Select a random start time that allows for the full target duration
    const maxStartTime = audioDuration - targetDuration;
    const randomStartTime = Math.random() * maxStartTime;
    
    return {
      filePath: randomFile,
      startTime: randomStartTime,
      duration: targetDuration
    };
  } catch (error) {
    console.warn(`Warning: Could not select background music: ${error.message}`);
    return null;
  }
}

/**
 * Create a background music segment
 * @param {Object} backgroundMusic - Background music info
 * @param {string} outputPath - Path for the background music file
 * @param {Function} runFFmpeg - FFmpeg runner function
 * @returns {Promise<void>}
 */
async function createBackgroundMusicSegment(backgroundMusic, outputPath, runFFmpeg) {
  await runFFmpeg([
    '-i', backgroundMusic.filePath,
    '-ss', backgroundMusic.startTime.toString(),
    '-t', backgroundMusic.duration.toString(),
    '-c:a', 'mp3',
    '-y',
    outputPath
  ], 'Extracting background music segment');
}

/**
 * Mix voiceover and background music
 * @param {string} voiceoverPath - Path to voiceover file
 * @param {string} backgroundPath - Path to background music file
 * @param {string} outputPath - Path for mixed audio output
 * @param {number} voiceoverVolume - Voiceover volume (0.0-1.0+)
 * @param {number} backgroundVolume - Background music volume (0.0-1.0)
 * @param {Function} runFFmpeg - FFmpeg runner function
 * @returns {Promise<void>}
 */
async function mixAudio(voiceoverPath, backgroundPath, outputPath, voiceoverVolume, backgroundVolume, runFFmpeg) {
  await runFFmpeg([
    '-i', voiceoverPath,
    '-i', backgroundPath,
    '-filter_complex',
    `[0:a]volume=${voiceoverVolume}[voice];[1:a]volume=${backgroundVolume}[bg];[voice][bg]amix=inputs=2:duration=shortest[out]`,
    '-map', '[out]',
    '-c:a', 'mp3',
    '-y',
    outputPath
  ], 'Mixing voiceover with background music');
}

/**
 * Add audio to video
 * @param {string} videoPath - Path to video file
 * @param {string} audioPath - Path to audio file
 * @param {string} outputPath - Path for final video output
 * @param {Function} runFFmpeg - FFmpeg runner function
 * @returns {Promise<void>}
 */
async function addAudioToVideo(videoPath, audioPath, outputPath, runFFmpeg) {
  await runFFmpeg([
    '-i', videoPath,
    '-i', audioPath,
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-shortest',
    '-y',
    outputPath
  ], 'Adding audio to video');
}

module.exports = {
  selectRandomBackgroundMusic,
  createBackgroundMusicSegment,
  mixAudio,
  addAudioToVideo
};