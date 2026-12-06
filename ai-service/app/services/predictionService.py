import os
import joblib
import numpy as np
from typing import Dict, Any, List
from ..training.featureEngineering import extract_features_from_logs, features_dict_to_array, FEATURE_COLUMNS
from ..schemas.predictionSchema import PredictionResponse

MODEL_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
RF_PATH = os.path.join(MODEL_DIR, 'random_forest.pkl')
ISO_PATH = os.path.join(MODEL_DIR, 'isolation_forest.pkl')

rf_model = None
iso_model = None

def get_models():
    global rf_model, iso_model
    if rf_model is None and os.path.exists(RF_PATH):
        rf_model = joblib.load(RF_PATH)
    if iso_model is None and os.path.exists(ISO_PATH):
        iso_model = joblib.load(ISO_PATH)
    return rf_model, iso_model

def generate_recommendations(features: Dict[str, float], risk_level: str, is_anomaly: bool) -> tuple[List[str], str]:
    factors = []

    if features['http_error_count'] > 0:
        factors.append(f"Detected {int(features['http_error_count'])} HTTP 4xx/5xx error responses in recent monitoring cycle")

    if features['timeout_count'] > 0:
        factors.append(f"Recorded {int(features['timeout_count'])} request connection timeouts exceeding threshold")

    if features['response_time_growth_trend'] > 0.4:
        pct_rise = round(features['response_time_growth_trend'] * 100, 1)
        factors.append(f"Response latency degraded by {pct_rise}% compared to 15-minute baseline")

    if features['avg_response_time_5m'] > 3000:
        factors.append(f"Average response time ({int(features['avg_response_time_5m'])}ms) exceeds the 3,000ms SLA limit")

    if features['failed_request_pct'] > 15:
        factors.append(f"Recent check failure rate is high ({features['failed_request_pct']}%)")

    if is_anomaly:
        factors.append("Isolation Forest detected an unusual multidimensional metric pattern anomaly")

    if not factors:
        factors.append("Website latency and uptime metrics are operating within normal baseline boundaries")

    # Recommendations based strictly on monitoring evidence
    if risk_level == 'High':
        if features['http_error_count'] > 0:
            recommendation = "Multiple HTTP errors detected: Check backend application server logs, database connection pooling, and recent deployments."
        elif features['timeout_count'] > 0:
            recommendation = "Repeated connection timeouts: Verify server load, network gateway capacity, and upstream proxy timeout limits."
        else:
            recommendation = "Severe latency escalation: Investigate server CPU/memory bottlenecks and optimize database queries."
    elif risk_level == 'Medium':
        recommendation = "Increasing response time and minor anomalies detected. Monitor application memory and server load closely."
    else:
        recommendation = "No unusual performance pattern detected. Systems are operating within optimal parameters."

    return factors, recommendation

def predict_website_failure(website_id: str, url: str, logs: List[Dict[str, Any]]) -> PredictionResponse:
    rf, iso = get_models()

    if not logs or len(logs) == 0:
        return PredictionResponse(
            websiteId=website_id,
            failureProbability=0.0,
            riskLevel="Low",
            predictionWindow="Next 15 minutes",
            contributingFactors=["No monitoring checks recorded yet"],
            recommendation="Run a health check or wait for the automated monitoring cycle to gather telemetry.",
            modelVersion="v1.0.0-rf",
            isAnomaly=False,
            anomalyScore=0.0,
            insufficientData=True,
            message="No monitoring checks available yet",
        )

    features = extract_features_from_logs(logs)

    if len(logs) < 3:
        # Evaluate early signals when fewer than 3 checks exist instead of masking outages as Low risk
        failed_pct = features['failed_request_pct']
        avg_5m = features['avg_response_time_5m']
        http_errors = features['http_error_count']
        timeouts = features['timeout_count']

        if failed_pct >= 50 or timeouts > 0:
            proba = round(min(0.95, 0.65 + (failed_pct / 400.0)), 4)
            risk_level = "High"
            is_anomaly = True
            anomaly_score = 0.2
            factors, recommendation = generate_recommendations(features, risk_level, is_anomaly)
            factors.append(f"Early outage signal detected across initial {len(logs)} check(s)")
        elif failed_pct > 0 or http_errors > 0 or avg_5m > 3000:
            proba = 0.45
            risk_level = "Medium"
            is_anomaly = avg_5m > 3000
            anomaly_score = 0.1 if is_anomaly else 0.0
            factors, recommendation = generate_recommendations(features, risk_level, is_anomaly)
            factors.append(f"Early degradation observed in initial {len(logs)} check(s)")
        else:
            proba = 0.05
            risk_level = "Low"
            is_anomaly = False
            anomaly_score = 0.0
            factors = [f"Initial {len(logs)} check(s) succeeded within healthy baseline (< 3 samples for full trend)"]
            recommendation = "Allow automated monitoring to collect additional samples while systems remain stable."

        return PredictionResponse(
            websiteId=website_id,
            failureProbability=proba,
            riskLevel=risk_level,
            predictionWindow="Next 15 minutes",
            contributingFactors=factors,
            recommendation=recommendation,
            modelVersion="v1.0.0-rf",
            isAnomaly=is_anomaly,
            anomalyScore=anomaly_score,
            insufficientData=True,
            features=features,
        )

    X = features_dict_to_array(features)

    # Prediction probability from Random Forest
    if rf is not None:
        proba = float(rf.predict_proba(X)[0][1])
    else:
        # Heuristic fallback if model not loaded
        proba = min(0.99, max(0.05, features['failed_request_pct'] / 100.0 + (features['avg_response_time_5m'] / 8000.0)))

    # SLA & Active-Outage Guardrails so severe latency degradation or active failures never under-report as Low
    if features['failed_request_pct'] >= 50:
        proba = max(proba, 0.75)
    elif features['avg_response_time_5m'] > 5000:
        proba = max(proba, 0.65)
    elif features['avg_response_time_5m'] > 3000 or (features['response_time_growth_trend'] > 0.5 and features['max_response_time'] > 2500):
        proba = max(proba, 0.45)

    proba = round(min(0.99, proba), 4)

    # Risk categorization (Configurable thresholds: 0-30% Low, 31-60% Med, 61-100% High)
    if proba > 0.60:
        risk_level = "High"
    elif proba > 0.30:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    # Isolation Forest Anomaly Detection
    is_anomaly = False
    anomaly_score = 0.0
    if iso is not None:
        pred = iso.predict(X)[0]  # -1 for anomaly, 1 for inlier
        is_anomaly = bool(pred == -1)
        anomaly_score = round(float(-iso.decision_function(X)[0]), 4)

    factors, recommendation = generate_recommendations(features, risk_level, is_anomaly)

    return PredictionResponse(
        websiteId=website_id,
        failureProbability=proba,
        riskLevel=risk_level,
        predictionWindow="Next 15 minutes",
        contributingFactors=factors,
        recommendation=recommendation,
        modelVersion="v1.0.0-rf",
        isAnomaly=is_anomaly,
        anomalyScore=anomaly_score,
        insufficientData=False,
        features=features,
    )
