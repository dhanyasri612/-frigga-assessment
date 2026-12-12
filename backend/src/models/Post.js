import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    content: {
      type: String,
      required: false,
      trim: true,
      maxlength: [2000, "Post cannot exceed 2000 characters."],
      default: "",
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

    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    visibility: {
      type: String,
      enum: ["public", "followers"],
      default: "public",
    },

    status: {
      type: String,
      enum: ["active", "deleted"],
      default: "active",
      index: true,
    },

    postType: {
      type: String,
      enum: ["thought", "note", "quiz", "project", "tutorial", "motivation"],
      default: "thought",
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
  },
  {
    timestamps: true,
  },
);

postSchema.index({ createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ postType: 1, createdAt: -1 });
postSchema.index({ saved: 1 });

const Post = mongoose.model("Post", postSchema);

export default Post;
