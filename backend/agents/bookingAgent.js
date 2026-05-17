import admin from 'firebase-admin';

let db = null;

export function initFirebase() {
  if (admin.apps.length === 0) {
    // Use application default credentials on Cloud Run
    // or the service account JSON from env
    try {
      if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          databaseURL: process.env.FIREBASE_DATABASE_URL,
        });
      } else {
        // Fallback: use application default credentials
        admin.initializeApp({
          credential: admin.credential.applicationDefault(),
          databaseURL: process.env.FIREBASE_DATABASE_URL,
        });
      }
    } catch (e) {
      console.warn('Firebase Admin init failed, using in-memory store:', e.message);
    }
  }
  try {
    db = admin.database();
  } catch {
    db = null;
  }
}

// In-memory fallback store when Firebase isn't configured
const inMemoryBookings = {};

function generateBookingId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = 'BK-';
  for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

function buildTimeSlot(preferredTime) {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const pt = (preferredTime || '').toLowerCase();
  if (pt.includes('now') || pt.includes('abhi')) {
    const slot = new Date(now.getTime() + 45 * 60000); // 45 min from now
    return slot.toLocaleString('en-PK', { timeZone: 'Asia/Karachi', hour12: true });
  }
  if (pt.includes('morning') || pt.includes('subah')) {
    tomorrow.setHours(10, 0, 0, 0);
    return tomorrow.toLocaleString('en-PK', { timeZone: 'Asia/Karachi', hour12: true });
  }
  if (pt.includes('afternoon')) {
    tomorrow.setHours(14, 0, 0, 0);
    return tomorrow.toLocaleString('en-PK', { timeZone: 'Asia/Karachi', hour12: true });
  }
  if (pt.includes('evening') || pt.includes('sham')) {
    tomorrow.setHours(18, 0, 0, 0);
    return tomorrow.toLocaleString('en-PK', { timeZone: 'Asia/Karachi', hour12: true });
  }
  // Default: tomorrow 10 AM
  tomorrow.setHours(10, 0, 0, 0);
  return tomorrow.toLocaleString('en-PK', { timeZone: 'Asia/Karachi', hour12: true });
}

export async function createBooking({ provider, intent, quote, logTrace }) {
  const bookingId = generateBookingId();
  const slot = buildTimeSlot(intent.preferredTime);

  // Calculate reminder time (1 hour before slot)
  const reminderNote = `Reminder scheduled 1 hour before: ${slot}`;

  const booking = {
    bookingId,
    userId: 'guest-user',
    providerId: provider.id,
    providerName: provider.name,
    providerPhone: provider.phone || '+92-XXX-XXXXXXX',
    serviceType: intent.serviceType,
    location: intent.location,
    slot,
    reminderScheduled: reminderNote,
    status: 'confirmed',
    quote,
    createdAt: new Date().toISOString(),
    followUpSent: false,
  };

  logTrace('Agent:Booking', {
    agent: 'Booking Simulation Agent',
    action: 'Creating booking record',
    bookingId,
    provider: provider.name,
    slot,
    status: 'confirmed',
  });

  // Write to Firebase (or in-memory fallback)
  if (db) {
    try {
      await db.ref(`bookings/${bookingId}`).set(booking);
      logTrace('Agent:Booking', {
        agent: 'Booking Simulation Agent',
        action: 'Booking written to Firebase Realtime Database',
        path: `bookings/${bookingId}`,
      });
    } catch (e) {
      console.warn('Firebase write failed, using in-memory:', e.message);
      inMemoryBookings[bookingId] = booking;
    }
  } else {
    inMemoryBookings[bookingId] = booking;
    logTrace('Agent:Booking', {
      agent: 'Booking Simulation Agent',
      action: 'Booking stored in-memory (Firebase not configured)',
      bookingId,
    });
  }

  // Simulate follow-up notification
  logTrace('Agent:Booking', {
    agent: 'Booking Simulation Agent',
    action: 'Follow-up automation triggered',
    reminder: reminderNote,
    confirmationSMS: `Your ${intent.serviceType} appointment is confirmed with ${provider.name} at ${slot}. Total: PKR ${quote.totalPrice}. Booking ID: ${bookingId}`,
  });

  return booking;
}

export async function cancelBooking(bookingId, logTrace) {
  logTrace('Agent:Booking', {
    agent: 'Booking Simulation Agent',
    action: 'Cancellation received — triggering fallback re-matching workflow',
    bookingId,
  });

  const update = { status: 'cancelled', cancelledAt: new Date().toISOString() };

  if (db) {
    try {
      await db.ref(`bookings/${bookingId}`).update(update);
    } catch {
      if (inMemoryBookings[bookingId]) Object.assign(inMemoryBookings[bookingId], update);
    }
  } else if (inMemoryBookings[bookingId]) {
    Object.assign(inMemoryBookings[bookingId], update);
  }

  logTrace('Agent:Booking', {
    agent: 'Booking Simulation Agent',
    action: 'Fallback: Initiating automatic re-matching with next best provider',
    status: 'cancelled',
  });

  return { success: true, bookingId, status: 'cancelled' };
}

export async function getAllBookings() {
  if (db) {
    try {
      const snap = await db.ref('bookings').once('value');
      return snap.val() || {};
    } catch {
      return inMemoryBookings;
    }
  }
  return inMemoryBookings;
}
