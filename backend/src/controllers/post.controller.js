import asyncHandler from "../utils/asyncHandler.js";

import {
  createPost,
  getFeedPosts,
  getDraftPosts,
  getUserPosts,
  getExploreOverview,
  togglePostLike,
  togglePostReaction,
  updatePost,
  deletePost,
  toggleSavePost,
  getSavedPosts,
} from "../services/post.service.js";

export const createPostController = asyncHandler(async (req, res) => {
  const post = await createPost(req.user.id, req.body);

  res.status(201).json({
    success: true,
    message:
      post.status === "draft"
        ? "Draft saved successfully."
        : "Knowledge post published successfully.",
    data: { post },
  });
});

export const getFeedPostsController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(30, Math.max(1, requestedLimit));

  const result = await getFeedPosts(
    req.user.id,
    page,
    limit,
    req.query.postType,
    req.query.search,
    req.query.resourceKind,
    req.query.tag,
  );

  res.status(200).json({
    success: true,
    message: "Feed retrieved successfully.",
    data: result,
  });
});

export const getDraftPostsController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const result = await getDraftPosts(req.user.id, page, 20);

  res.status(200).json({
    success: true,
    message: "Drafts retrieved successfully.",
    data: result,
  });
});

export const getUserPostsController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const result = await getUserPosts(req.params.userId, req.user.id, page, 20);

  res.status(200).json({
    success: true,
    message: "User posts retrieved successfully.",
    data: result,
  });
});

export const getExploreOverviewController = asyncHandler(async (req, res) => {
  const data = await getExploreOverview(req.user.id);

  res.status(200).json({
    success: true,
    message: "Explore overview retrieved successfully.",
    data,
  });
});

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

export const togglePostReactionController = asyncHandler(async (req, res) => {
  const result = await togglePostReaction(
    req.params.postId,
    req.user.id,
    req.body?.reactionType,
  );

  res.status(200).json({
    success: true,
    message: "Reaction updated.",
    data: result,
  });
});

export const updatePostController = asyncHandler(async (req, res) => {
  const post = await updatePost(req.params.postId, req.user.id, req.body);

  res.status(200).json({
    success: true,
    message: "Post updated successfully.",
    data: { post },
  });
});

export const deletePostController = asyncHandler(async (req, res) => {
  await deletePost(req.params.postId, req.user.id);

  res.status(200).json({
    success: true,
    message: "Post deleted successfully.",
  });
});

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
