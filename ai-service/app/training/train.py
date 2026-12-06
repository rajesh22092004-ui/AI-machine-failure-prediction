import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
from featureEngineering import FEATURE_COLUMNS

MODEL_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
DATASET_DIR = os.path.join(os.path.dirname(__file__), '..', 'dataset')

def generate_synthetic_dataset(num_samples: int = 1500, random_seed: int = 42) -> pd.DataFrame:
    """
    Generates synthetic training dataset representing multi-website health telemetry.
    Labeled as:
      will_fail_15m = 1 if the website experiences a failure outage in the subsequent 15 minutes.
      will_fail_15m = 0 if the website remains online and healthy.
    """
    np.random.seed(random_seed)
    data = []

    for _ in range(num_samples):
        profile = np.random.choice(
            ['healthy', 'degrading', 'failing_slow', 'fast_outage', 'sla_slow', 'intermittent'],
            p=[0.35, 0.15, 0.15, 0.15, 0.10, 0.10],
        )

        if profile == 'healthy':
            avg_15m = np.random.uniform(40, 450)
            avg_5m = avg_15m * np.random.uniform(0.85, 1.15)
            max_lat = avg_5m * np.random.uniform(1.1, 1.6)
            min_lat = avg_5m * np.random.uniform(0.6, 0.9)
            http_errors = 0
            timeouts = 0
            failed_pct = 0.0
            avail_pct = 100.0
            growth_trend = (avg_5m - avg_15m) / avg_15m
            lat_std = np.random.uniform(5, 60)
            will_fail = 0

        elif profile == 'degrading':
            avg_15m = np.random.uniform(300, 1200)
            avg_5m = avg_15m * np.random.uniform(1.4, 3.0)  # steep latency climb
            max_lat = avg_5m * np.random.uniform(1.4, 3.2)
            min_lat = np.random.uniform(100, 350)
            http_errors = np.random.choice([0, 1, 2], p=[0.5, 0.35, 0.15])
            timeouts = np.random.choice([0, 1], p=[0.75, 0.25])
            failed_pct = np.random.uniform(0, 15)
            avail_pct = 100.0 - failed_pct
            growth_trend = (avg_5m - avg_15m) / avg_15m
            lat_std = np.random.uniform(120, 700)
            will_fail = np.random.choice([0, 1], p=[0.20, 0.80])

        elif profile == 'failing_slow':
            avg_15m = np.random.uniform(1500, 4500)
            avg_5m = avg_15m * np.random.uniform(1.3, 3.0)
            max_lat = np.random.uniform(4500, 10000)
            min_lat = np.random.uniform(400, 1400)
            http_errors = np.random.randint(2, 10)
            timeouts = np.random.randint(1, 6)
            failed_pct = np.random.uniform(25, 100)
            avail_pct = 100.0 - failed_pct
            growth_trend = (avg_5m - avg_15m) / avg_15m
            lat_std = np.random.uniform(400, 2200)
            will_fail = 1

        elif profile == 'fast_outage':
            # Fast-failing HTTP 500/503 or CONNECTION_REFUSED outages (low latency, high failure rate)
            avg_15m = np.random.uniform(20, 600)
            avg_5m = avg_15m * np.random.uniform(0.8, 1.3)
            max_lat = avg_5m * np.random.uniform(1.05, 1.8)
            min_lat = avg_5m * np.random.uniform(0.5, 0.95)
            http_errors = np.random.randint(1, 10) if np.random.rand() < 0.7 else 0
            timeouts = 0 if http_errors > 0 else np.random.randint(0, 3)
            failed_pct = np.random.uniform(35, 100)
            avail_pct = 100.0 - failed_pct
            growth_trend = (avg_5m - avg_15m) / max(1.0, avg_15m)
            lat_std = np.random.uniform(3, 90)
            will_fail = 1

        elif profile == 'sla_slow':
            # Consistently slow server (>3000ms SLA violation) even without failures yet
            avg_15m = np.random.uniform(2800, 6500)
            avg_5m = np.random.uniform(3100, 8000)
            max_lat = avg_5m * np.random.uniform(1.0, 1.5)
            min_lat = avg_15m * np.random.uniform(0.7, 1.0)
            http_errors = np.random.choice([0, 1], p=[0.75, 0.25])
            timeouts = 0
            failed_pct = 0.0 if http_errors == 0 else np.random.uniform(5, 20)
            avail_pct = 100.0 - failed_pct
            growth_trend = (avg_5m - avg_15m) / max(1.0, avg_15m)
            lat_std = np.random.uniform(0, 400)
            will_fail = 1

        else: # intermittent
            avg_15m = np.random.uniform(150, 900)
            avg_5m = np.random.uniform(180, 1600)
            max_lat = np.random.uniform(1200, 5000)
            min_lat = np.random.uniform(40, 250)
            http_errors = np.random.randint(1, 4)
            timeouts = np.random.randint(0, 2)
            failed_pct = np.random.uniform(10, 35)
            avail_pct = 100.0 - failed_pct
            growth_trend = (avg_5m - avg_15m) / max(1.0, avg_15m)
            lat_std = np.random.uniform(80, 700)
            will_fail = np.random.choice([0, 1], p=[0.35, 0.65])

        data.append({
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
            'will_fail_15m': will_fail,
        })

    df = pd.DataFrame(data)
    return df

