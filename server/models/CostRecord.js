import mongoose from 'mongoose';

const costRecordSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    month: { type: String, required: true, index: true }, // YYYY-MM
    service: { type: String, required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    region: { type: String, default: 'us-east-1' },
    source: { type: String, enum: ['demo', 'aws'], default: 'demo', index: true },
  },
  { timestamps: true }
);

costRecordSchema.index({ source: 1, date: 1, service: 1 });

export const CostRecord = mongoose.model('CostRecord', costRecordSchema);
