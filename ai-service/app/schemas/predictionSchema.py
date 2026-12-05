from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class TelemetryItem(BaseModel):
    timestamp: Optional[str] = None
    responseTime: float
    statusCode: Optional[int] = None
    isOnline: bool
    errorType: Optional[str] = None

class WebsiteTelemetryInput(BaseModel):
    websiteId: str
    url: str
    recentLogs: List[TelemetryItem] = Field(default_factory=list)

class PredictionResponse(BaseModel):
    websiteId: str
    failureProbability: float
    riskLevel: str  # "Low" | "Medium" | "High"
    predictionWindow: str = "Next 15 minutes"
    contributingFactors: List[str] = Field(default_factory=list)
    recommendation: str
    modelVersion: str = "v1.0.0-rf"
    isAnomaly: bool = False
    anomalyScore: float = 0.0
    insufficientData: bool = False
    message: Optional[str] = None
    features: Optional[Dict[str, float]] = None

class AnomalyResponse(BaseModel):
    websiteId: str
    isAnomaly: bool
    anomalyScore: float
    severity: str
    details: str

class ModelEvaluationReport(BaseModel):
    modelVersion: str
    datasetSize: int
    trainSize: int
    testSize: int
    accuracy: float
    precision: float
    recall: float
    f1Score: float
    confusionMatrix: List[List[int]]
    riskThresholds: Dict[str, str]
