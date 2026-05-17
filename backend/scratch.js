import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config({ path: 'd:/google hackathon  2026/antigravity-service-agent/backend/.env' });

const ai = new GoogleGenAI({});

async function test() {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: 'Find a plumber in F-8' }] }],
    config: {
      tools: [{
        functionDeclarations: [{
          name: 'find_provider',
          description: 'Finds a provider',
          parameters: {
            type: 'OBJECT',
            properties: {
              serviceType: { type: 'STRING' },
              location: { type: 'STRING' }
            }
          }
        }]
      }]
    }
  });

  console.log(JSON.stringify(response.functionCalls, null, 2));
}
test().catch(console.error);
