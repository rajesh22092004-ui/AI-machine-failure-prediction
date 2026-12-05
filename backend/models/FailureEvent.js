import mongoose from 'mongoose';

const failureEventSchema = new mongoose.Schema(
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
    errorType: {
      type: String,
      required: true,
      index: true,
    },
    errorMessage: {
      type: String,
      required: true,
    },
    statusCode: {
      type: Number,
      default: null,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    recoveredAt: {
      type: Date,
      default: null,
    },
    duration: {
      type: Number, // duration in seconds
      default: 0,
    },
    incidentStatus: {
      type: String,
      enum: ['ongoing', 'resolved'],
      default: 'ongoing',
      index: true,
    },
    consecutiveFailureCount: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
  }
);

failureEventSchema.index({ websiteId: 1, incidentStatus: 1, startedAt: -1 });
failureEventSchema.index({ userId: 1, incidentStatus: 1, startedAt: -1 });

const FailureEvent = mongoose.model('FailureEvent', failureEventSchema);
export default FailureEvent;
