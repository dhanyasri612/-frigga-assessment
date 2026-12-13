import Circle from "../models/Circle.js";
import Follow from "../models/Follow.js";
import Post from "../models/Post.js";
import ApiError from "./ApiError.js";

export async function canAccessPost(post, userId) {
  if (!post || post.status !== "active") {
    return false;
  }

  if (String(post.author) === String(userId)) {
    return true;
  }

  if (post.visibility === "public") {
    return true;
  }

  if (post.visibility === "followers") {
    return Boolean(
      await Follow.exists({
        follower: userId,
        following: post.author,
      }),
    );
  }

  if (post.visibility === "circle" && post.circle) {
    return Boolean(
      await Circle.exists({
        _id: post.circle,
        "members.user": userId,
      }),
    );
  }

  return false;
}

export async function findAccessiblePost(postId, userId) {
  const post = await Post.findOne({ _id: postId, status: "active" });
  return (await canAccessPost(post, userId)) ? post : null;
}

export async function getPostAccessFilter(userId) {
  const [following, circleIds] = await Promise.all([
    Follow.distinct("following", { follower: userId }),
    Circle.distinct("_id", { "members.user": userId }),
  ]);

  return {
    $or: [
      { author: userId },
      { visibility: "public" },
      { visibility: "followers", author: { $in: following } },
      { visibility: "circle", circle: { $in: circleIds } },
    ],
  };
}

export async function assertCircleMembership(circleId, userId) {
  if (!circleId) {
    throw new ApiError(400, "A Circle is required for Circle-only posts.");
  }

  const isMember = await Circle.exists({
    _id: circleId,
    "members.user": userId,
  });

  if (!isMember) {
    throw new ApiError(403, "Join this Circle before sharing a Circle-only post.");
  }
}
