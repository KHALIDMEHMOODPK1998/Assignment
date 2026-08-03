const Groq = require('groq-sdk');
const config = require('../config');
const { parseDurationToSeconds } = require('../conversation/validators');

const client = new Groq({ apiKey: config.groqApiKey });

const SYSTEM_PROMPT = `You are an information-extraction engine for a chatbot that collects a user's name, how much time they need, and their age.
From the user's message, extract only the fields that are explicitly present and respond with a JSON object using exactly these keys:
- "name": the person's name as a string, or null if not present.
- "durationText": the raw time-duration phrase such as "3 minutes", "5 min", "1 hour", or null if not present. Vague words like "later", "soon", or "a while" are NOT valid durations, return null for those.
- "age": the age in years as an integer, or null if not present.
Never invent values. If a field is not clearly stated, use null.`;

// Turns free-form text into structured fields. Uses Groq JSON mode for reliability,
// and falls back to a regex duration parser if the model call fails.
async function extract(message) {
  try {
    const completion = await client.chat.completions.create({
      model: config.model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: message },
      ],
    });

    const parsed = JSON.parse(completion.choices[0]?.message?.content || '{}');
    return {
      name: typeof parsed.name === 'string' ? parsed.name.trim() : null,
      durationSeconds: parsed.durationText ? parseDurationToSeconds(parsed.durationText) : null,
      age: parsed.age != null ? parsed.age : null,
    };
  } catch (err) {
    return { name: null, durationSeconds: parseDurationToSeconds(message), age: null };
  }
}

module.exports = { extract };
