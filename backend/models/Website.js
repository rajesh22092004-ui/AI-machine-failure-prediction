import mongoose from 'mongoose';

const websiteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Website must belong to a user'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Website name is required'],
      trim: true,
      maxlength: [120, 'Website name cannot exceed 120 characters'],
    },
    url: {
      type: String,
      required: [true, 'Website URL is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    monitoringInterval: {
      type: Number, // in seconds: 60, 120, 300, 600, etc.
      default: 60,
      min: [30, 'Monitoring interval cannot be under 30 seconds'],
    },
    currentStatus: {
      type: String,
      enum: ['online', 'offline', 'slow', 'degraded', 'unknown', 'paused'],
      default: 'unknown',
      index: true,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
      index: true,
    },
    lastSuccessfulCheckAt: {
      type: Date,
      default: null,
    },
    lastStatusCode: {
      type: Number,
      default: null,
    },
    lastResponseTime: {
      type: Number, // in milliseconds
      default: null,
    },
    lastErrorType: {
      type: String,
      default: null,
    },
    lastErrorMessage: {
      type: String,
      default: null,
    },
    uptimePercentage: {
      type: Number,
      default: 100,
    },
    failureRisk: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Unknown'],
      default: 'Unknown',
    },
    failureProbability: {
      type: Number,
      default: 0,
    },
    lastAnomalyScore: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate URLs for the same user
websiteSchema.index({ userId: 1, url: 1 }, { unique: true });

const Website = mongoose.model('Website', websiteSchema);
export default Website;
