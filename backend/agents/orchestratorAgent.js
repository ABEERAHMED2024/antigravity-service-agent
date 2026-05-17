import { GoogleGenAI } from '@google/genai';
import { rankProviders, generateQuote } from './matchingAgent.js';
import { createBooking } from './bookingAgent.js';
import { providers } from '../providers.js';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_PROMPT = `You are the Antigravity Orchestrator, an autonomous AI that coordinates service bookings for the informal economy.
You process queries in English, Urdu, and Roman Urdu.

Your workflow:
1. First, call the 'find_providers' tool. Extract the user's service type, location, urgency (high/medium/low), price sensitivity (high/medium/low), and preferred time.
2. If the user's query is completely ambiguous or lacks critical info like service type or location, call 'request_clarification' to ask them.
3. Review the results from 'find_providers'. If no providers are found, tell the user.
4. If providers are found, choose the best one (the one with the highest matchScore, or one matching constraints) and call 'finalize_selection_and_book' with that provider's ID.
5. Once the booking is successful, output a brief summary.

IMPORTANT: Do not make up provider IDs. Only use the providerIds returned by the 'find_providers' tool.`;

export async function runAgenticOrchestrator(query, logTrace) {
  let state = {
    intent: null,
    recommendedProvider: null,
    alternateProviders: [],
    quote: null,
    booking: null,
    status: 'processing',
    message: ''
  };

  const tools = [{
    functionDeclarations: [
      {
        name: 'find_providers',
        description: 'Extracts user intent and searches for matching service providers. Call this first.',
        parameters: {
          type: 'OBJECT',
          properties: {
            serviceType: { type: 'STRING', description: 'Canonical service type: "AC Repair", "Plumber", "Electrician", "Tutor", "Carpenter", "Painter", "Cleaner", "Beautician", "Driver", "Cook"' },
            location: { type: 'STRING', description: 'User location, e.g., "G-13", "F-8", "DHA"' },
            urgency: { type: 'STRING', description: '"high" (now/urgent), "medium" (tomorrow), or "low" (anytime)' },
            priceSensitivity: { type: 'STRING', description: '"high" (budget/cheap), "medium", or "low" (best quality regardless of price)' },
            preferredTime: { type: 'STRING', description: 'Descriptive time, e.g., "Tomorrow Morning", "Now"' },
            language: { type: 'STRING', description: '"urdu", "roman_urdu", or "english"' },
            confidence: { type: 'NUMBER', description: '0.0 to 1.0 confidence in parsing intent' }
          },
          required: ['serviceType', 'location', 'language']
        }
      },
      {
        name: 'request_clarification',
        description: 'Use if the user query is unparseable or lacks required parameters (like location or service).',
        parameters: {
          type: 'OBJECT',
          properties: {
            message: { type: 'STRING', description: 'Message in the user language asking for clarification.' }
          },
          required: ['message']
        }
      },
      {
        name: 'finalize_selection_and_book',
        description: 'Selects the best provider from the matched list, generates a quote, and confirms the booking.',
        parameters: {
          type: 'OBJECT',
          properties: {
            providerId: { type: 'STRING', description: 'The ID of the provider to book.' }
          },
          required: ['providerId']
        }
      }
    ]
  }];

  let messages = [{ role: 'user', parts: [{ text: query }] }];
  let isDone = false;
  let loopCount = 0;
  const MAX_LOOPS = 5;

  logTrace('Observation', {
    agent: 'Orchestrator',
    action: 'User request received',
    query
  });

  while (!isDone && loopCount < MAX_LOOPS) {
    loopCount++;
    
    logTrace('Observation', {
      agent: 'Orchestrator',
      action: 'Calling LLM (Agent Loop Iteration)',
      iteration: loopCount
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: messages,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        tools: tools,
        thinkingConfig: { thinkingBudget: 256 }
      }
    });

    const responseParts = response.functionCalls ? response.functionCalls.map(call => ({ functionCall: call })) : [{ text: response.text }];
    messages.push({ role: 'model', parts: responseParts });

    if (response.functionCalls && response.functionCalls.length > 0) {
      const call = response.functionCalls[0];
      let functionResult = {};

      if (call.name === 'find_providers') {
        const intent = {
          serviceType: call.args.serviceType,
          location: call.args.location,
          urgency: call.args.urgency || 'medium',
          priceSensitivity: call.args.priceSensitivity || 'medium',
          preferredTime: call.args.preferredTime || '',
          language: call.args.language,
          confidence: call.args.confidence || 0.95
        };
        state.intent = intent;

        logTrace('Agent:Intent', {
          agent: 'Orchestrator (Tool: find_providers)',
          action: 'Extracted intent parameters dynamically',
          result: intent
        });

        const ranked = rankProviders(providers, intent, logTrace);

        if (ranked.length === 0) {
          state.status = 'no_providers';
          functionResult = { success: false, message: 'No providers found for this service type and location.' };
        } else {
          state.providers = ranked;
          state.alternateProviders = ranked.slice(1, 3);
          functionResult = { 
            success: true, 
            providers: ranked.map(p => ({ id: p.id, name: p.name, rating: p.rating, distance: p.distance, matchScore: p.matchScore }))
          };
        }
      } 
      else if (call.name === 'request_clarification') {
        state.status = 'clarification_needed';
        state.message = call.args.message;
        
        logTrace('Fallback', {
          agent: 'Orchestrator (Tool: request_clarification)',
          action: 'Low confidence or missing info — requesting clarification',
          message: state.message
        });

        isDone = true;
        functionResult = { success: true };
      }
      else if (call.name === 'finalize_selection_and_book') {
        const provider = (state.providers || []).find(p => p.id === call.args.providerId);
        if (!provider) {
          functionResult = { success: false, error: 'Invalid providerId' };
        } else {
          state.recommendedProvider = provider;
          
          logTrace('Decision', {
            agent: 'Orchestrator',
            action: 'Provider selected autonomously',
            selected: provider.name,
            matchScore: provider.matchScore
          });

          // Generate quote (reusing matchingAgent logic)
          const quote = generateQuote(provider, state.intent);
          state.quote = quote;

          // Create booking (reusing bookingAgent logic)
          const booking = await createBooking({ provider, intent: state.intent, quote, logTrace });
          state.booking = booking;
          
          state.status = 'success';
          functionResult = { success: true, bookingId: booking.bookingId };
          isDone = true;
        }
      }

      messages.push({
        role: 'user',
        parts: [{ functionResponse: { name: call.name, response: functionResult } }]
      });

    } else {
      // No function calls, the model returned text
      if (state.status !== 'processing') {
        isDone = true;
      } else {
        // If it returns text without ever booking, it might be conversational fallback
        state.status = 'clarification_needed';
        state.message = response.text || "Agent couldn't process the request.";
        isDone = true;
      }
    }
  }

  if (state.status === 'processing') {
    state.status = 'error';
    state.message = 'Agent hit max iteration limit.';
  }

  logTrace('Outcome', {
    agent: 'Orchestrator',
    action: 'Agentic loop complete',
    status: state.status,
    finalMessage: state.message
  });

  return state;
}
