import asyncHandler from "../utils/asyncHandler.js";
import User from "../models/User.js";
import Post from "../models/Post.js";
import Competition from "../models/Competition.js";

export const getAdminSummaryController = asyncHandler(async (req, res) => {
  const [users, activePosts, publishedCompetitions] = await Promise.all([
    User.countDocuments({ accountStatus: "active", isEmailVerified: true }),
    Post.countDocuments({ status: "active" }),
    Competition.countDocuments({ status: "published" }),
  ]);

  res.status(200).json({
    success: true,
    message: "Admin summary retrieved successfully.",
    data: { users, activePosts, publishedCompetitions },
  });
});
