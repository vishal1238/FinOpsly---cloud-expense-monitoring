import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    month: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}$/, 'Month must be in YYYY-MM format'],
      index: true,
    },
    limit: { type: Number, required: true, min: 1 },
    service: { type: String, default: 'ALL', trim: true },
    alertThresholds: { type: [Number], default: [80, 100] },
  },
  { timestamps: true }
);

export const Budget = mongoose.model('Budget', budgetSchema);
