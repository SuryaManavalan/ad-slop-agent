require('dotenv').config();
const OpenAI = require('openai');

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // Set your API key in environment variables
});

/**
 * Generate a voiceover transcript using GPT-4o mini
 * @param {number} duration - Duration of the voiceover in seconds
 * @param {string[]} clipDescriptions - Array of clip descriptions (each clip is 5 seconds long)
 * @returns {Promise<string>} - Generated transcript text
 */
async function generateTranscript(duration, clipDescriptions) {
  try {
    console.log(`Generating ${duration}-second transcript for ${clipDescriptions.length} clips...`);
    
    // Validate that the number of clips matches the duration
    const expectedClips = Math.ceil(duration / 5);
    if (clipDescriptions.length !== expectedClips) {
      console.warn(`Warning: Expected ${expectedClips} clips for ${duration} seconds, but got ${clipDescriptions.length} clips`);
    }
    
    // Build the prompt with clip descriptions
    let clipText = '';
    clipDescriptions.forEach((description, index) => {
      clipText += `Clip ${index + 1} (seconds ${index * 5 + 1}-${Math.min((index + 1) * 5, duration)}): ${description}. `;
    });
    
    const prompt = `Generate a ${duration} second voice over transcription for a brainrot style super random catchy ad for EarlyBird (an AI agent that applies for jobs for you). ${clipText}

The transcript should be:
- Exactly ${duration} seconds when read at normal speaking pace
- Brainrot style (Gen Z slang, energetic, meme-worthy)
- Super catchy and attention-grabbing
- Emphasize how EarlyBird automates job applications
- Match the timing and flow of the described clips
- Include natural pauses and emphasis
- NO EMOJIS OR SYMBOLS OF ANY KIND
- NO FORMATTING (no parentheses, timestamps, or special characters)
- PLAIN TEXT ONLY

Return only the raw transcript text with no additional formatting, timestamps, parentheses, or explanations. Just the words that should be spoken.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a creative copywriter specializing in viral, brainrot-style advertisements that appeal to Gen Z. You create catchy, energetic voiceover scripts using ONLY plain text with no emojis, symbols, or formatting whatsoever."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 500,
      temperature: 0.9, // Higher creativity for brainrot style
    });

    const transcript = completion.choices[0].message.content.trim();
    console.log('Transcript generated successfully!');
    
    return transcript;
  } catch (error) {
    console.error('Error generating transcript:', error);
    throw error;
  }
}

module.exports = {
  generateTranscript
};