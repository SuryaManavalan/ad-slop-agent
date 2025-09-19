const path = require('path');
const { textToSpeech } = require('./utils/textToSpeech');
const { generateTranscript } = require('./utils/transcriptGenerator');
const { createVideoWithVoiceover, getMediaInfo, checkFFmpegInstallation } = require('./utils/videoEditor');

// Directory paths for reference
const voiceDir = path.join(__dirname, 'files', 'voice');
const clipsDir = path.join(__dirname, 'files', 'clips');
const audioDir = path.join(__dirname, 'files', 'audio');
const outputDir = path.join(__dirname, 'files', 'output');

// Example usage
async function example() {
  try {
    // Check if FFmpeg is installed
    console.log('\n--- Checking FFmpeg Installation ---');
    const ffmpegInstalled = await checkFFmpegInstallation();
    if (!ffmpegInstalled) {
      console.log('⚠️  FFmpeg is not installed. Please install FFmpeg to use video editing features.');
      console.log('   Ubuntu/Debian: sudo apt install ffmpeg');
      console.log('   macOS: brew install ffmpeg');
      console.log('   Windows: Download from https://ffmpeg.org/');
    } else {
      console.log('✅ FFmpeg is installed and ready!');
    }
    
    // Show available media files
    console.log('\n--- Available Media Files ---');
    const mediaInfo = await getMediaInfo();
    console.log(`Found ${mediaInfo.totalClips} video clips:`, mediaInfo.clips);
    console.log(`Found ${mediaInfo.totalVoiceovers} voiceover files:`, mediaInfo.voiceovers);
    console.log(`Found ${mediaInfo.totalBackgroundMusic} background music files:`, mediaInfo.backgroundMusic);
    
    // Generate a transcript for a 10-second ad
    console.log('\n--- Generating Transcript ---');
    const clipDescriptions = [
      "an dumb man trying to apply to jobs manually, and looks stupid",
      "an dumb manplaying dumb clapping games with his friends, but having more fun",
    ];
    
    const transcript = await generateTranscript(10, clipDescriptions);
    console.log('Generated transcript:');
    console.log(transcript);
    
    // Convert the generated transcript to speech
    console.log('\n--- Converting Transcript to Speech ---');
    const mp3Path = await textToSpeech(transcript, 'earlybird_ad', 'nova');
    console.log('Generated voiceover at:', mp3Path);
    
    // Create final video with voiceover and background music (only if FFmpeg is available)
    if (ffmpegInstalled && mediaInfo.totalClips > 0) {
      console.log('\n--- Creating Final Video with Background Music ---');
      const videoPath = await createVideoWithVoiceover('earlybird_final_ad', {
        mp3FileName: 'earlybird_ad',
        includeBackgroundMusic: true,
        backgroundMusicVolume: 0.05, // Quieter background music
        voiceoverVolume: 1.7 // Louder voiceover for clarity
      });
      console.log('Final video created at:', videoPath);
    } else if (!ffmpegInstalled) {
      console.log('\n--- Skipping Video Creation ---');
      console.log('Install FFmpeg to create the final video with voiceover overlay.');
    } else {
      console.log('\n--- Skipping Video Creation ---');
      console.log('No video clips found in the clips directory.');
    }
    
    console.log('\n✅ Workflow complete!');
    console.log('Directories:');
    console.log('  Clips:', clipsDir);
    console.log('  Voice:', voiceDir);
    console.log('  Audio:', audioDir);
    console.log('  Output:', outputDir);
  } catch (error) {
    if (error.message.includes('API key')) {
      console.log('Please set your OPENAI_API_KEY environment variable in a .env file');
    } else {
      console.error('Example error:', error);
    }
  }
}

// Run example if this file is executed directly
if (require.main === module) {
  example();
}