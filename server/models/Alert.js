import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['budget_80', 'budget_100', 'anomaly'],
      required: true,
    },
    severity: {
      type: String,
      enum: ['warning', 'critical', 'info'],
      default: 'warning',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    service: { type: String, default: 'ALL' },
    date: { type: String, required: true },
    amount: { type: Number, default: 0 },
    changePercent: { type: Number, default: null },
    acknowledged: { type: Boolean, default: false },
    source: { type: String, enum: ['demo', 'aws'], default: 'demo' },
  },
  { timestamps: true }
);

export const Alert = mongoose.model('Alert', alertSchema);
