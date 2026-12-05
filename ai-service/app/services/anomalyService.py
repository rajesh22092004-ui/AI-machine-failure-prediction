from typing import List, Dict, Any
from .predictionService import get_models
from ..training.featureEngineering import extract_features_from_logs, features_dict_to_array
from ..schemas.predictionSchema import AnomalyResponse

def detect_anomaly(website_id: str, logs: List[Dict[str, Any]]) -> AnomalyResponse:
    _, iso = get_models()

    if not logs or len(logs) < 3:
        return AnomalyResponse(
            websiteId=website_id,
            isAnomaly=False,
            anomalyScore=0.0,
            severity="Normal",
            details="Insufficient data for statistical anomaly detection (< 3 samples)",
        )

    features = extract_features_from_logs(logs)
    X = features_dict_to_array(features)

    if iso is not None:
        pred = iso.predict(X)[0]
        score = float(-iso.decision_function(X)[0])
        is_anomaly = bool(pred == -1)
    else:
        score = 0.0
        is_anomaly = False

    severity = "Normal"
    if is_anomaly:
        severity = "Critical" if score > 0.15 else "Moderate"

    details = "Metric distribution aligns with expected baseline"
    if is_anomaly:
        details = f"Unusual metric pattern detected: score {round(score, 3)}. Latency or error variance exceeds normal distribution."

    return AnomalyResponse(
        websiteId=website_id,
        isAnomaly=is_anomaly,
        anomalyScore=round(score, 4),
        severity=severity,
        details=details,
    )
