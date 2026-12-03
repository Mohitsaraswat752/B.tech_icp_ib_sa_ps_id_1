import mongoose from 'mongoose';

const editableTextSchema = new mongoose.Schema(
  {
    value: {
      type: String,
      default: '',
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const portfolioProjectSchema = new mongoose.Schema(
  {
    repoId: Number,
    title: String,
    description: {
      type: editableTextSchema,
      default: () => ({ value: '', isEdited: false }),
    },
    tags: {
      type: [String],
      default: [],
    },
    liveUrl: String,
    repoUrl: String,
    visible: {
      type: Boolean,
      default: true,
    },
    order: Number,
    score: Number,
    isMissing: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const portfolioSectionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
    },
    items: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  { _id: false }
);

const portfolioSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      unique: true,
      required: true,
    },
    slug: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9-]{3,30}$/,
    },
    status: {
      type: String,
      enum: [
        'DRAFT',
        'GENERATING',
        'READY',
        'FAILED',
        'PUBLISHED',
        'TAKEN_DOWN',
      ],
      default: 'DRAFT',
    },
    headline: {
      type: editableTextSchema,
      default: () => ({ value: '', isEdited: false }),
    },
    bio: {
      type: editableTextSchema,
      default: () => ({ value: '', isEdited: false }),
    },
    projects: {
      type: [portfolioProjectSchema],
      default: [],
    },
    sections: {
      type: [portfolioSectionSchema],
      default: [],
    },
    templateId: {
      type: String,
      default: 'minimal',
    },
    theme: {
      accent: String,
      mode: String,
      fontPair: String,
    },
    snapshotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Snapshot',
    },
    lastSyncedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export const Portfolio = mongoose.model('Portfolio', portfolioSchema);
export default Portfolio;
