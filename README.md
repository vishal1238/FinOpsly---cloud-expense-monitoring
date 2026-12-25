<div align="center">

<h1>🚀 FinOpsly</h1>

<p><b>Cloud expense monitoring and AI cost optimization for AWS</b></p>

<p>
  <img src="https://img.shields.io/badge/React_19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Node.js-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis">
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
</p>

<p>
  <a href="https://finopsly.onrender.com/"><b>🌐 Live Demo</b></a> ·
  <a href="https://github.com/vishal1238/FinOpsly---cloud-expense-monitoring"><b>💻 GitHub Repository</b></a>
</p>

</div>

FinOpsly is a full-stack platform that helps businesses track, analyze, and optimize AWS spending, with cost dashboards, budgets, alerts, anomaly detection, and AI-powered recommendations. It runs out of the box in **Demo Mode**, with optional AWS Cost Explorer integration for real billing data.

## Contents

- [Features](#-features)
- [Tech Stack](#️-tech-stack)
- [Architecture](#️-architecture)
- [Getting Started](#️-getting-started)
- [API Endpoints](#-api-endpoints)
- [Screens](#️-screens)
- [AI-Assisted Development with Code0](#-ai-assisted-development-with-code0)
- [Limitations](#️-limitations)

---

## ✨ Features

**📊 Dashboard**
- Total, current-month, and previous-month spend with month-over-month change
- Daily spending trends, service-wise breakdowns, and period comparisons
- Monthly budget utilization

**☁️ AWS Integration (optional)**
- Real billing data from AWS Cost Explorer
- Supports EC2, RDS, S3, Lambda, CloudFront, EBS, and CloudWatch
- Credentials stay on the backend
- Falls back to Demo Mode if credentials are unavailable

**💰 Budgets and Alerts**
- Create, update, and delete overall or per-service monthly budgets
- Automatic alerts at 80% and 100% utilization

**🚨 Cost Analysis**
- Spike and anomaly detection
- Filtering by date and service
- CSV export of filtered records

**🤖 AI Insights (Groq)**
- Plain-language spending summaries
- Cost optimization recommendations
- Explanations of detected cost spikes
- Grounded in backend-calculated metrics, so the model is not asked to produce billing figures itself

**⚡ Caching**
- Redis caching with configurable expiry
- Invalidation when budgets change
- The app keeps working if Redis is unavailable

**🎮 Demo Mode**
- No AWS account needed
- 90 days of synthetic billing data across seven services
- Demo data is clearly labeled in the UI

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4 |
| Charts and icons | Recharts, Lucide React |
| API client | Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Caching | Redis |
| AI | Groq SDK (`openai/gpt-oss-120b`) |
| Cloud | AWS Cost Explorer SDK |
| Testing | Node.js built-in test runner |
| Deployment | Render |

---

## 🏗️ Architecture

The React frontend talks to an Express REST API, which handles business logic, storage, cost retrieval, caching, and AI calls.

```mermaid
flowchart TD
    A[React Frontend] --> B[Express REST API]
    B --> C[Cost Analytics Service]
    B --> D[Budget Management]
    B --> E[AI Service]
    B --> F[Cache Service]
    B --> G[Cost Provider Factory]
    C --> H[(MongoDB)]
    D --> H
    F --> I[(Redis)]
    G --> J[AWS Cost Explorer]
    G --> K[Demo Data Provider]
    E --> L[Groq API]
    C --> M[Dashboard Analytics]
    D --> N[Budget Alerts]
```

### Design Decisions

- **Provider pattern:** real and demo billing sources are interchangeable.
- **Service layer:** analytics, AI, and caching logic are kept out of controllers.
- **Graceful fallback:** the app runs without Redis or MongoDB (see [Limitations](#️-limitations)).
- **Backend-first AI:** figures are calculated on the server before summaries are sent to Groq.
- **Environment-based config:** API keys and cloud credentials never reach the frontend.

### Project Structure

```text
FinOpsly/
├── client/
│   └── src/
│       ├── components/    # Sidebar, TopBar, KpiCard, AlertList
│       ├── pages/         # Overview, CostAnalysis, Budgets, AiInsights, Settings
│       ├── services/      # api.js
│       └── App.jsx
├── server/
│   ├── config/
│   ├── controllers/
│   ├── data/
│   ├── middleware/
│   ├── models/
│   ├── providers/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   └── server.js
├── render.yaml
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

| Requirement | Needed for |
|---|---|
| Node.js (LTS) and npm | Required |
| Groq API key | AI features |
| MongoDB | Optional (persistent storage) |
| Redis | Optional (caching) |
| AWS credentials | Optional (real billing data) |

### 1. Clone and install

```bash
git clone https://github.com/vishal1238/FinOpsly---cloud-expense-monitoring.git
cd FinOpsly---cloud-expense-monitoring

(cd server && npm install)
(cd client && npm install)
```

### 2. Configure environment variables

Create `server/.env`:

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173

# MongoDB (optional)
MONGODB_URI=mongodb://127.0.0.1:27017/cloudcost_watch

# Redis (optional)
REDIS_URL=redis://127.0.0.1:6379
CACHE_TTL_SECONDS=420

# Groq AI
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b

# AWS Cost Explorer (optional)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
```

> ⚠️ Never commit your `.env` file or expose API keys in the frontend.

### 3. Run the app

Use two terminals, both starting from the project root.

```bash
# Terminal 1: backend at http://localhost:5000
cd server
npm run dev
```

```bash
# Terminal 2: frontend at http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173. Without AWS credentials, the app starts in Demo Mode.

### Tests and build

```bash
(cd server && npm test)         # backend API tests
(cd client && npm run build)    # production build
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Server health and status |
| GET | `/api/costs` | Cost records |
| GET | `/api/costs/summary` | Dashboard analytics |
| GET | `/api/costs/services` | Service-wise breakdown |
| POST | `/api/costs/cache/invalidate` | Clear cached cost data |
| GET | `/api/budgets` | List budgets |
| POST | `/api/budgets` | Create a budget |
| PUT | `/api/budgets/:id` | Update a budget |
| DELETE | `/api/budgets/:id` | Delete a budget |
| GET | `/api/alerts` | List alerts |
| POST | `/api/ai/analyze` | AI cost analysis |
| POST | `/api/ai/recommendations` | Optimization recommendations |
| POST | `/api/ai/anomalies` | Explain cost anomalies |
| GET | `/api/aws/status` | AWS, Groq, and Redis status |

---

## 🖥️ Screens

<div align="center">
  <h3>📊 Overview</h3>
  <p>Spending KPIs, daily trends, service breakdown, alerts</p>
  <img src="screenshorts/Overview.png" alt="Overview screen" width="850">
</div>

<br>

<div align="center">
  <h3>🔍 Cost Analysis</h3>
  <p>Date and service filters, detailed costs, CSV export</p>
  <img src="screenshorts/Cost-Analysis.png" alt="Cost Analysis screen" width="850">
</div>

<br>

<div align="center">
  <h3>💰 Budgets</h3>
  <p>Create, edit, delete, and monitor budgets</p>
  <img src="screenshorts/Budgets.png" alt="Budgets screen" width="850">
</div>

<br>

<div align="center">
  <h3>🤖 AI Insights</h3>
  <p>Spending analysis and optimization suggestions</p>
  <img src="screenshorts/Ai_insights.png" alt="AI Insights screen" width="850">
</div>

<br>

<div align="center">
  <h3>⚙️ Settings</h3>
  <p>Integration status and configuration</p>
  <img src="screenshorts/settings.png" alt="Settings screen" width="850">
</div>

<br>

---

## 🧠 AI-Assisted Development with Code0

I used **Code0** throughout development to speed up implementation, understand the codebase, build components, integrate APIs, and troubleshoot. I gave it specific requirements, then reviewed, tested, and corrected the output.

| Area | How Code0 helped | What I verified |
|---|---|---|
| Architecture and setup | Organized the React and Express structure and frontend-backend communication | Folder structure, startup, API connectivity, separation of concerns |
| Dashboard and charts | Built reusable components, KPI cards, and Recharts visualizations | Values against API responses, data mapping, responsiveness, empty states |
| API and database | Developed routes, controllers, Mongoose models, services, and budget management | Request/response behavior, budget CRUD, persistence, error handling |
| AWS, demo data, caching | Built the provider architecture, demo provider, Cost Explorer integration, and Redis fallback | Demo Mode without credentials, backend-only secrets, consistent data format, cache invalidation, Redis outages |
| AI, debugging, testing | Integrated Groq, built AI endpoints, and helped fix test and build issues | Grounding in backend figures, missing keys and API errors, response structure, passing tests and build |

**Takeaway:** AI-generated code was a starting point. I remained responsible for understanding, testing, and validating the final implementation.

---

## ⚠️ Limitations

- Demo Mode data is synthetic, not real customer billing.
- AWS integration needs valid credentials and IAM permissions.
- AWS Cost Explorer API requests may incur charges.
- AI features require a valid Groq API key.
- Without MongoDB, the in-memory fallback does not offer full persistence.
- Review AI recommendations before changing infrastructure or budgets.

---

## 👨‍💻 Developer

**Vishal Gupta**, Full-Stack Developer (MERN and AI integration)
GitHub: [@vishal1238](https://github.com/vishal1238)

⭐ If you find this project useful, consider starring the repository.

**FinOpsly: Monitor Smarter. Optimize Better. Spend Less.**
