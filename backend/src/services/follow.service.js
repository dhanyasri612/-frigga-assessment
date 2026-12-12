import mongoose from 'mongoose';
import Follow from '../models/Follow.js';
import User from '../models/User.js';


export const followUser = async (followerId, followingId) => {
  if (followerId.toString() === followingId.toString()) {
    const error = new Error("You cannot follow yourself.");
    error.statusCode = 400;
    throw error;
  }

  await Follow.findOneAndUpdate(
    { follower: followerId, following: followingId },
    { follower: followerId, following: followingId },
    { upsert: true, new: true },
  );

  return { isFollowing: true };
};


export const unfollowUser = async (followerId, followingId) => {
  await Follow.deleteOne({ follower: followerId, following: followingId });
  return { isFollowing: false };
};


export const getFollowers = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const [follows, total] = await Promise.all([
    Follow.find({ following: userId })
      .populate({ path: 'follower', select: 'name profile.avatar' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Follow.countDocuments({ following: userId }),
  ]);

  return {
    users: follows.map((f) => f.follower),
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      total,
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};


export const getFollowing = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const [follows, total] = await Promise.all([
    Follow.find({ follower: userId })
      .populate({ path: 'following', select: 'name profile.avatar' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Follow.countDocuments({ follower: userId }),
  ]);

  return {
    users: follows.map((f) => f.following),
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      total,
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};


export const getSuggestedUsers = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const me = await User.findById(userId).select('profile.interests profile.skills').lean();

  const interests = me?.profile?.interests || [];
  const skills = me?.profile?.skills || [];

  // IDs the user already follows
  const followingDocs = await Follow.find({ follower: userId }).select('following').lean();
  const followingIds = followingDocs.map((f) => f.following);

  const filter = {
    _id: { $nin: [...followingIds, new mongoose.Types.ObjectId(userId)] },
    accountStatus: 'active',
    isEmailVerified: true,
  };

  if (interests.length > 0 || skills.length > 0) {
    filter.$or = [
      { 'profile.interests': { $in: interests } },
      { 'profile.skills': { $in: skills } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name profile.avatar profile.bio profile.interests profile.skills')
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


export const isFollowing = async (followerId, followingId) => {
  const doc = await Follow.findOne({ follower: followerId, following: followingId }).lean();
  return !!doc;
};
