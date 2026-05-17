# AI Service Orchestrator for Informal Economy
### Google Antigravity Hackathon — Challenge 2

> **Antigravity**: The AI that brings services to your doorstep — *خدمت آپ کے قدموں میں*

---

## 🏆 Overview

An **Agentic AI System** that automates the complete lifecycle of a service request in Pakistan's informal economy — from a natural-language message to a confirmed booking — using Google's Gemini 2.5 Flash as the Antigravity orchestration core.

Supports **Urdu / Roman Urdu / English** input.

---

## 🤖 System Architecture

```
User Input (any language)
       │
       ▼
┌─────────────────────────────────────────┐
│         ANTIGRAVITY ORCHESTRATOR        │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │  Agent 1: Intent Extractor      │   │
│  │  • Gemini 2.5 Flash (NLU)       │   │
│  │  • Multilingual understanding   │   │
│  │  • Structured intent JSON       │   │
│  └──────────────┬──────────────────┘   │
│                 ▼                       │
│  ┌─────────────────────────────────┐   │
│  │  Agent 2: Provider Matcher      │   │
│  │  • 6-factor weighted scoring    │   │
│  │  • Distance, Rating, Reliability│   │
│  │  • Cancellation risk, Budget    │   │
│  └──────────────┬──────────────────┘   │
│                 ▼                       │
│  ┌─────────────────────────────────┐   │
│  │  Agent 3: Booking Simulator     │   │
│  │  • Firebase Realtime DB write   │   │
│  │  • Confirmation + Reminder      │   │
│  │  • Fallback re-matching         │   │
│  └──────────────┬──────────────────┘   │
│                 ▼                       │
│         Full Trace Log (JSON)           │
└─────────────────────────────────────────┘
       │                    │
       ▼                    ▼
 Mobile App           Firebase DB
 (React Native)     (Bookings Store)
```

---

## 📱 Mobile App Screens

| Screen | Description |
|---|---|
| **Request** | Natural language input → provider match → booking confirmation |
| **Bookings** | Live booking dashboard from Firebase with before/after state |
| **Agent Log** | Full Antigravity reasoning trace with color-coded agent steps |

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Mobile App** | React Native (Expo Router) |
| **AI / LLM** | Google Gemini 2.5 Flash (`@google/genai`) |
| **Backend** | Node.js + Express (multi-agent pipeline) |
| **Database** | Firebase Realtime Database |
| **Hosting** | Google Cloud Run |

---

## 🤖 How Antigravity is Used

Gemini 2.5 Flash is the **core intelligence** of the system:

1. **Intent Extraction**: NLU across 3 languages, handles typos/slang, returns structured JSON with confidence score
2. **Reasoning**: Uses system-instruction prompt engineering to extract: service type, location, urgency, price sensitivity
3. **Decision Making**: The matching algorithm uses Gemini's parsed intent to drive the 6-factor ranking
4. **Trace Logging**: Every agent step is logged and exposed to the mobile app for auditability
5. **Fallback Logic**: Confidence-gating — requests below 55% confidence trigger re-clarification

---

## 🔍 Provider Matching Algorithm (6 Factors)

```
Score = 100
Score -= distance_km × 2          (max -30)    Factor 1: Distance
Score += (rating - 4.0) × 10                   Factor 2: Rating
Score += reliabilityScore × 10                  Factor 3: Reliability
Score -= cancellationRate × 50                  Factor 4: Risk
Score += 15  (if specialization match)          Factor 5: Expertise
Score += 20  (if budget-sensitive & cheap)      Factor 6: Budget Fit
Score += 10  (urgency + close distance)         Urgency Boost
```

---

## 💰 Pricing Engine

Dynamic pricing is computed per request:
- **Base Fee**: Provider's hourly rate
- **Distance Fee**: `distance_km × 25 PKR`
- **Urgency Surge**: +350 PKR if urgency = "high"
- **Night Surcharge**: +200 PKR for late-night slots

---

## ⚙️ Setup

### Backend (Local)
```bash
cd backend
npm install
# .env is already configured
node index.js
# Server starts on port 3001
```

### Mobile App
```bash
cd ..  # root of Expo project
npm install
npx expo start
# Scan QR with Expo Go or run on emulator
```

> **Note**: Update `BACKEND_URL` in `app/(tabs)/index.tsx` and `app/(tabs)/bookings.tsx` to your deployed Cloud Run URL or local backend address.

---

## 🧪 Test Queries

```
"Mujhe kal subah G-13 mein AC technician chahiye, budget nahi hai zyada"
"I need a plumber in F-8 right now, it's urgent"
"kal sham ko F-7 mein electrician chahiye"
"G-11 mein aaj carpenter chahiye"
"Beautician chahiye DHA mein kal morning"
```

---

## 📊 Agent Trace Example

```json
[
  { "action": "Observation", "details": { "agent": "Orchestrator", "query": "Mujhe kal subah G-13..." }},
  { "action": "Agent:Intent", "details": { "agent": "Intent Extraction Agent", "result": { "serviceType": "AC Repair", "location": "G-13", "confidence": 0.97 }}},
  { "action": "Agent:Matching", "details": { "agent": "Provider Matching Agent", "topProvider": "Asad Technician", "topScore": 118 }},
  { "action": "Agent:Booking", "details": { "agent": "Booking Simulation Agent", "bookingId": "BK-XZ7K3M9P", "status": "confirmed" }},
  { "action": "Outcome", "details": { "followUp": "Reminder scheduled 1 hour before: 5/18/2026, 10:00:00 AM" }}
]
```

---

## 📋 Assumptions & Limitations

- Distance is estimated using an Islamabad sector grid (1 unit ≈ 1.8 km). Production would use Google Maps API.
- Provider dataset is synthetic mock data (14 providers).
- Firebase is used for booking simulation; no real bookings are made.
- No real PII is collected or sent to the LLM.
- Phone numbers shown are fictional.

---

## 👥 Provider Coverage

14 mock providers across: AC Repair, Plumber, Electrician, Tutor, Carpenter, Painter, Cleaner, Beautician
Locations: G-9, G-10, G-11, G-13, G-15, F-6, F-7, F-8, F-10, F-11, H-8, H-11, I-8, DHA
