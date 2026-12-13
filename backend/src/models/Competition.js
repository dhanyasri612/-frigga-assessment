import mongoose from "mongoose";
import {
  DEMO_COMMUNITY_SEED_TAG,
  DEMO_LIVE_COMPETITION_SEED_TAG,
} from "../constants/demoSeed.js";

const questionSchema = new mongoose.Schema({
  prompt: { type: String, required: true, trim: true, maxlength: 2000 },
  type: { type: String, enum: ["mcq", "coding"], default: "mcq" },
  options: { type: [String], default: [] },
  correctOptionIndex: { type: Number, default: 0 },
  explanation: { type: String, trim: true, maxlength: 1500, default: "" },
  points: { type: Number, default: 10, min: 1, max: 100 },
  language: { type: String, trim: true, maxlength: 40, default: "javascript" },
  codeStarter: { type: String, maxlength: 5000, default: "" },
  sampleInput: { type: String, maxlength: 1000, default: "" },
  sampleOutput: { type: String, maxlength: 1000, default: "" },
});

const competitionSchema = new mongoose.Schema(
  {
    seedTag: {
      type: String,
      enum: [DEMO_COMMUNITY_SEED_TAG, DEMO_LIVE_COMPETITION_SEED_TAG],
      select: false,
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },
    type: {
      type: String,
      enum: ["quiz", "coding"],
      default: "quiz",
      index: true,
    },
    difficulty: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "intermediate",
    },
    topics: {
      type: [String],
      default: [],
    },
    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
      index: true,
    },
    inviteCode: {
      type: String,
      trim: true,
      default: "",
    },
    invitedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    durationMinutes: {
      type: Number,
      default: 20,
      min: 1,
      max: 300,
    },
    maxAttempts: {
      type: Number,
      default: 1,
      min: 1,
      max: 10,
    },
    maxParticipants: {
      type: Number,
      default: null,
      min: 1,
      max: 10000,
    },
    startsAt: {
      type: Date,
      required: true,
    },
    endsAt: {
      type: Date,
      required: true,
    },
    questions: {
      type: [questionSchema],
      validate: {
        validator: (q) => q.length >= 1 && q.length <= 50,
        message: "A competition must have between 1 and 50 questions.",
      },
    },
    status: {
      type: String,
      enum: ["draft", "published", "ended", "cancelled"],
      default: "published",
      index: true,
    },
  },
  { timestamps: true },
);

competitionSchema.index({ startsAt: 1, endsAt: 1 });

const Competition = mongoose.model("Competition", competitionSchema);

export default Competition;
