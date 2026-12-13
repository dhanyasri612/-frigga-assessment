import asyncHandler from "../utils/asyncHandler.js";
import { getUserProfile, updateUserProfile, getPublicProfile, searchUsers } from "../services/user.service.js";
import { updatePost, deletePost } from "../services/post.service.js";
import { getSuggestedUsers } from "../services/follow.service.js";

export const getMyProfile = asyncHandler(async (req, res) => {
  const user = await getUserProfile(req.user.id);

  res.status(200).json({
    success: true,
    message: "Profile retrieved successfully.",
    data: { user },
  });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user.id, req.body);

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: { user },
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


export const getPublicProfileController = asyncHandler(async (req, res) => {
  const profile = await getPublicProfile(req.params.userId, req.user.id);

  res.status(200).json({
    success: true,
    message: "Profile retrieved successfully.",
    data: { user: profile },
  });
});


export const searchUsersController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(20, Math.max(1, requestedLimit));

  const interests = req.query.interests
    ? req.query.interests.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const result = await searchUsers(
    req.query.q,
    interests,
    page,
    limit,
    req.user.id,
  );

  res.status(200).json({
    success: true,
    message: "Users retrieved successfully.",
    data: result,
  });
});


export const getSuggestionsUserController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(20, Math.max(1, requestedLimit));

  const result = await getSuggestedUsers(req.user.id, page, limit);

  res.status(200).json({
    success: true,
    message: "Suggestions retrieved successfully.",
    data: result,
  });
});