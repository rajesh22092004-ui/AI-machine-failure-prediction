# PredictWeb — AI-Based Multi-Website Failure Prediction & Intelligent Monitoring System

[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-v22%20(ESM)-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev/)
[![Python](https://img.shields.io/badge/Python-3.10+-yellow.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-teal.svg)](https://fastapi.tiangolo.com/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.4+-orange.svg)](https://scikit-learn.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8.svg)](https://tailwindcss.com/)

A modern, full-stack website health monitoring platform featuring **real-time HTTP probing & status code telemetry**, **automated downtime incident tracking**, **Isolation Forest performance anomaly detection**, and **Scikit-Learn Random Forest failure forecasting (15-minute horizon)**.

---

## 1. System Architecture

- **Frontend (`frontend/`)**: React 18 + Vite + Tailwind CSS + Redux Toolkit + Recharts.
- **Backend (`backend/`)**: Node.js (ES Modules) + Express + MongoDB (Mongoose) + Node-Cron + SSRF Protection + Helmet + Rate Limiting.
- **AI Service (`ai-service/`)**: Python FastAPI microservice running trained Scikit-Learn `RandomForestClassifier` and `IsolationForest` models (`random_forest.pkl` and `isolation_forest.pkl`).

---

## 2. Directory Structure

```text
Rajesh project/
├── ai-service/                 # Python FastAPI + Scikit-Learn ML microservice
│   ├── app/
│   │   ├── dataset/            # Synthetic training telemetry dataset
│   │   ├── models/             # Trained .pkl models & evaluation report
│   │   ├── routes/             # /api/ai/predict, /anomaly, /model-info
│   │   ├── schemas/            # Pydantic validation models
│   │   ├── services/           # Prediction & anomaly inference logic
│   │   ├── training/           # Feature engineering & model training scripts
│   │   └── main.py             # FastAPI application entrypoint
│   ├── requirements.txt
│   └── test_ai_service.py
├── backend/                    # Node.js Express REST API (ES Modules)
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # MVC controllers
│   ├── cron/                   # Automated background health check scheduler
│   ├── middleware/             # JWT auth & error handling middleware
│   ├── models/                 # Mongoose schemas
│   ├── routes/                 # REST API routes
│   ├── services/               # Monitoring probe, incident lifecycle, AI client
│   ├── tests/                  # Automated tests (SSRF, CRUD, Lifecycle, E2E)
│   ├── utils/                  # SSRF IP & domain validator
│   ├── package.json
│   └── server.js
└── frontend/                   # React + Vite SPA
    ├── public/                 # Static assets & _redirects for SPA routing
    ├── src/
    │   ├── components/         # Layout, Sidebar, Modals, Common UI
    │   ├── pages/              # Dashboard, Websites, WebsiteDetails, ErrorMonitoring, Predictions, Profile, Login, Register
    │   ├── redux/              # Redux Toolkit auth state
    │   └── services/           # Axios API client & domain services
    ├── vercel.json             # Vercel SPA rewrite rules
    └── package.json
```

---

## 3. Local Development Setup

### Prerequisites
- Node.js v18+
- Python 3.10+
- MongoDB (Local `mongodb://127.0.0.1:27017` or MongoDB Atlas)

### 1) Configure Unified Environment File
A single `.env` file at the project root (`e:\Rajesh project\.env`) is shared by both the **Frontend** (`VITE_*` via Vite `envDir: '..'`) and the **Backend** (`backend/config/env.js`):
```env
VITE_API_URL=https://ai-machine-failure-prediction.onrender.com/api
PORT=5000
APP_ENV=production
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/
MONGODB_DB_NAME=website_monitor
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d
FRONTEND_URL=https://ai-machine-failure-prediction-2.onrender.com,http://localhost:5173
AI_SERVICE_URL=https://ai-machine-failure-prediction-1.onrender.com
ALLOW_LOCAL_MONITORING=false
```

### 2) Run Python AI Service
```bash
cd ai-service
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 3) Run Backend API
```bash
cd backend
npm install
npm run dev
```

### 4) Run Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 4. Going Live (Production Deployment)

1. **Database (MongoDB Atlas)**:
   - Create a cluster on MongoDB Atlas and copy the connection URI (`mongodb+srv://...`).
2. **Deploy AI Service (`ai-service/`)** (Render / Railway):
   - Root Directory: `ai-service`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. **Deploy Backend (`backend/`)** (Render / Railway):
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment Variables:
     - `NODE_ENV=production`
     - `MONGODB_URI=<your_atlas_uri>`
     - `JWT_SECRET=<strong_random_secret>`
     - `FRONTEND_URL=<your_live_frontend_url>` (e.g., `https://predictweb.vercel.app`)
     - `AI_SERVICE_URL=<your_live_ai_service_url>`
     - `ALLOW_LOCAL_MONITORING=false`
4. **Deploy Frontend (`frontend/`)** (Vercel / Netlify / Render Static):
   - Root Directory: `frontend`
   - Build Command: `npm install && npm run build`
   - Output Directory: `dist`
   - Environment Variable:
     - `VITE_API_URL=<your_live_backend_url>/api`

---

## 5. Automated Testing

Run Python AI unit tests:
```bash
python ai-service/test_ai_service.py
```

Run Backend integration & SSRF tests:
```bash
cd backend
npm test
```
