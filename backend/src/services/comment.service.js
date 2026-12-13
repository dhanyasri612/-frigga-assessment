import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Post from "../models/Post.js";
import { findAccessiblePost } from "../utils/postAccess.js";
import { createNotification } from "./notification.service.js";

async function findAccessibleComment(commentId, userId) {
  const comment = await Comment.findOne({
    _id: commentId,
    status: "active",
  });
  if (!comment || !(await findAccessiblePost(comment.post, userId))) {
    const error = new Error("Comment not found or unavailable.");
    error.statusCode = 404;
    throw error;
  }
  return comment;
}

export const createComment = async (postId, userId, content, seedOptions = {}) => {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    const error = new Error("Invalid post ID.");
    error.statusCode = 400;
    throw error;
  }

  const post = await findAccessiblePost(postId, userId);

  if (!post) {
    const error = new Error("Post not found or unavailable.");
    error.statusCode = 404;
    throw error;
  }

  const comment = await Comment.create({
    ...(seedOptions._id ? { _id: seedOptions._id } : {}),
    ...(seedOptions.seedTag ? { seedTag: seedOptions.seedTag } : {}),
    post: postId,
    author: userId,
    content,
  });

  await Post.updateOne(
    { _id: postId, status: "active" },
    { $inc: { commentsCount: 1 } },
  );

  await createNotification({
    recipient: post.author,
    actor: userId,
    type: "comment",
    post: postId,
    comment: comment._id,
    dedupeKey: `comment:${comment._id}`,
  });

  await comment.populate({
    path: "author",
    select: "name profile.avatar",
  });

  return comment;
};

export const getPostComments = async (postId, userId, page = 1, limit = 10) => {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    const error = new Error("Invalid post ID.");
    error.statusCode = 400;
    throw error;
  }

  const post = await findAccessiblePost(postId, userId);

  if (!post) {
    const error = new Error("Post not found or unavailable.");
    error.statusCode = 404;
    throw error;
  }

  const skip = (page - 1) * limit;

  const filter = {
    post: postId,
    status: "active",
    parentComment: null,
  };

  const [comments, totalComments] = await Promise.all([
    Comment.find(filter)
      .populate({
        path: "author",
        select: "name profile.avatar",
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Comment.countDocuments(filter),
  ]);

  return {
    comments,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalComments / limit),
      totalComments,
      hasNextPage: page * limit < totalComments,
      hasPreviousPage: page > 1,
    },
  };
};

export const deleteComment = async (commentId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(commentId)) {
    const error = new Error("Invalid comment ID.");
    error.statusCode = 400;
    throw error;
  }

  await findAccessibleComment(commentId, userId);

  const comment = await Comment.findOneAndUpdate(
    {
      _id: commentId,
      author: userId,
      status: "active",
    },
    {
      $set: { status: "deleted" },
    },
    { new: true },
  );

  if (!comment) {
    const error = new Error(
      "Comment not found or you cannot delete this comment.",
    );
    error.statusCode = 404;
    throw error;
  }

  await Post.updateOne(
    {
      _id: comment.post,
      commentsCount: { $gt: 0 },
    },
    {
      $inc: { commentsCount: -1 },
    },
  );

  return comment;
};

export const updateComment = async (commentId, userId, content) => {
  if (!mongoose.Types.ObjectId.isValid(commentId)) {
    const error = new Error("Invalid comment ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!content || !content.trim()) {
    const error = new Error("Comment content cannot be empty.");
    error.statusCode = 400;
    throw error;
  }

  if (content.trim().length > 1000) {
    const error = new Error("Comment cannot exceed 1000 characters.");
    error.statusCode = 400;
    throw error;
  }

  await findAccessibleComment(commentId, userId);

  const comment = await Comment.findOneAndUpdate(
    {
      _id: commentId,
      author: userId,
      status: "active",
    },
    {
      $set: { content: content.trim() },
    },
    { new: true, runValidators: true },
  ).populate({
    path: "author",
    select: "name profile.avatar",
  });

  if (!comment) {
    const error = new Error(
      "Comment not found or you cannot edit this comment.",
    );
    error.statusCode = 404;
    throw error;
  }

  return comment;
};


export const replyToComment = async (
  postId,
  commentId,
  userId,
  content,
  seedOptions = {},
) => {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    const error = new Error("Invalid post ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!mongoose.Types.ObjectId.isValid(commentId)) {
    const error = new Error("Invalid comment ID.");
    error.statusCode = 400;
    throw error;
  }

  const post = await findAccessiblePost(postId, userId);
  if (!post) {
    const error = new Error("Post not found or unavailable.");
    error.statusCode = 404;
    throw error;
  }

  const parentComment = await Comment.findOne({
    _id: commentId,
    post: postId,
    status: "active",
  });
  if (!parentComment) {
    const error = new Error("Parent comment not found.");
    error.statusCode = 404;
    throw error;
  }

  const comment = await Comment.create({
    ...(seedOptions._id ? { _id: seedOptions._id } : {}),
    ...(seedOptions.seedTag ? { seedTag: seedOptions.seedTag } : {}),
    post: postId,
    author: userId,
    content,
    parentComment: commentId,
  });

  await Post.updateOne(
    { _id: postId, status: "active" },
    { $inc: { commentsCount: 1 } },
  );

  await createNotification({
    recipient: parentComment.author,
    actor: userId,
    type: "reply",
    post: postId,
    comment: comment._id,
    dedupeKey: `reply:${comment._id}`,
  });

  await comment.populate({
    path: "author",
    select: "name profile.avatar",
  });

  return comment;
};


export const getReplies = async (commentId, userId, page = 1, limit = 10) => {
  if (!mongoose.Types.ObjectId.isValid(commentId)) {
    const error = new Error("Invalid comment ID.");
    error.statusCode = 400;
    throw error;
  }

  const parentComment = await Comment.findOne({
    _id: commentId,
    status: "active",
  });
  if (!parentComment || !(await findAccessiblePost(parentComment.post, userId))) {
    const error = new Error("Comment not found or unavailable.");
    error.statusCode = 404;
    throw error;
  }

  const skip = (page - 1) * limit;

  const filter = {
    parentComment: commentId,
    post: parentComment.post,
    status: "active",
  };

  const [comments, totalComments] = await Promise.all([
    Comment.find(filter)
      .populate({
        path: "author",
        select: "name profile.avatar",
      })
      .sort({ createdAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Comment.countDocuments(filter),
  ]);

  return {
    comments,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalComments / limit),
      totalComments,
      hasNextPage: page * limit < totalComments,
      hasPreviousPage: page > 1,
    },
  };
};


export const toggleCommentLike = async (commentId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(commentId)) {
    const error = new Error("Invalid comment ID.");
    error.statusCode = 400;
    throw error;
  }

  const comment = await findAccessibleComment(commentId, userId);

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const alreadyLiked = comment.likes.some(
    (id) => id.toString() === userId.toString(),
  );

  let updatedComment;

  if (alreadyLiked) {
    updatedComment = await Comment.findOneAndUpdate(
      { _id: commentId, status: "active" },
      { $pull: { likes: userObjectId } },
      { new: true, select: "likes" },
    );
  } else {
    updatedComment = await Comment.findOneAndUpdate(
      { _id: commentId, status: "active" },
      { $addToSet: { likes: userObjectId } },
      { new: true, select: "likes" },
    );
  }

  if (!updatedComment) {
    const error = new Error("Comment not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    commentId: updatedComment._id,
    isLiked: !alreadyLiked,
    likesCount: updatedComment.likes.length,
  };
};
