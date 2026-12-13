import mongoose from "mongoose";
import { DEMO_LIVE_COMPETITION_SEED_TAG } from "../constants/demoSeed.js";

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    selectedOptionIndex: { type: Number, default: null },
    codeAnswer: { type: String, maxlength: 20000, default: "" },
    isCorrect: { type: Boolean, default: false },
    pointsEarned: { type: Number, default: 0 },
  },
  { _id: false },
);

const competitionAttemptSchema = new mongoose.Schema(
  {
    seedTag: {
      type: String,
      enum: [DEMO_LIVE_COMPETITION_SEED_TAG],
      select: false,
    },
    competition: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Competition",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    attemptNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ["in_progress", "submitted", "expired"],
      default: "submitted",
      index: true,
    },
    evaluationStatus: {
      type: String,
      enum: ["evaluated", "pending_evaluation"],
      default: "evaluated",
    },
    startedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    expiredAt: {
      type: Date,
      default: null,
    },
    answerVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    answers: {
      type: [answerSchema],
      default: [],
    },
    score: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxScore: {
      type: Number,
      default: 0,
      min: 0,
    },
    percentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    timeSpentSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

competitionAttemptSchema.index(
  { competition: 1, user: 1, attemptNumber: 1 },
  { unique: true, name: "competition_user_attempt_sequence_unique" },
);
competitionAttemptSchema.index(
  { competition: 1, user: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "in_progress" },
    name: "competition_user_active_attempt_unique",
  },
);
competitionAttemptSchema.index({ competition: 1, score: -1, timeSpentSeconds: 1 });

const CompetitionAttempt = mongoose.model(
  "CompetitionAttempt",
  competitionAttemptSchema,
);

export default CompetitionAttempt;
