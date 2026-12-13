import User from "../models/User.js";
import Post from "../models/Post.js";
import Follow from "../models/Follow.js";
import Circle from "../models/Circle.js";
import CompetitionAttempt from "../models/CompetitionAttempt.js";


export const getUserProfile = async (userId) => {
  const user = await User.findById(userId).select(
    "name email role isEmailVerified accountStatus profile createdAt",
  );

  if (!user || !user.isEmailVerified || user.accountStatus !== "active") {
    const error = new Error("User account is unavailable.");
    error.statusCode = 404;
    throw error;
  }

  return user;
};


export const updateUserProfile = async (userId, profileData) => {
  const setFields = {};
  for (const [key, value] of Object.entries(profileData)) {
    if (key === "name") {
      setFields.name = value;
    } else {
      setFields[`profile.${key}`] = value;
    }
  }

  const user = await User.findOneAndUpdate(
    {
      _id: userId,
      isEmailVerified: true,
      accountStatus: "active",
    },
    {
      $set: setFields,
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("name email role isEmailVerified accountStatus profile createdAt");

  if (!user) {
    const error = new Error("User account is unavailable.");
    error.statusCode = 404;
    throw error;
  }

  return user;
};


export const getPublicProfile = async (userId, requestingUserId) => {
  const user = await User.findOne({
    _id: userId,
    isEmailVerified: true,
    accountStatus: "active",
  }).select("name profile createdAt").lean();

  if (!user) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  const [
    postsCount,
    followersCount,
    followingCount,
    following,
    circlesCount,
    competitionsCount,
    userPostsStats,
  ] = await Promise.all([
    Post.countDocuments({ author: userId, status: "active" }),
    Follow.countDocuments({ following: userId }),
    Follow.countDocuments({ follower: userId }),
    requestingUserId
      ? Follow.findOne({ follower: requestingUserId, following: userId }).lean()
      : Promise.resolve(null),
    Circle.countDocuments({ "members.user": userId }),
    CompetitionAttempt.distinct("competition", { user: userId }).then((ids) => ids.length),
    Post.find({ author: userId, status: "active" }).select("likes attachments").lean(),
  ]);

  const resourcesCount = userPostsStats.reduce(
    (sum, p) => sum + (p.attachments?.length || 0),
    0,
  );
  const totalLikesReceived = userPostsStats.reduce(
    (sum, p) => sum + (p.likes?.length || 0),
    0,
  );

  return {
    ...user,
    postsCount,
    followersCount,
    followingCount,
    circlesCount,
    competitionsCount,
    resourcesCount,
    totalLikesReceived,
    isFollowing: !!following,
  };
};


export const searchUsers = async (
  query,
  interests,
  page = 1,
  limit = 10,
  requestingUserId = null,
) => {
  const skip = (page - 1) * limit;

  const filter = {
    isEmailVerified: true,
    accountStatus: "active",
  };
  const filters = [];

  if (query) {
    const escapedQuery = String(query)
      .trim()
      .slice(0, 100)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (escapedQuery) {
      const regex = { $regex: escapedQuery, $options: "i" };
      filters.push({
        $or: [
          { name: regex },
          { "profile.interests": regex },
          { "profile.skills": regex },
        ],
      });
    }
  }

  if (interests && interests.length > 0) {
    filters.push({ "profile.interests": { $in: interests } });
  }
  if (filters.length > 0) filter.$and = filters;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name profile.avatar profile.bio profile.interests profile.skills")
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  if (requestingUserId && users.length > 0) {
    const follows = await Follow.find({
      follower: requestingUserId,
      following: { $in: users.map((user) => user._id) },
    })
      .select("following")
      .lean();
    const followingIds = new Set(follows.map((follow) => String(follow.following)));
    users.forEach((user) => {
      user.isFollowing = followingIds.has(String(user._id));
    });
  }

  return {
    users,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      total,
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};
