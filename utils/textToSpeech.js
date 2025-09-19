require('dotenv').config();
const OpenAI = require('openai');
const fs = require('fs-extra');
const path = require('path');

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // Set your API key in environment variables
});

// Ensure voice directory exists
const voiceDir = path.join(__dirname, '..', 'files', 'voice');
fs.ensureDirSync(voiceDir);

/**
 * Convert text to speech and save as MP3
 * @param {string} text - Text to convert to speech
 * @param {string} outputFileName - Name for the output MP3 file (without extension)
 * @param {string} voice - Voice to use (alloy, echo, fable, onyx, nova, shimmer)
 * @returns {Promise<string>} - Path to the saved MP3 file
 */
async function textToSpeech(text, outputFileName, voice = "alloy") {
  try {
    console.log('Converting text to speech...');
    
    const mp3 = await openai.audio.speech.create({
      model: "tts-1",
      voice: voice, // Available voices: alloy, echo, fable, onyx, nova, shimmer
      input: text,
    });
    
    const buffer = Buffer.from(await mp3.arrayBuffer());
    const outputPath = path.join(voiceDir, `${outputFileName}.mp3`);
    
    await fs.writeFile(outputPath, buffer);
    console.log('MP3 saved to:', outputPath);
    
    return outputPath;
  } catch (error) {
    console.error('Error converting text to speech:', error);
    throw error;
  }
}

module.exports = {
  textToSpeech
};