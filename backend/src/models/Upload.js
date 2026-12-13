import mongoose from "mongoose";
import { DEMO_COMMUNITY_SEED_TAG } from "../constants/demoSeed.js";

const uploadSchema = new mongoose.Schema(
  {
    seedTag: {
      type: String,
      enum: [DEMO_COMMUNITY_SEED_TAG],
      select: false,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    storedName: {
      type: String,
      required: true,
      unique: true,
    },
    ext: {
      type: String,
      required: true,
      maxlength: 20,
    },
    mimeType: {
      type: String,
      required: true,
      maxlength: 120,
    },
    kind: {
      type: String,
      enum: ["document", "archive", "image", "video", "code", "other"],
      default: "other",
    },
    size: {
      type: Number,
      required: true,
      min: 0,
    },
    visibility: {
      type: String,
      enum: ["public", "followers", "private", "circle"],
      default: "private",
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      default: null,
      index: true,
    },
  },
  { timestamps: true },
);

const Upload = mongoose.model("Upload", uploadSchema);

export default Upload;
