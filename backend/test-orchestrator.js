import { runAgenticOrchestrator } from './agents/orchestratorAgent.js';
import { initFirebase } from './agents/bookingAgent.js';
import dotenv from 'dotenv';

dotenv.config();
initFirebase();

async function run() {
  const traces = [];
  const logTrace = (action, details) => {
    traces.push({ action, details });
    console.log(`[TRACE] ${action}:`, details.agent || details.action);
  };

  const query = "Mujhe kal subah G-13 mein AC technician chahiye";
  console.log('Query:', query);

  try {
    const state = await runAgenticOrchestrator(query, logTrace);
    console.log('\nFinal State:');
    console.log('Status:', state.status);
    console.log('Intent:', state.intent);
    console.log('Recommended Provider:', state.recommendedProvider?.name);
    console.log('Quote Total:', state.quote?.totalPrice);
    console.log('Booking ID:', state.booking?.bookingId);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

run();
