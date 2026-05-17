import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { runAgenticOrchestrator } from './agents/orchestratorAgent.js';
import { initFirebase, cancelBooking, getAllBookings } from './agents/bookingAgent.js';

dotenv.config();
initFirebase();

const app = express();
app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────────
// GET /health — Cloud Run health check
// ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Antigravity Service Orchestrator', version: '2.0.0' });
});

// ─────────────────────────────────────────────
// POST /api/orchestrate — Main agent pipeline
// ─────────────────────────────────────────────
app.post('/api/orchestrate', async (req, res) => {
  const { query } = req.body;
  if (!query?.trim()) return res.status(400).json({ status: 'error', message: 'Query is required.' });

  const traces = [];
  const logTrace = (action, details) => {
    traces.push({ timestamp: new Date().toISOString(), action, details });
    console.log(`[TRACE] ${action}:`, JSON.stringify(details, null, 2));
  };

  try {
    const state = await runAgenticOrchestrator(query, logTrace);

    if (state.status === 'clarification_needed') {
      return res.json({
        status: 'clarification_needed',
        message: state.message,
        detectedLanguage: state.intent?.language || 'english',
        traces,
      });
    }

    if (state.status === 'no_providers') {
      return res.json({
        status: 'no_providers',
        message: state.message,
        intent: state.intent,
        traces,
      });
    }

    if (state.status === 'success') {
      return res.json({
        status: 'success',
        intent: state.intent,
        recommendedProvider: state.recommendedProvider,
        alternateProviders: state.alternateProviders,
        quote: state.quote,
        booking: state.booking,
        traces,
      });
    }

    return res.status(500).json({ status: 'error', message: state.message || 'Agent loop failed', traces });
  } catch (error) {
    logTrace('Error', {
      agent: 'Orchestrator',
      action: 'Pipeline error',
      error: error.message,
      stack: error.stack?.split('\n').slice(0, 3).join(' | '),
    });
    return res.status(500).json({ status: 'error', message: 'Agent pipeline failed: ' + error.message, traces });
  }
});

// ─────────────────────────────────────────────
// POST /api/cancel — Booking cancellation + re-match
// ─────────────────────────────────────────────
app.post('/api/cancel', async (req, res) => {
  const { bookingId } = req.body;
  const traces = [];
  const logTrace = (action, details) => traces.push({ timestamp: new Date().toISOString(), action, details });

  const result = await cancelBooking(bookingId, logTrace);
  return res.json({ ...result, traces });
});

// ─────────────────────────────────────────────
// GET /api/bookings — All bookings (for dashboard)
// ─────────────────────────────────────────────
app.get('/api/bookings', async (req, res) => {
  const bookings = await getAllBookings();
  const arr = Object.values(bookings).sort((a, b) =>
    new Date(b.createdAt) - new Date(a.createdAt)
  );
  return res.json({ status: 'success', bookings: arr });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🤖 Antigravity Service Orchestrator running on port ${PORT}`);
  console.log(`📡 Agents: Intent ✓ | Matching ✓ | Booking ✓`);
});
