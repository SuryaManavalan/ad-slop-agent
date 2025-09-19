const fs = require('fs-extra');
const path = require('path');
const { getMP4Files, getMP3Files, fileExists } = require('./fileUtils');

/**
 * Get information about clips, voice files, and audio files
 * @param {Object} directories - Directory paths
 * @param {string} directories.clipsDir - Path to clips directory
 * @param {string} directories.voiceDir - Path to voice directory
 * @param {string} directories.audioDir - Path to audio directory
 * @returns {Promise<Object>} - Information about available files
 */
async function getMediaInfo(directories) {
  const { clipsDir, voiceDir, audioDir } = directories;
  
  try {
    const mp4Files = await getMP4Files(clipsDir);
    
    // Get voice files
    const voiceFiles = await fs.readdir(voiceDir);
    const mp3VoiceFiles = voiceFiles.filter(file => path.extname(file).toLowerCase() === '.mp3');
    
    // Get background audio files
    let backgroundAudioFiles = [];
    if (await fileExists(audioDir)) {
      backgroundAudioFiles = await getMP3Files(audioDir);
    }
    
    return {
      clips: mp4Files.map(f => path.basename(f)),
      voiceovers: mp3VoiceFiles,
      backgroundMusic: backgroundAudioFiles.map(f => path.basename(f)),
      totalClips: mp4Files.length,
      totalVoiceovers: mp3VoiceFiles.length,
      totalBackgroundMusic: backgroundAudioFiles.length
    };
  } catch (error) {
    return {
      clips: [],
      voiceovers: [],
      backgroundMusic: [],
      totalClips: 0,
      totalVoiceovers: 0,
      totalBackgroundMusic: 0,
      error: error.message
    };
  }
}

/**
 * Find voiceover file
 * @param {string} voiceDir - Path to voice directory
 * @param {string|null} mp3FileName - Specific MP3 file name (without extension) or null for first found
 * @returns {Promise<string>} - Path to the voiceover file
 */
async function findVoiceoverFile(voiceDir, mp3FileName) {
  let mp3FilePath;
  
  if (mp3FileName) {
    mp3FilePath = path.join(voiceDir, `${mp3FileName}.mp3`);
  } else {
    // Find first MP3 file in voice directory
    const voiceFiles = await fs.readdir(voiceDir);
    const mp3Files = voiceFiles.filter(file => path.extname(file).toLowerCase() === '.mp3');
    if (mp3Files.length === 0) {
      throw new Error('No MP3 files found in voice directory');
    }
    mp3FilePath = path.join(voiceDir, mp3Files[0]);
  }
  
  if (!(await fileExists(mp3FilePath))) {
    throw new Error(`MP3 file not found: ${mp3FilePath}`);
  }
  
  return mp3FilePath;
}

module.exports = {
  getMediaInfo,
  findVoiceoverFile
};