import mongoose from "mongoose";
import { DEMO_COMMUNITY_SEED_TAG } from "../constants/demoSeed.js";

const attachmentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    kind: {
      type: String,
      enum: [
        "document",
        "archive",
        "folder",
        "link",
        "github",
        "code",
        "dsa",
        "image",
        "video",
        "other",
      ],
      required: true,
    },
    title: { type: String, trim: true, maxlength: 200, default: "" },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    url: { type: String, trim: true, maxlength: 2000, default: "" },
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Upload",
      default: null,
    },
    fileName: { type: String, trim: true, maxlength: 255, default: "" },
    fileExt: { type: String, trim: true, maxlength: 20, default: "" },
    fileSize: { type: Number, min: 0, default: 0 },
    mimeType: { type: String, trim: true, maxlength: 120, default: "" },
    code: { type: String, maxlength: 20000, default: "" },
    language: { type: String, trim: true, maxlength: 40, default: "" },
    dsa: {
      problemTitle: { type: String, trim: true, maxlength: 200, default: "" },
      difficulty: { type: String, trim: true, maxlength: 30, default: "" },
      platform: { type: String, trim: true, maxlength: 60, default: "" },
      problemUrl: { type: String, trim: true, maxlength: 1000, default: "" },
      approach: { type: String, trim: true, maxlength: 2000, default: "" },
      timeComplexity: { type: String, trim: true, maxlength: 80, default: "" },
      spaceComplexity: { type: String, trim: true, maxlength: 80, default: "" },
    },
    github: {
      owner: { type: String, trim: true, maxlength: 100, default: "" },
      repo: { type: String, trim: true, maxlength: 100, default: "" },
      fullName: { type: String, trim: true, maxlength: 200, default: "" },
      description: { type: String, trim: true, maxlength: 500, default: "" },
      stars: { type: Number, default: null },
      forks: { type: Number, default: null },
      language: { type: String, trim: true, maxlength: 60, default: "" },
      topics: { type: [String], default: [] },
      htmlUrl: { type: String, trim: true, maxlength: 500, default: "" },
    },
    folderMeta: {
      folderName: { type: String, trim: true, maxlength: 200, default: "" },
      fileCount: { type: Number, default: 0 },
      totalSize: { type: Number, default: 0 },
      sampleFiles: { type: [String], default: [] },
    },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const postSchema = new mongoose.Schema(
  {
    seedTag: {
      type: String,
      enum: [DEMO_COMMUNITY_SEED_TAG],
      select: false,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters."],
      default: "",
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters."],
      default: "",
    },

    content: {
      type: String,
      required: false,
      trim: true,
      maxlength: [15000, "Post cannot exceed 15000 characters."],
      default: "",
    },

    attachments: {
      type: [attachmentSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 15,
        message: "A post can have up to 15 attachments.",
      },
    },

    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (tags) =>
          tags.length <= 10 && tags.every((tag) => tag.length <= 30),
        message: "A post can have up to 10 tags, each up to 30 characters.",
      },
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    demoSeededLikes: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      default: [],
      select: false,
    },

    reactions: {
      insightful: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      helpful: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      inspiring: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    },

    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    visibility: {
      type: String,
      enum: ["public", "followers", "circle"],
      default: "public",
    },

    circle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Circle",
      default: null,
      index: true,
    },

    status: {
      type: String,
      enum: ["active", "draft", "deleted"],
      default: "active",
      index: true,
    },

    postType: {
      type: String,
      enum: [
        "knowledge",
        "thought",
        "note",
        "quiz",
        "project",
        "tutorial",
        "motivation",
      ],
      default: "knowledge",
      index: true,
    },

    typeData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    saved: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    demoSeededSaves: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

postSchema.index({ createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ postType: 1, createdAt: -1 });
postSchema.index({ saved: 1 });
postSchema.index({ "attachments.kind": 1 });
postSchema.index({ status: 1, visibility: 1, createdAt: -1, _id: -1 });
postSchema.index({ status: 1, circle: 1, createdAt: -1, _id: -1 });
postSchema.index({ "attachments.fileId": 1 });

const Post = mongoose.model("Post", postSchema);

export default Post;
