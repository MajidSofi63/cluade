# 🚦 TrafficAI — Smart Traffic Management System

AI-powered traffic management and accident risk prediction using real-time TomTom data and Hugging Face models.

---

## 🏗️ Architecture

```
traffic-system/
├── frontend/          # React + TypeScript + Vite (Static site on Render)
│   ├── src/
│   │   ├── App.tsx              # Main dashboard
│   │   ├── components/
│   │   │   ├── TrafficMap.tsx   # TomTom map integration
│   │   │   ├── RiskGauge.tsx    # SVG risk gauge
│   │   │   ├── AnalyticsCharts.tsx  # Recharts analytics
│   │   │   └── ReportIncidentModal.tsx
│   │   ├── types/index.ts       # TypeScript types
│   │   └── utils/api.ts         # Backend API client
│   └── ...config files
│
├── backend/           # FastAPI + Python (Web service on Render)
│   ├── main.py        # All API routes + AI logic
│   └── requirements.txt
│
└── render.yaml        # Render deployment config
```

---

## 🔑 Required API Keys

### 1. TomTom API Key (Free)
- Go to: https://developer.tomtom.com
- Sign up → My Apps → Create new app
- Enable: **Maps API**, **Traffic API**, **Routing API**
- Copy your API key

### 2. Hugging Face Token (Free)
- Go to: https://huggingface.co/settings/tokens
- Click "New token" → Read access
- Copy your token

---

## 🚀 Local Development

### Backend (FastAPI)
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Edit .env and add your API keys

# Run server
uvicorn main:app --reload --port 8000
# → API running at http://localhost:8000
# → Docs at http://localhost:8000/docs
```

### Frontend (React)
```bash
cd frontend

# Install dependencies
npm install

# Create .env file
cp .env.example .env
# Edit .env and add your TomTom key

# Run dev server
npm run dev
# → App running at http://localhost:3000
```

---

## ☁️ Deploy to Render

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/trafficai.git
git push -u origin main
```

### Step 2: Deploy Backend (FastAPI)
1. Go to https://dashboard.render.com
2. Click **"New" → "Web Service"**
3. Connect your GitHub repo
4. Settings:
   - **Name**: `trafficai-backend`
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Plan**: Free
5. Under **Environment Variables**, add:
   - `HF_API_TOKEN` = your Hugging Face token
   - `TOMTOM_API_KEY` = your TomTom API key
6. Click **Deploy**
7. Note your backend URL: `https://trafficai-backend.onrender.com`

### Step 3: Deploy Frontend (Static Site)
1. Click **"New" → "Static Site"**
2. Connect same GitHub repo
3. Settings:
   - **Name**: `trafficai-frontend`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
   - **Plan**: Free
4. Under **Environment Variables**, add:
   - `VITE_TOMTOM_KEY` = your TomTom API key
   - `VITE_API_URL` = `https://trafficai-backend.onrender.com`
5. Under **Redirects/Rewrites**, add:
   - Source: `/api/*` → Destination: `https://trafficai-backend.onrender.com/$1` (Rewrite)
   - Source: `/*` → Destination: `/index.html` (Rewrite)
6. Click **Deploy**

### Step 4: Update Backend CORS (if needed)
In `backend/main.py`, update the CORS origins to include your frontend URL:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://trafficai-frontend.onrender.com", "http://localhost:3000"],
    ...
)
```

---

## 🧠 AI/ML Model Details

### Hugging Face Integration
- **Model**: `cardiffnlp/twitter-roberta-base-sentiment-latest`
- **Usage**: Contextual analysis of traffic condition descriptions
- **Fallback**: Rule-based scoring if HF token not set

### Risk Prediction Algorithm
The accident risk score combines 5 weighted factors:
| Factor | Weight | Description |
|--------|--------|-------------|
| Traffic Density | 30% | Real-time congestion from TomTom |
| Weather Conditions | 25% | Clear/Rain/Fog/Snow impact |
| Time of Day | 20% | Peak hour multipliers |
| Road Type | 15% | Urban/Highway/Rural risk profiles |
| Speed Limit | 10% | Higher speeds = higher risk |

### Risk Levels
| Level | Score | Color |
|-------|-------|-------|
| LOW | 0–30% | 🟢 Green |
| MODERATE | 30–55% | 🟡 Amber |
| HIGH | 55–75% | 🟠 Orange |
| CRITICAL | 75–100% | 🔴 Red |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/traffic` | Get traffic data for a point |
| POST | `/risk/predict` | Predict accident risk |
| GET | `/incidents` | Get all incidents |
| POST | `/incidents/report` | Report new incident |
| GET | `/analytics` | Traffic analytics data |
| POST | `/hotspots` | Get risk hotspots |

Full docs available at `http://localhost:8000/docs` (Swagger UI)

---

## 🗺️ Features

- **Live Traffic Map**: TomTom SDK with real-time traffic flow overlay
- **Accident Risk Prediction**: AI-powered risk scoring with Hugging Face
- **Risk Gauge**: Animated SVG gauge showing risk percentage
- **Hotspot Detection**: Identifies high-risk zones around selected location
- **Incident Reporting**: Community-driven incident reporting system
- **Analytics Dashboard**: 24-hour traffic trends, weather impact charts
- **Recommendations**: AI-generated safety recommendations

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Mapping | TomTom Maps SDK v6 |
| Charts | Recharts |
| Backend | FastAPI, Python 3.11+ |
| AI/ML | Hugging Face Inference API |
| HTTP Client | httpx (async) |
| Deployment | Render (Free tier) |
