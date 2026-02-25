/**
 * Minimal test for Imagen API. Loads .env and calls imagen-3.0-generate-002.
 * Run: node server/test-imagen.js
 */
require('dotenv').config();
const apiKey = process.env.REACT_APP_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('No API key in .env (REACT_APP_GEMINI_API_KEY or GEMINI_API_KEY)');
  process.exit(1);
}

async function main() {
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });
    console.log('Calling Imagen 3 (imagen-3.0-generate-002)...');
    const r = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: 'a red circle',
      config: { numberOfImages: 1, outputMimeType: 'image/jpeg' },
    });
    console.log('SUCCESS', Object.keys(r));
    if (r.generatedImages?.length) console.log('generatedImages[0] keys:', Object.keys(r.generatedImages[0] || {}));
  } catch (e) {
    console.error('FAIL', e.message);
    if (e.stack) console.error(e.stack);
    if (e.response) console.error('response:', e.response);
    if (e.status) console.error('status:', e.status);
  }
}

main();
