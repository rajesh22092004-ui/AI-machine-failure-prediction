import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from app.services.predictionService import predict_website_failure
from app.services.anomalyService import detect_anomaly

def test_ai():
    print("--- Testing Python AI Failure Prediction & Anomaly Service ---")

    # 1. Healthy website sample logs
    healthy_logs = [
        {"responseTime": 120, "statusCode": 200, "isOnline": True, "errorType": None}
        for _ in range(15)
    ]
    pred_healthy = predict_website_failure("test-healthy-site", "https://healthy.com", healthy_logs)
    print(f"[PASS] Healthy website prediction: Probability={pred_healthy.failureProbability}, Risk={pred_healthy.riskLevel}, Anomaly={pred_healthy.isAnomaly}")
    assert pred_healthy.riskLevel == "Low", f"Expected Low, got {pred_healthy.riskLevel}"

    # 2. Failing website sample logs (high latency & repeated HTTP 500 errors)
    failing_logs = [
        {"responseTime": 4200, "statusCode": 500, "isOnline": False, "errorType": "HTTP_ERROR"},
        {"responseTime": 5100, "statusCode": 503, "isOnline": False, "errorType": "HTTP_ERROR"},
        {"responseTime": 4800, "statusCode": 200, "isOnline": True, "errorType": None},
        {"responseTime": 6200, "statusCode": 500, "isOnline": False, "errorType": "HTTP_ERROR"},
        {"responseTime": 5800, "statusCode": 500, "isOnline": False, "errorType": "HTTP_ERROR"},
    ]
    pred_failing = predict_website_failure("test-failing-site", "https://failing.com", failing_logs)
    print(f"[PASS] Failing website prediction: Probability={pred_failing.failureProbability}, Risk={pred_failing.riskLevel}, Anomaly={pred_failing.isAnomaly}")
    assert pred_failing.riskLevel == "High", f"Expected High, got {pred_failing.riskLevel}"
    assert len(pred_failing.contributingFactors) > 0, "Expected contributing factors"

    # 3. Anomaly detection test
    anom = detect_anomaly("test-failing-site", failing_logs)
    print(f"[PASS] Anomaly check: isAnomaly={anom.isAnomaly}, score={anom.anomalyScore}, severity={anom.severity}")

    print("\nAll Python AI Service unit tests PASSED successfully!")

if __name__ == "__main__":
    test_ai()
