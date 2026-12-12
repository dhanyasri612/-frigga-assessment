import asyncHandler from "../utils/asyncHandler.js";

import {
  createPost,
  getFeedPosts,
  togglePostLike,
  updatePost,
  deletePost,
  toggleSavePost,
  getSavedPosts,
} from "../services/post.service.js";

// Create post
export const createPostController = asyncHandler(async (req, res) => {
  const post = await createPost(req.user.id, req.body);

  res.status(201).json({
    success: true,
    message: "Post created successfully.",
    data: { post },
  });
});

// Get feed
export const getFeedPostsController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(20, Math.max(1, requestedLimit));

  const result = await getFeedPosts(
    req.user.id,
    page,
    limit,
    req.query.postType,
    req.query.search,
  );

  res.status(200).json({
    success: true,
    message: "Feed retrieved successfully.",
    data: result,
  });
});

// Like / Unlike post
export const togglePostLikeController = asyncHandler(async (req, res) => {
  const result = await togglePostLike(req.params.postId, req.user.id);

  res.status(200).json({
    success: true,
    message: result.isLiked
      ? "Post liked successfully."
      : "Post unliked successfully.",
    data: result,
  });
});

// Edit post
export const updatePostController = asyncHandler(async (req, res) => {
  const post = await updatePost(req.params.postId, req.user.id, req.body);

  res.status(200).json({
    success: true,
    message: "Post updated successfully.",
    data: { post },
  });
});

// Delete post
export const deletePostController = asyncHandler(async (req, res) => {
  await deletePost(req.params.postId, req.user.id);

  res.status(200).json({
    success: true,
    message: "Post deleted successfully.",
  });
});

// Save / Unsave post
export const togglePostSaveController = asyncHandler(async (req, res) => {
  const result = await toggleSavePost(req.params.postId, req.user.id);

  res.status(200).json({
    success: true,
    message: result.isSaved
      ? "Post saved successfully."
      : "Post unsaved successfully.",
    data: result,
  });
});

// Get saved posts
export const getSavedPostsController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(20, Math.max(1, requestedLimit));

  const result = await getSavedPosts(req.user.id, page, limit);

  res.status(200).json({
    success: true,
    message: "Saved posts retrieved successfully.",
    data: result,
  });
});