def train_models():
    os.makedirs(MODEL_DIR, exist_ok=True)
    os.makedirs(DATASET_DIR, exist_ok=True)

    print('[AI Training] Generating realistic historical telemetry dataset...')
    df = generate_synthetic_dataset(num_samples=1600, random_seed=42)
    csv_path = os.path.join(DATASET_DIR, 'training_data.csv')
    df.to_csv(csv_path, index=False)
    print(f'[AI Training] Saved training dataset ({len(df)} samples) to: {csv_path}')

    X = df[FEATURE_COLUMNS]
    y = df['will_fail_15m']

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )

    print(f'[AI Training] Training RandomForestClassifier (Train samples: {len(X_train)}, Test: {len(X_test)})...')
    rf = RandomForestClassifier(
        n_estimators=100,
        max_depth=8,
        min_samples_split=4,
        random_state=42,
        class_weight='balanced',
    )
    rf.fit(X_train, y_train)

    # Predictions on holdout test set
    y_pred = rf.predict(X_test)
    acc = float(accuracy_score(y_test, y_pred))
    prec = float(precision_score(y_test, y_pred, zero_division=0))
    rec = float(recall_score(y_test, y_pred, zero_division=0))
    f1 = float(f1_score(y_test, y_pred, zero_division=0))
    cm = confusion_matrix(y_test, y_pred).tolist()

    print(f'[AI Evaluation] Accuracy:  {acc * 100:.2f}%')
    print(f'[AI Evaluation] Precision: {prec * 100:.2f}%')
    print(f'[AI Evaluation] Recall:    {rec * 100:.2f}%')
    print(f'[AI Evaluation] F1-Score:  {f1 * 100:.2f}%')
    print(f'[AI Evaluation] Confusion Matrix: {cm}')

    # Train Isolation Forest for Anomaly Detection
    print('[AI Training] Training Isolation Forest for Anomaly Detection...')
    iso_forest = IsolationForest(
        n_estimators=100,
        contamination=0.12,
        random_state=42,
    )
    iso_forest.fit(X_train)

    # Save models
    rf_model_path = os.path.join(MODEL_DIR, 'random_forest.pkl')
    iso_model_path = os.path.join(MODEL_DIR, 'isolation_forest.pkl')
    joblib.dump(rf, rf_model_path)
    joblib.dump(iso_forest, iso_model_path)
    print(f'[AI Models] Saved Random Forest model to: {rf_model_path}')
    print(f'[AI Models] Saved Isolation Forest model to: {iso_model_path}')

    # Save evaluation report
    report = {
        'modelVersion': 'v1.0.0-rf',
        'modelAlgorithm': 'RandomForestClassifier (100 estimators)',
        'anomalyAlgorithm': 'IsolationForest (contamination=0.12)',
        'datasetSize': len(df),
        'trainSize': len(X_train),
        'testSize': len(X_test),
        'accuracy': round(acc, 4),
        'precision': round(prec, 4),
        'recall': round(rec, 4),
        'f1Score': round(f1, 4),
        'confusionMatrix': cm,
        'featureImportances': {
            col: round(float(imp), 4) for col, imp in zip(FEATURE_COLUMNS, rf.feature_importances_)
        },
        'riskThresholds': {
            'Low': '0% - 30%',
            'Medium': '31% - 60%',
            'High': '61% - 100%',
        },
    }

    report_path = os.path.join(MODEL_DIR, 'evaluation_report.json')
    with open(report_path, 'w') as f:
        json.dump(report, f, indent=2)
    print(f'[AI Evaluation] Saved model evaluation report to: {report_path}')

if __name__ == '__main__':
    train_models()
