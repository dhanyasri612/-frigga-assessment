import mongoose from "mongoose";
import { DEMO_COMMUNITY_SEED_TAG } from "../constants/demoSeed.js";

const replySchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    seedTag: {
      type: String,
      enum: [DEMO_COMMUNITY_SEED_TAG],
      select: false,
    },
  },
  { timestamps: true },
);

const discussionSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
    tags: { type: [String], default: [] },
    seedTag: {
      type: String,
      enum: [DEMO_COMMUNITY_SEED_TAG],
      select: false,
    },
    replies: { type: [replySchema], default: [] },
  },
  { timestamps: true },
);

const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "moderator", "member"], default: "member" },
    joinedAt: { type: Date, default: Date.now },
    seedTag: {
      type: String,
      enum: [DEMO_COMMUNITY_SEED_TAG],
      select: false,
    },
  },
  { timestamps: false },
);

const invitationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined"],
      default: "pending",
    },
    invitedAt: { type: Date, default: Date.now },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: false },
);

const projectSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1500, default: "" },
    repoUrl: { type: String, trim: true, maxlength: 500, default: "" },
    neededSkills: { type: [String], default: [] },
    status: { type: String, enum: ["open", "in_progress", "completed"], default: "open" },
  },
  { timestamps: true },
);

const circleSchema = new mongoose.Schema(
  {
    seedTag: {
      type: String,
      enum: [DEMO_COMMUNITY_SEED_TAG],
      select: false,
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    category: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "General",
    },
    skills: {
      type: [String],
      default: [],
    },
    interests: {
      type: [String],
      default: [],
    },
    goals: {
      type: [String],
      default: [],
    },
    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },
    members: { type: [memberSchema], default: [] },
    invitations: { type: [invitationSchema], default: [] },
    discussions: { type: [discussionSchema], default: [] },
    projects: { type: [projectSchema], default: [] },
  },
  { timestamps: true },
);

circleSchema.index({ name: "text", description: "text", skills: "text", interests: "text" });
circleSchema.index({ "members.user": 1 });
circleSchema.index({ "invitations.user": 1, "invitations.status": 1 });

const Circle = mongoose.model("Circle", circleSchema);

export default Circle;
