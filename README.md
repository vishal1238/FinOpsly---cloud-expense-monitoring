# CloudCost Watch (FinOpsly Watch)

A clean, full-stack MERN cloud expense monitoring dashboard that helps teams monitor AWS spending, track monthly budgets, detect cost anomalies, export billing records, and generate grounded AI cost insights via Groq.

---

## Features

- **Instant Demo Mode (Default)**: Ships with 90 days of realistic, deterministic AWS billing data across EC2, RDS, S3, Lambda, CloudFront, EBS, and CloudWatch. Clearly badged as **Demo Data** throughout the UI.
- **Optional AWS Cost Explorer Integration**: Connects to `@aws-sdk/client-cost-explorer` (`GetCostAndUsage`) using backend-only environment variables, with graceful fallback to Demo Mode if credentials are missing or fail.
- **Dashboard & Visualizations**:
  - KPI cards: Total Spend, Current Month Spend (with MoM %), Previous Month Spend, Monthly Budget, and Budget Utilization %.
  - Interactive Recharts visualizations: Daily Spending Trend, Cost Breakdown by Service, and Period Comparison.
- **Budget Management & Alerts**: Create, edit, and delete monthly budgets (overall or per-service) with automatic **80%** and **100%** threshold alerts plus rule-based anomaly detection.
- **Cost Analysis & CSV Export**: Filter costs by date range and AWS service, inspect service-wise breakdowns, and download filtered records as CSV.
- **Redis Caching (Graceful Fallback)**: Caches cost summaries and queries with a configurable 5–10 minute TTL (default `420s`), invalidates on budget updates, and continues working seamlessly if Redis is offline.
- **Groq AI Insights**:
  - **AI Cost Analysis**: Executive summary of spending and trends.
  - **AI Optimization Recommendations**: Practical FinOps recommendations grounded in actual top services.
  - **AI Anomaly Explanation**: Plain-language explanation of backend-calculated spikes (AI never invents billing amounts or utilization metrics).

---

## Technology Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, Recharts, Lucide React, Axios
- **Backend**: Node.js, Express.js, Mongoose (MongoDB), Redis (`redis`), Groq SDK (`groq-sdk`), AWS SDK (`@aws-sdk/client-cost-explorer`)

---

## Architecture Overview

```text
FinOpsly/
├── client/                  # React + Vite + Tailwind frontend
│   └── src/
│       ├── components/      # Sidebar, TopBar, KpiCard, AlertList
│       ├── pages/           # Overview, CostAnalysis, Budgets, AiInsights, Settings
│       ├── services/        # Axios API client (api.js)
│       └── App.jsx
├── server/                  # Express + Mongoose backend
│   ├── config/              # MongoDB connection (db.js)
│   ├── controllers/         # Request handlers for costs, budgets, alerts, AI, AWS
│   ├── data/                # Realistic 90-day demo data generator & seeder
│   ├── middleware/          # 404 & centralized error handler
│   ├── models/              # CostRecord, Budget, Alert Mongoose schemas
│   ├── providers/           # mockCostProvider.js, awsCostProvider.js, costProviderFactory.js
│   ├── routes/              # REST API routes
│   ├── services/            # cacheService.js, costAnalyticsService.js, aiService.js, budgetStore.js
│   ├── tests/               # Node built-in API test suite
│   └── server.js
└── README.md
```

---

## Installation & Setup

### 1. Clone and Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Environment Variables (`server/.env`)

Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173

# MongoDB (optional in demo mode: falls back to in-memory store if local MongoDB is stopped)
MONGODB_URI=mongodb://127.0.0.1:27017/cloudcost_watch

# Redis (optional: app continues without crashing if Redis is unavailable)
REDIS_URL=redis://127.0.0.1:6379
CACHE_TTL_SECONDS=420

# Groq AI (required only for AI Insights page)
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile

# AWS Cost Explorer (optional: leave empty to run in Demo Mode)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
```

### 3. Run Backend & Frontend

Open two terminals:

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

---

## How Each Integration Works

### Demo Mode
When `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` are unset, `costProviderFactory.js` routes requests to `mockCostProvider.js`. On startup, `seedDemoData.js` seeds 90 days of daily AWS service costs and a default monthly budget into MongoDB (or serves them from memory if local MongoDB is not running).

### Optional AWS Cost Explorer Mode
1. Create an IAM user with `ce:GetCostAndUsage` permission.
2. Add `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_REGION` to `server/.env`.
3. Restart the backend. `awsCostProvider.js` fetches `UnblendedCost` grouped by `SERVICE` at `DAILY` granularity and normalizes the response to match `mockCostProvider.js`. Credentials are never sent to React.

### Groq AI Integration
Set `GROQ_API_KEY` and `GROQ_MODEL` in `server/.env`. The backend computes all totals, month-over-month deltas, and anomaly thresholds first, then sends only verified JSON summaries to Groq with strict grounding instructions. Missing keys or rate limits (429) return clean HTTP errors without affecting the rest of the dashboard.

### Redis Caching
`cacheService.js` checks Redis before querying providers and caches responses with `CACHE_TTL_SECONDS` (default `420` seconds / 7 minutes). Budget mutations and `POST /api/costs/cache/invalidate` clear `cloudcost:*` keys. If Redis is unreachable, `getCache` returns `null` and the app runs normally.

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server health, DB state, and active data mode |
| `GET` | `/api/costs` | Daily cost records (`range`, `startDate`, `endDate`, `service`, `format=csv`) |
| `GET` | `/api/costs/summary` | KPIs, daily trend, service breakdown, period comparison, alerts |
| `GET` | `/api/costs/services` | Service-wise spend breakdown |
| `POST` | `/api/costs/cache/invalidate` | Clear cached cost entries |
| `GET` | `/api/budgets` | List budgets with live spend & utilization % |
| `POST` | `/api/budgets` | Create a monthly budget |
| `PUT` | `/api/budgets/:id` | Update a budget |
| `DELETE` | `/api/budgets/:id` | Delete a budget |
| `GET` | `/api/alerts` | List budget (80%/100%) and anomaly alerts |
| `POST` | `/api/ai/analyze` | Groq AI cost analysis |
| `POST` | `/api/ai/recommendations` | Groq AI optimization recommendations |
| `POST` | `/api/ai/anomalies` | Groq AI anomaly explanation |
| `GET` | `/api/aws/status` | AWS, Groq, and Redis status (no secrets exposed) |

---

## Testing

Run the backend API test suite:

```bash
cd server
npm test
```

Build the frontend to verify there are no bundling or JSX errors:

```bash
cd client
npm run build
```

---

## Known Limitations

- AWS Cost Explorer API calls incur minor per-request charges from AWS (`$0.01` per `GetCostAndUsage` request); Redis caching mitigates repeated calls.
- Demo Mode uses deterministic synthetic data for 7 AWS services over a rolling 90-day window.
- If local MongoDB is not running, budgets created during a session are stored in memory and reset on server restart.

---

## Screenshots

- *Overview Dashboard* — KPI cards, Daily Trend AreaChart, Service Breakdown PieChart, Period Comparison, and Recent Alerts.
- *Cost Analysis* — Service & date filters, horizontal service bar chart, and CSV export.
- *Budgets* — Monthly budget CRUD with 80%/100% progress indicators.
- *AI Insights* — Grounded Groq Cost Analysis, Optimization Recommendations, and Anomaly Explanations.
- *Settings* — Live AWS, Groq, and Redis status + backend-only AWS setup guide.
