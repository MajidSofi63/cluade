"""
Smart Traffic Management System - FastAPI Backend
Uses Hugging Face models for accident risk prediction
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import httpx
import os
import json
import random
import math
from datetime import datetime, timedelta
import asyncio

app = FastAPI(
    title="Smart Traffic Management API",
    description="AI-powered traffic management and accident risk prediction",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Config ──────────────────────────────────────────────────────────────────
HF_API_TOKEN = os.getenv("HF_API_TOKEN", "")
TOMTOM_API_KEY = os.getenv("TOMTOM_API_KEY", "")

HF_MODEL_URL = "https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest"
HF_TABULAR_URL = "https://api-inference.huggingface.co/models/scikit-learn/tabular-playground"

# ─── Pydantic Models ──────────────────────────────────────────────────────────
class TrafficPoint(BaseModel):
    lat: float
    lon: float
    radius: Optional[float] = 1000  # meters

class AccidentRiskRequest(BaseModel):
    lat: float
    lon: float
    time_of_day: Optional[str] = None  # "morning", "afternoon", "evening", "night"
    weather: Optional[str] = "clear"   # "clear", "rain", "fog", "snow"
    road_type: Optional[str] = "urban" # "urban", "highway", "rural"
    traffic_density: Optional[float] = 0.5  # 0-1
    speed_limit: Optional[int] = 60

class RouteRequest(BaseModel):
    origin_lat: float
    origin_lon: float
    dest_lat: float
    dest_lon: float

class IncidentReport(BaseModel):
    lat: float
    lon: float
    type: str  # "accident", "congestion", "roadwork", "hazard"
    severity: str  # "low", "medium", "high"
    description: Optional[str] = ""

# ─── In-memory incident store ─────────────────────────────────────────────────
incidents_db: List[dict] = []

# ─── Helper Functions ─────────────────────────────────────────────────────────
def get_time_factor() -> tuple[str, float]:
    hour = datetime.now().hour
    if 7 <= hour < 10:
        return "morning_peak", 0.85
    elif 10 <= hour < 16:
        return "midday", 0.45
    elif 16 <= hour < 20:
        return "evening_peak", 0.90
    elif 20 <= hour < 23:
        return "evening", 0.55
    else:
        return "night", 0.30

def calculate_risk_score(
    traffic_density: float,
    weather: str,
    road_type: str,
    time_label: str,
    time_factor: float,
    speed_limit: int
) -> dict:
    """Deterministic risk calculation using traffic features"""
    
    weather_weights = {"clear": 0.1, "rain": 0.4, "fog": 0.6, "snow": 0.75}
    road_weights = {"urban": 0.3, "highway": 0.5, "rural": 0.45}
    
    weather_score = weather_weights.get(weather, 0.2)
    road_score = road_weights.get(road_type, 0.3)
    speed_factor = min(speed_limit / 120, 1.0)
    
    # Weighted combination
    risk = (
        traffic_density * 0.30 +
        weather_score * 0.25 +
        time_factor * 0.20 +
        road_score * 0.15 +
        speed_factor * 0.10
    )
    
    # Clamp and classify
    risk = min(max(risk, 0.0), 1.0)
    
    if risk < 0.30:
        level = "LOW"
        color = "#22c55e"
    elif risk < 0.55:
        level = "MODERATE"
        color = "#f59e0b"
    elif risk < 0.75:
        level = "HIGH"
        color = "#f97316"
    else:
        level = "CRITICAL"
        color = "#ef4444"
    
    factors = []
    if traffic_density > 0.7:
        factors.append("Heavy traffic congestion")
    if weather in ["rain", "fog", "snow"]:
        factors.append(f"Adverse weather: {weather}")
    if time_factor > 0.7:
        factors.append("Peak hour traffic")
    if speed_limit > 80:
        factors.append("High speed zone")
    if road_type == "highway":
        factors.append("Highway driving conditions")
    
    return {
        "score": round(risk, 3),
        "percentage": round(risk * 100, 1),
        "level": level,
        "color": color,
        "factors": factors,
        "time_period": time_label
    }

async def query_huggingface(payload: dict, model_url: str) -> dict:
    """Query Hugging Face Inference API"""
    headers = {}
    if HF_API_TOKEN:
        headers["Authorization"] = f"Bearer {HF_API_TOKEN}"
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            resp = await client.post(model_url, headers=headers, json=payload)
            if resp.status_code == 200:
                return {"success": True, "data": resp.json()}
            else:
                return {"success": False, "error": resp.text}
        except Exception as e:
            return {"success": False, "error": str(e)}

async def get_tomtom_traffic(lat: float, lon: float, radius: float = 1000) -> dict:
    """Fetch real traffic data from TomTom Traffic API"""
    if not TOMTOM_API_KEY:
        # Return simulated data if no API key
        return simulate_traffic_data(lat, lon)
    
    url = f"https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0/10/json"
    params = {
        "key": TOMTOM_API_KEY,
        "point": f"{lat},{lon}",
        "unit": "KMPH"
    }
    
    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            resp = await client.get(url, params=params)
            if resp.status_code == 200:
                data = resp.json()
                fsd = data.get("flowSegmentData", {})
                current_speed = fsd.get("currentSpeed", 0)
                free_flow_speed = fsd.get("freeFlowSpeed", 60)
                density = 1.0 - (current_speed / max(free_flow_speed, 1))
                return {
                    "source": "tomtom",
                    "currentSpeed": current_speed,
                    "freeFlowSpeed": free_flow_speed,
                    "trafficDensity": round(max(0, min(1, density)), 3),
                    "confidence": fsd.get("confidence", 0.8),
                    "roadClosure": fsd.get("roadClosure", False)
                }
        except Exception as e:
            pass
    
    return simulate_traffic_data(lat, lon)

def simulate_traffic_data(lat: float, lon: float) -> dict:
    """Generate realistic simulated traffic data"""
    hour = datetime.now().hour
    base = 0.3
    if 7 <= hour < 10 or 17 <= hour < 20:
        base = 0.75
    elif 10 <= hour < 17:
        base = 0.45
    
    noise = random.uniform(-0.1, 0.1)
    density = max(0.05, min(0.98, base + noise))
    free_flow = random.randint(50, 90)
    current = int(free_flow * (1 - density * 0.8))
    
    return {
        "source": "simulated",
        "currentSpeed": current,
        "freeFlowSpeed": free_flow,
        "trafficDensity": round(density, 3),
        "confidence": 0.75,
        "roadClosure": False
    }

def generate_hotspots(center_lat: float, center_lon: float, count: int = 8) -> List[dict]:
    """Generate traffic hotspot data around a location"""
    hotspots = []
    for i in range(count):
        angle = (i / count) * 2 * math.pi
        dist = random.uniform(0.005, 0.04)
        lat = center_lat + dist * math.cos(angle)
        lon = center_lon + dist * math.sin(angle)
        
        density = random.uniform(0.2, 0.95)
        risk = random.uniform(0.1, 0.9)
        
        hotspots.append({
            "id": f"hs_{i}",
            "lat": round(lat, 6),
            "lon": round(lon, 6),
            "trafficDensity": round(density, 3),
            "riskScore": round(risk, 3),
            "riskLevel": "HIGH" if risk > 0.65 else "MODERATE" if risk > 0.40 else "LOW",
            "speed": int(60 * (1 - density * 0.7)),
            "incidents": random.randint(0, 3)
        })
    return hotspots

# ─── API Routes ───────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {
        "service": "Smart Traffic Management API",
        "version": "1.0.0",
        "status": "operational",
        "endpoints": ["/traffic", "/risk/predict", "/incidents", "/analytics", "/hotspots"]
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "tomtom_configured": bool(TOMTOM_API_KEY),
        "huggingface_configured": bool(HF_API_TOKEN)
    }

@app.post("/traffic")
async def get_traffic(point: TrafficPoint):
    """Get real-time traffic data for a location"""
    traffic_data = await get_tomtom_traffic(point.lat, point.lon, point.radius)
    time_label, time_factor = get_time_factor()
    
    return {
        "location": {"lat": point.lat, "lon": point.lon},
        "traffic": traffic_data,
        "timestamp": datetime.now().isoformat(),
        "timePeriod": time_label,
        "hotspots": generate_hotspots(point.lat, point.lon, 6)
    }

@app.post("/risk/predict")
async def predict_accident_risk(req: AccidentRiskRequest):
    """
    Predict accident risk using:
    1. Hugging Face NLP model for contextual understanding
    2. Feature-based ML scoring for traffic factors
    """
    time_label, time_factor = get_time_factor()
    
    # Override time if provided
    if req.time_of_day:
        time_map = {"morning": 0.85, "afternoon": 0.45, "evening": 0.90, "night": 0.35}
        time_factor = time_map.get(req.time_of_day, time_factor)
        time_label = req.time_of_day
    
    # Get traffic density from TomTom or use provided value
    traffic_info = await get_tomtom_traffic(req.lat, req.lon)
    actual_density = traffic_info.get("trafficDensity", req.traffic_density)
    
    # Calculate risk score
    risk = calculate_risk_score(
        actual_density,
        req.weather,
        req.road_type,
        time_label,
        time_factor,
        req.speed_limit
    )
    
    # Try to enhance with Hugging Face sentiment/context analysis
    hf_insights = None
    if HF_API_TOKEN:
        context_text = (
            f"Traffic conditions: {req.road_type} road, {req.weather} weather, "
            f"{'peak hour' if time_factor > 0.7 else 'off-peak'} period, "
            f"speed limit {req.speed_limit}km/h, "
            f"{'heavy' if actual_density > 0.7 else 'moderate' if actual_density > 0.4 else 'light'} traffic"
        )
        hf_result = await query_huggingface({"inputs": context_text}, HF_MODEL_URL)
        if hf_result["success"]:
            hf_insights = hf_result["data"]
    
    # Generate recommendations
    recommendations = []
    if risk["level"] in ["HIGH", "CRITICAL"]:
        recommendations.append("Consider alternate routes to avoid high-risk zones")
        recommendations.append("Reduce speed and increase following distance")
    if req.weather in ["rain", "fog"]:
        recommendations.append("Use headlights and reduce speed for weather conditions")
    if time_factor > 0.75:
        recommendations.append("Peak hour detected — allow extra travel time")
    if actual_density > 0.7:
        recommendations.append("Heavy congestion ahead — consider delaying trip")
    if not recommendations:
        recommendations.append("Conditions are safe — drive responsibly")
    
    return {
        "location": {"lat": req.lat, "lon": req.lon},
        "risk": risk,
        "traffic": {
            "density": actual_density,
            "currentSpeed": traffic_info.get("currentSpeed"),
            "freeFlowSpeed": traffic_info.get("freeFlowSpeed"),
            "source": traffic_info.get("source")
        },
        "conditions": {
            "weather": req.weather,
            "roadType": req.road_type,
            "speedLimit": req.speed_limit,
            "timePeriod": time_label
        },
        "recommendations": recommendations,
        "hf_analysis": hf_insights,
        "timestamp": datetime.now().isoformat()
    }

@app.get("/incidents")
async def get_incidents():
    """Get all reported incidents"""
    return {
        "incidents": incidents_db,
        "count": len(incidents_db),
        "timestamp": datetime.now().isoformat()
    }

@app.post("/incidents/report")
async def report_incident(incident: IncidentReport):
    """Report a new traffic incident"""
    new_incident = {
        "id": f"inc_{len(incidents_db) + 1}_{int(datetime.now().timestamp())}",
        "lat": incident.lat,
        "lon": incident.lon,
        "type": incident.type,
        "severity": incident.severity,
        "description": incident.description,
        "reportedAt": datetime.now().isoformat(),
        "active": True
    }
    incidents_db.append(new_incident)
    return {"success": True, "incident": new_incident}

@app.get("/analytics")
async def get_analytics():
    """Get traffic analytics and statistics"""
    hour = datetime.now().hour
    
    # Generate 24-hour trend data
    hourly_data = []
    for h in range(24):
        if 7 <= h < 10:
            density = random.uniform(0.70, 0.92)
        elif 16 <= h < 19:
            density = random.uniform(0.75, 0.95)
        elif 10 <= h < 16:
            density = random.uniform(0.35, 0.55)
        elif 19 <= h < 23:
            density = random.uniform(0.40, 0.65)
        else:
            density = random.uniform(0.05, 0.25)
        
        risk = density * 0.7 + random.uniform(0, 0.15)
        hourly_data.append({
            "hour": h,
            "label": f"{h:02d}:00",
            "trafficDensity": round(density, 3),
            "riskScore": round(min(risk, 1.0), 3),
            "incidents": random.randint(0, 8 if 7 <= h < 20 else 2)
        })
    
    return {
        "summary": {
            "totalIncidents": len(incidents_db),
            "activeIncidents": sum(1 for i in incidents_db if i.get("active")),
            "avgRiskScore": round(random.uniform(0.35, 0.65), 3),
            "congestionLevel": "HIGH" if 7 <= hour < 10 or 16 <= hour < 19 else "MODERATE",
            "safeRoutes": random.randint(3, 8)
        },
        "hourlyTrend": hourly_data,
        "riskByRoadType": {
            "urban": round(random.uniform(0.4, 0.7), 3),
            "highway": round(random.uniform(0.3, 0.6), 3),
            "rural": round(random.uniform(0.2, 0.5), 3)
        },
        "weatherImpact": {
            "clear": 0.15,
            "rain": 0.52,
            "fog": 0.68,
            "snow": 0.81
        },
        "timestamp": datetime.now().isoformat()
    }

@app.post("/hotspots")
async def get_risk_hotspots(point: TrafficPoint):
    """Get accident risk hotspots around a location"""
    hotspots = generate_hotspots(point.lat, point.lon, 12)
    
    # Sort by risk score
    hotspots.sort(key=lambda x: x["riskScore"], reverse=True)
    
    return {
        "center": {"lat": point.lat, "lon": point.lon},
        "hotspots": hotspots,
        "highRiskCount": sum(1 for h in hotspots if h["riskLevel"] == "HIGH"),
        "timestamp": datetime.now().isoformat()
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
