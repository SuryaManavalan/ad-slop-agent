const { spawn } = require('child_process');

/**
 * Check if FFmpeg is installed on the system
 * @returns {Promise<boolean>} - True if FFmpeg is available
 */
async function checkFFmpegInstallation() {
  return new Promise((resolve) => {
    const ffmpeg = spawn('ffmpeg', ['-version']);
    
    ffmpeg.on('error', () => {
      resolve(false);
    });
    
    ffmpeg.on('close', (code) => {
      resolve(code === 0);
    });
  });
}

/**
 * Run FFmpeg command with proper error handling
 * @param {string[]} args - FFmpeg arguments
 * @param {string} description - Description of the operation for logging
 * @returns {Promise<void>}
 */
function runFFmpeg(args, description) {
  return new Promise((resolve, reject) => {
    console.log(`${description}...`);
    console.log(`Running: ffmpeg ${args.join(' ')}`);
    
    const ffmpeg = spawn('ffmpeg', args);
    
    let stderr = '';
    
    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString();
    });
    
    ffmpeg.on('error', (error) => {
      reject(new Error(`FFmpeg error: ${error.message}`));
    });
    
    ffmpeg.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`FFmpeg failed with code ${code}. Error: ${stderr}`));
      } else {
        console.log(`${description} completed successfully!`);
        resolve();
      }
    });
  });
}

/**
 * Get audio duration using FFprobe
 * @param {string} audioPath - Path to the audio file
 * @returns {Promise<number>} - Duration in seconds
 */
function getAudioDuration(audioPath) {
  return new Promise((resolve, reject) => {
    const ffprobe = spawn('ffprobe', [
      '-v', 'quiet',
      '-show_entries', 'format=duration',
      '-of', 'csv=p=0',
      audioPath
    ]);
    
    let output = '';
    
    ffprobe.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    ffprobe.on('error', (error) => {
      reject(new Error(`FFprobe error: ${error.message}`));
    });
    
    ffprobe.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`FFprobe failed with code ${code}`));
      } else {
        const duration = parseFloat(output.trim());
        resolve(duration);
      }
    });
  });
}

/**
 * Overlay a watermark PNG onto a video
 * @param {string} inputVideoPath - Path to the input video
 * @param {string} watermarkPath - Path to the watermark PNG file
 * @param {string} outputVideoPath - Path for the output video
 * @param {Object} options - Watermark options
 * @param {string} options.position - Position: 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'center' (default: 'bottom-right')
 * @param {number} options.opacity - Opacity from 0.0 to 1.0 (default: 0.8)
 * @param {number} options.margin - Margin from edges in pixels (default: 20)
 * @param {number} options.scale - Scale factor for watermark size (default: 0.15)
 * @returns {Promise<void>}
 */
function addWatermarkToVideo(inputVideoPath, watermarkPath, outputVideoPath, options = {}) {
  return new Promise((resolve, reject) => {
    const {
      position = 'center',
      opacity = 0.8,
      margin = 20,
      scale = 0.6
    } = options;
    
    // Calculate overlay position based on the position option
    let overlayFilter;
    switch (position) {
      case 'top-left':
        overlayFilter = `overlay=${margin}:${margin}`;
        break;
      case 'top-right':
        overlayFilter = `overlay=main_w-overlay_w-${margin}:${margin}`;
        break;
      case 'bottom-left':
        overlayFilter = `overlay=${margin}:main_h-overlay_h-${margin}`;
        break;
      case 'bottom-right':
        overlayFilter = `overlay=main_w-overlay_w-${margin}:main_h-overlay_h-${margin}`;
        break;
      case 'center':
        overlayFilter = `overlay=(main_w-overlay_w)/2:(main_h-overlay_h)/2`;
        break;
      default:
        overlayFilter = `overlay=main_w-overlay_w-${margin}:main_h-overlay_h-${margin}`;
    }
    
    // Build the filter complex for scaling, opacity, and overlay
    const filterComplex = `[1:v]scale=iw*${scale}:ih*${scale},format=rgba,colorchannelmixer=aa=${opacity}[watermark];[0:v][watermark]${overlayFilter}`;
    
    const args = [
      '-i', inputVideoPath,
      '-i', watermarkPath,
      '-filter_complex', filterComplex,
      '-c:a', 'copy', // Copy audio without re-encoding
      '-y', // Overwrite output file
      outputVideoPath
    ];
    
    runFFmpeg(args, 'Adding watermark to video')
      .then(resolve)
      .catch(reject);
  });
}

module.exports = {
  checkFFmpegInstallation,
  runFFmpeg,
  getAudioDuration,
  addWatermarkToVideo
};