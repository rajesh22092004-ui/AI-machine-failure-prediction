import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes.predictionRoutes import router as prediction_router

app = FastAPI(
    title="PredictWeb AI - Website Failure Prediction Service",
    description="Microservice providing 15-minute failure probability forecasting and Isolation Forest anomaly detection.",
    version="1.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(prediction_router)

@app.get("/")
def root():
    return {
        "status": "online",
        "service": "PredictWeb AI Service",
        "health": "/api/ai/health",
    }

@app.get("/api/ai/health")
def health_check():
    rf_exists = os.path.exists(os.path.join(os.path.dirname(__file__), 'models', 'random_forest.pkl'))
    iso_exists = os.path.exists(os.path.join(os.path.dirname(__file__), 'models', 'isolation_forest.pkl'))
    return {
        "status": "online",
        "service": "PredictWeb AI Service",
        "modelsLoaded": rf_exists and iso_exists,
        "version": "1.0.0",
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", os.environ.get("AI_SERVICE_PORT", 8000)))
    is_dev = os.environ.get("ENV", "production") == "development"
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=is_dev)
