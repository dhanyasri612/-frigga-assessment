import asyncHandler from "../utils/asyncHandler.js";
import { getUserProfile, updateUserProfile } from "../services/user.service.js";
import { updatePost, deletePost } from "../services/post.service.js";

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

