import User from "../models/User.js";
import Post from "../models/Post.js";
import Follow from "../models/Follow.js";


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
  const user = await User.findOneAndUpdate(
    {
      _id: userId,
      isEmailVerified: true,
      accountStatus: "active",
    },
    {
      $set: Object.fromEntries(
        Object.entries(profileData).map(([key, value]) => [
          `profile.${key}`,
          value,
        ]),
      ),
    },
    {
      new: true,
      runValidators: true,
    },
  ).select("name email role isEmailVerified profile createdAt");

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

  const [postsCount, followersCount, followingCount, following] = await Promise.all([
    Post.countDocuments({ author: userId, status: "active" }),
    Follow.countDocuments({ following: userId }),
    Follow.countDocuments({ follower: userId }),
    requestingUserId
      ? Follow.findOne({ follower: requestingUserId, following: userId }).lean()
      : Promise.resolve(null),
  ]);

  return {
    ...user,
    postsCount,
    followersCount,
    followingCount,
    isFollowing: !!following,
  };
};


export const searchUsers = async (query, interests, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const filter = {
    isEmailVerified: true,
    accountStatus: "active",
  };

  if (query) {
    filter.name = { $regex: query, $options: "i" };
  }

  if (interests && interests.length > 0) {
    filter["profile.interests"] = { $in: interests };
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name profile.avatar profile.bio profile.interests profile.skills")
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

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
