import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config({ path: 'd:/google hackathon  2026/antigravity-service-agent/backend/.env' });

const ai = new GoogleGenAI({});

async function test() {
  let messages = [{ role: 'user', parts: [{ text: 'Find a plumber in F-8' }] }];

  const tools = [{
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
  }];

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: messages,
    config: { tools }
  });

  const call = response.functionCalls[0];
  console.log('Model called:', call.name);

  // Push model's call
  messages.push({ role: 'model', parts: [{ functionCall: call }] });

  // Push our response
  messages.push({
    role: 'user',
    parts: [{
      functionResponse: {
        name: call.name,
        response: { success: true, providers: [{ id: 'p1', name: 'Super Plumber' }] }
      }
    }]
  });

  const response2 = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: messages,
    config: { tools }
  });

  console.log('Model next response:', response2.text);
}
test().catch(console.error);
