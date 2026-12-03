import mongoose from 'mongoose';

const generationStepSchema = new mongoose.Schema(
  {
    step: String,
    status: String,
    ms: Number,
    error: String,
  },
  { _id: false }
);

const generationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  username: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  status: {
    type: String,
    enum: ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED'],
    default: 'PENDING',
  },
  steps: {
    type: [generationStepSchema],
    default: [],
  },
  githubCalls: {
    type: Number,
    default: 0,
  },
  cacheHits: {
    type: Number,
    default: 0,
  },
  startedAt: {
    type: Date,
  },
  finishedAt: {
    type: Date,
  },
});

export const Generation = mongoose.model('Generation', generationSchema);
export default Generation;
