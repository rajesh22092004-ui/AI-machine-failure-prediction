import numpy as np
from typing import List, Dict, Any

FEATURE_COLUMNS = [
    'avg_response_time_5m',
    'avg_response_time_15m',
    'max_response_time',
    'min_response_time',
    'http_error_count',
    'timeout_count',
    'failed_request_pct',
    'recent_availability_pct',
    'response_time_growth_trend',
    'latency_std',
]

def extract_features_from_logs(logs: List[Dict[str, Any]]) -> Dict[str, float]:
    """
    Extracts time-series statistical and failure features from recent monitoring checks.
    Assumes logs are ordered chronologically (or sorted by timestamp).
    """
    if not logs or len(logs) == 0:
        return {col: 0.0 for col in FEATURE_COLUMNS}

    latencies = [float(log.get('responseTime', 0.0)) for log in logs]
    latencies = [max(1.0, l) for l in latencies]  # avoid zero division

    total_checks = len(logs)
    failures = [log for log in logs if not log.get('isOnline', True)]
    failed_count = len(failures)

    http_errors = sum(1 for log in logs if log.get('errorType') == 'HTTP_ERROR' or (log.get('statusCode') and log.get('statusCode') >= 400))
    timeouts = sum(1 for log in logs if log.get('errorType') == 'TIMEOUT')

    # Latencies in last 5 checks (~5 mins) and last 15 checks (~15 mins)
    recent_5 = latencies[-5:] if total_checks >= 5 else latencies
    recent_15 = latencies[-15:] if total_checks >= 15 else latencies

    avg_5m = float(np.mean(recent_5))
    avg_15m = float(np.mean(recent_15))
    max_lat = float(np.max(latencies))
    min_lat = float(np.min(latencies))
    lat_std = float(np.std(latencies)) if len(latencies) > 1 else 0.0

    failed_pct = float((failed_count / total_checks) * 100.0)
    avail_pct = float(100.0 - failed_pct)

    # Growth trend: compare recent window vs earlier baseline
    if total_checks > 5 and avg_15m > 0:
        growth_trend = float((avg_5m - avg_15m) / avg_15m)
    elif total_checks >= 3:
        early_baseline = float(np.mean(latencies[:-2]))
        recent_tail = float(np.mean(latencies[-2:]))
        growth_trend = float((recent_tail - early_baseline) / early_baseline) if early_baseline > 0 else 0.0
    else:
        growth_trend = 0.0

    return {
        'avg_response_time_5m': round(avg_5m, 2),
        'avg_response_time_15m': round(avg_15m, 2),
        'max_response_time': round(max_lat, 2),
        'min_response_time': round(min_lat, 2),
        'http_error_count': float(http_errors),
        'timeout_count': float(timeouts),
        'failed_request_pct': round(failed_pct, 2),
        'recent_availability_pct': round(avail_pct, 2),
        'response_time_growth_trend': round(growth_trend, 4),
        'latency_std': round(lat_std, 2),
    }

import pandas as pd

def features_dict_to_dataframe(features: Dict[str, float]) -> pd.DataFrame:
    return pd.DataFrame([[features[col] for col in FEATURE_COLUMNS]], columns=FEATURE_COLUMNS)

def features_dict_to_array(features: Dict[str, float]) -> pd.DataFrame:
    return pd.DataFrame([[features[col] for col in FEATURE_COLUMNS]], columns=FEATURE_COLUMNS)
