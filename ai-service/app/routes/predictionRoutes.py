import os
import json
from fastapi import APIRouter, HTTPException
from ..schemas.predictionSchema import (
    WebsiteTelemetryInput,
    PredictionResponse,
    AnomalyResponse,
)
from ..services.predictionService import predict_website_failure
from ..services.anomalyService import detect_anomaly

router = APIRouter(prefix="/api/ai", tags=["AI Predictions"])

REPORT_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'evaluation_report.json')

@router.post("/predict", response_model=PredictionResponse)
def predict_failure(payload: WebsiteTelemetryInput):
    try:
        logs_dict = [item.model_dump() for item in payload.recentLogs]
        result = predict_website_failure(payload.websiteId, payload.url, logs_dict)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@router.post("/anomaly", response_model=AnomalyResponse)
def check_anomaly(payload: WebsiteTelemetryInput):
    try:
        logs_dict = [item.model_dump() for item in payload.recentLogs]
        result = detect_anomaly(payload.websiteId, logs_dict)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Anomaly detection error: {str(e)}")

@router.get("/model-info")
def get_model_info():
    if os.path.exists(REPORT_PATH):
        with open(REPORT_PATH, 'r') as f:
            return json.load(f)
    return {
        "status": "Models ready for initial training",
        "version": "v1.0.0-rf",
        "description": "Scikit-Learn Random Forest Classifier + Isolation Forest",
    }
