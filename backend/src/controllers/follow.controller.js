import asyncHandler from '../utils/asyncHandler.js';
import {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getSuggestedUsers,
} from '../services/follow.service.js';


export const followUserController = asyncHandler(async (req, res) => {
  const result = await followUser(req.user.id, req.params.userId);

  res.status(200).json({
    success: true,
    message: "User followed successfully.",
    data: result,
  });
});


export const unfollowUserController = asyncHandler(async (req, res) => {
  const result = await unfollowUser(req.user.id, req.params.userId);

  res.status(200).json({
    success: true,
    message: "User unfollowed successfully.",
    data: result,
  });
});


export const getFollowersController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(20, Math.max(1, requestedLimit));

  const result = await getFollowers(
    req.params.userId,
    page,
    limit,
    req.user.id,
  );

  res.status(200).json({
    success: true,
    message: "Followers retrieved successfully.",
    data: result,
  });
});


export const getFollowingController = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(20, Math.max(1, requestedLimit));

  const result = await getFollowing(
    req.params.userId,
    page,
    limit,
    req.user.id,
  );

  res.status(200).json({
    success: true,
    message: "Following retrieved successfully.",
    data: result,
  });
});


export const getSuggestionsController = asyncHandler(async (req, res) => {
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
