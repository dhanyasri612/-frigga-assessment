import mongoose from 'mongoose';
import { DEMO_COMMUNITY_SEED_TAG } from '../constants/demoSeed.js';

const followSchema = new mongoose.Schema({
  seedTag: {
    type: String,
    enum: [DEMO_COMMUNITY_SEED_TAG],
    select: false,
  },
  follower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  following: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

followSchema.index({ follower: 1, following: 1 }, { unique: true });
followSchema.index({ following: 1 });

const Follow = mongoose.model('Follow', followSchema);

export default Follow;
