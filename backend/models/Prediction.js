import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    websiteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Website',
      required: true,
      index: true,
    },
    failureProbability: {
      type: Number, // 0.0 to 1.0
      required: true,
      index: true,
    },
    riskLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Unknown'],
      required: true,
      index: true,
    },
    predictionWindow: {
      type: String,
      default: 'Next 15 minutes',
    },
    contributingFactors: {
      type: [String],
      default: [],
    },
    recommendation: {
      type: String,
      required: true,
    },
    modelVersion: {
      type: String,
      default: 'v1.0.0-rf',
    },
    isAnomaly: {
      type: Boolean,
      default: false,
    },
    anomalyScore: {
      type: Number,
      default: 0.0,
    },
    features: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    predictedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

predictionSchema.index({ websiteId: 1, predictedAt: -1 });

const Prediction = mongoose.model('Prediction', predictionSchema);
export default Prediction;
