import mongoose from 'mongoose';

const apiQuotaSchema = new mongoose.Schema({
  tokenType: {
    type: String,
    required: true,
    trim: true,
  },
  remaining: {
    type: Number,
    required: true,
  },
  resetAt: {
    type: Date,
    required: true,
  },
  sampledAt: {
    type: Date,
    default: Date.now,
  },
});

export const ApiQuota = mongoose.model('ApiQuota', apiQuotaSchema);
export default ApiQuota;
