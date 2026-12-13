import mongoose from "mongoose";
import { DEMO_COMMUNITY_SEED_TAG } from "../constants/demoSeed.js";

const commentSchema = new mongoose.Schema(
  {
    seedTag: {
      type: String,
      enum: [DEMO_COMMUNITY_SEED_TAG],
      select: false,
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      index: true,
    },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    content: {
      type: String,
      required: [true, "Comment content is required."],
      trim: true,
      maxlength: [1000, "Comment cannot exceed 1000 characters."],
    },

    status: {
      type: String,
      enum: ["active", "deleted"],
      default: "active",
    },

    parentComment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
      index: true,
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  },
);

commentSchema.index({ post: 1, createdAt: -1 });
commentSchema.index({ post: 1, parentComment: 1, createdAt: -1 });

const Comment = mongoose.model("Comment", commentSchema);

export default Comment;
