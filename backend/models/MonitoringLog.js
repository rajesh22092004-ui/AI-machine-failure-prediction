import mongoose from 'mongoose';

const monitoringLogSchema = new mongoose.Schema(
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
    url: {
      type: String,
      required: true,
    },
    statusCode: {
      type: Number,
      default: null,
      index: true,
    },
    responseTime: {
      type: Number, // in ms
      required: true,
      index: true,
    },
    isOnline: {
      type: Boolean,
      required: true,
      index: true,
    },
    statusCategory: {
      type: String,
      enum: ['online', 'offline', 'slow', 'degraded'],
      default: 'online',
    },
    errorType: {
      type: String,
      enum: [
        'HTTP_ERROR',
        'TIMEOUT',
        'DNS_ERROR',
        'SSL_ERROR',
        'CONNECTION_REFUSED',
        'NETWORK_ERROR',
        'SLOW_RESPONSE',
        null,
      ],
      default: null,
      index: true,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    checkedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

// Compound index for querying recent logs for a specific website sorted by time
monitoringLogSchema.index({ websiteId: 1, checkedAt: -1 });
monitoringLogSchema.index({ userId: 1, checkedAt: -1 });

// Retention index: logs expire after 60 days
monitoringLogSchema.index({ checkedAt: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 });

const MonitoringLog = mongoose.model('MonitoringLog', monitoringLogSchema);
export default MonitoringLog;
