# FedHealth — Federated Learning Healthcare MVP

A privacy-preserving federated machine learning simulation for healthcare, built with Next.js and deployable to Vercel in minutes.

## What It Does

Simulates **Federated Averaging (FedAvg)** across 4 hospital nodes collaboratively training a **diabetes risk prediction model** — without any patient data ever leaving its source hospital.

### Key Features

- **Real-time simulation dashboard** — watch training rounds progress with live metrics
- **API-driven architecture** — `/api/train` endpoint processes each federated round
- **Per-node inspection** — click any hospital to see its local weights and metrics
- **Privacy budget tracking** — differential privacy ε accounting per round
- **Compliance callouts** — HIPAA, PIPEDA, GDPR Article 25

### Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  St. Mary's  │     │  Riverside   │     │   Pacific    │     │  Northern    │
│  Edmonton    │     │  Calgary     │     │  Vancouver   │     │  Winnipeg    │
│  1,247 pts   │     │  983 pts     │     │  1,456 pts   │     │  764 pts     │
└──────┬───────┘     └──────┬───────┘     └──────┬───────┘     └──────┬───────┘
       │ weights only       │ weights only       │ weights only       │
       └───────────────┬────┘────────────────────┘───────────────────┘
                       │
                ┌──────▼──────┐
                │  Aggregator │
                │  (FedAvg)   │
                │  Vercel API │
                └──────┬──────┘
                       │ updated global model
                       ▼
                 ┌───────────┐
                 │ Dashboard │
                 │ Next.js   │
                 └───────────┘
```

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Local Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Open http://localhost:3000
```

### Deploy to Vercel

**Option 1: CLI**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

**Option 2: GitHub Integration**
1. Push this repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import the repository
4. Click Deploy — done!

## Project Structure

```
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── train/route.ts      # Federated round endpoint
│   │   │   └── status/route.ts     # System status endpoint
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                # Main dashboard
│   ├── components/
│   │   ├── ActivityLog.tsx
│   │   ├── HospitalCard.tsx
│   │   ├── MetricsChart.tsx
│   │   ├── PhaseIndicator.tsx
│   │   └── WeightsDisplay.tsx
│   └── lib/
│       └── federated-engine.ts     # Core FL simulation logic
├── package.json
├── vercel.json
├── tailwind.config.js
└── README.md
```

## API Endpoints

### `POST /api/train`

Runs a single federated training round.

**Request:**
```json
{
  "round": 1,
  "totalRounds": 10,
  "globalWeights": {
    "weights": [0, 0, 0, 0, 0, 0, 0, 0],
    "bias": 0
  }
}
```

**Response:**
```json
{
  "round": 1,
  "globalWeights": { ... },
  "globalMetrics": { "accuracy": 0.623, "loss": 0.712, ... },
  "nodeWeights": { "node-a": { ... }, ... },
  "nodeMetrics": { "node-a": { ... }, ... },
  "privacy": { "epsilonUsed": 0.1, "epsilonTotal": 1.0, "percentUsed": 10 },
  "logs": [ ... ]
}
```

### `GET /api/status`

Returns system configuration and readiness.

## Extending the MVP

### Add Real ML Models
Replace the simulation engine in `federated-engine.ts` with TensorFlow.js:
```typescript
import * as tf from '@tensorflow/tfjs';
// Train real models on each node
```

### Connect Real Hospital Data
- Add a database (Vercel Postgres, Supabase)
- Create `/api/nodes/[id]/data` endpoints
- Implement real data partitioning

### Add Authentication
- Vercel Auth / NextAuth.js
- Role-based access (admin, hospital, auditor)

### Production Privacy
- Implement Secure Aggregation (MPC)
- Add formal DP accounting (Rényi DP)
- Integrate with hospital FHIR APIs

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Styling:** Tailwind CSS
- **Charts:** Recharts
- **Animations:** Framer Motion
- **Hosting:** Vercel
- **Language:** TypeScript

## License

MIT
