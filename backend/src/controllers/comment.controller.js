import asyncHandler from "../utils/asyncHandler.js";

import {
  createComment,
  getPostComments,
  deleteComment,
  updateComment,
  replyToComment,
  getReplies,
  toggleCommentLike,
} from "../services/comment.service.js";

export const createCommentController = asyncHandler(async (req, res) => {
  const comment = await createComment(
    req.params.postId,
    req.user.id,
    req.body.content,
  );

  res.status(201).json({
    success: true,
    message: "Comment added successfully.",
    data: { comment },
  });
});

export const getPostCommentsController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);

  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(20, Math.max(1, requestedLimit));

  const result = await getPostComments(
    req.params.postId,
    req.user.id,
    page,
    limit,
  );

  res.status(200).json({
    success: true,
    message: "Comments retrieved successfully.",
    data: result,
  });
});

export const deleteCommentController = asyncHandler(async (req, res) => {
  await deleteComment(req.params.commentId, req.user.id);

  res.status(200).json({
    success: true,
    message: "Comment deleted successfully.",
  });
});

export const updateCommentController = asyncHandler(async (req, res) => {
  const comment = await updateComment(
    req.params.commentId,
    req.user.id,
    req.body.content,
  );

  res.status(200).json({
    success: true,
    message: "Comment updated successfully.",
    data: { comment },
  });
});

export const replyToCommentController = asyncHandler(async (req, res) => {
  const comment = await replyToComment(
    req.params.postId,
    req.params.commentId,
    req.user.id,
    req.body.content,
  );

  res.status(201).json({
    success: true,
    message: "Reply added successfully.",
    data: { comment },
  });
});

export const getRepliesController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(20, Math.max(1, requestedLimit));

  const result = await getReplies(
    req.params.commentId,
    req.user.id,
    page,
    limit,
  );

  res.status(200).json({
    success: true,
    message: "Replies retrieved successfully.",
    data: result,
  });
});

export const toggleCommentLikeController = asyncHandler(async (req, res) => {
  const result = await toggleCommentLike(req.params.commentId, req.user.id);

  res.status(200).json({
    success: true,
    message: result.isLiked
      ? "Comment liked successfully."
      : "Comment unliked successfully.",
    data: result,
  });
});
