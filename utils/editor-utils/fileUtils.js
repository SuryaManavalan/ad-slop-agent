const fs = require('fs-extra');
const path = require('path');

/**
 * Get all files with a specific extension from a directory
 * @param {string} dir - Path to the directory
 * @param {string} extension - File extension (e.g., '.mp4', '.mp3')
 * @returns {Promise<string[]>} - Array of file paths
 */
async function getFilesByExtension(dir, extension) {
  try {
    const files = await fs.readdir(dir);
    const filteredFiles = files
      .filter(file => path.extname(file).toLowerCase() === extension.toLowerCase())
      .map(file => path.join(dir, file));
    
    return filteredFiles;
  } catch (error) {
    throw new Error(`Failed to read directory ${dir}: ${error.message}`);
  }
}

/**
 * Get all MP4 files from the clips directory
 * @param {string} clipsDir - Path to the clips directory
 * @returns {Promise<string[]>} - Array of MP4 file paths
 */
async function getMP4Files(clipsDir) {
  const mp4Files = await getFilesByExtension(clipsDir, '.mp4');
  return mp4Files.sort(); // Sort to ensure consistent order
}

/**
 * Get all MP3 files from the audio directory
 * @param {string} audioDir - Path to the audio directory
 * @returns {Promise<string[]>} - Array of MP3 file paths
 */
async function getMP3Files(audioDir) {
  return await getFilesByExtension(audioDir, '.mp3');
}

/**
 * Find watermark PNG file in the watermark directory
 * @param {string} watermarkDir - Path to the watermark directory
 * @returns {Promise<string|null>} - Path to the first PNG file found, or null if none
 */
async function findWatermarkFile(watermarkDir) {
  try {
    if (!(await fileExists(watermarkDir))) {
      return null;
    }
    
    const pngFiles = await getFilesByExtension(watermarkDir, '.png');
    return pngFiles.length > 0 ? pngFiles[0] : null;
  } catch (error) {
    console.warn(`Could not access watermark directory ${watermarkDir}: ${error.message}`);
    return null;
  }
}

/**
 * Create a temporary file list for FFmpeg concatenation
 * @param {string[]} mp4Files - Array of MP4 file paths
 * @param {string} tempDir - Directory to store temporary files
 * @returns {Promise<string>} - Path to the temporary file list
 */
async function createFileList(mp4Files, tempDir) {
  await fs.ensureDir(tempDir);
  
  const fileListPath = path.join(tempDir, 'filelist.txt');
  const fileListContent = mp4Files
    .map(file => `file '${file.replace(/'/g, "'\"'\"'")}'`) // Escape single quotes
    .join('\n');
  
  await fs.writeFile(fileListPath, fileListContent);
  return fileListPath;
}

/**
 * Ensure directory exists
 * @param {string} dirPath - Path to the directory
 */
async function ensureDir(dirPath) {
  await fs.ensureDir(dirPath);
}

/**
 * Check if a file exists
 * @param {string} filePath - Path to the file
 * @returns {Promise<boolean>} - True if file exists
 */
async function fileExists(filePath) {
  return await fs.pathExists(filePath);
}

/**
 * Remove a file or directory
 * @param {string} path - Path to remove
 */
async function remove(path) {
  await fs.remove(path);
}

module.exports = {
  getFilesByExtension,
  getMP4Files,
  getMP3Files,
  findWatermarkFile,
  createFileList,
  ensureDir,
  fileExists,
  remove
};