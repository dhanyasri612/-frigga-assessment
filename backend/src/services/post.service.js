import Post from "../models/Post.js";
import Upload from "../models/Upload.js";
import mongoose from "mongoose";
import {
  assertCircleMembership,
  findAccessiblePost,
  getPostAccessFilter,
} from "../utils/postAccess.js";
import ApiError from "../utils/ApiError.js";
import { createNotification } from "./notification.service.js";

function assertPostHasContent(post) {
  const hasContent =
    post.title?.trim() ||
    post.content?.trim() ||
    (post.attachments && post.attachments.length > 0);

  if (!hasContent) {
    const error = new Error(
      "Please add a title, content, or at least one resource attachment.",
    );
    error.statusCode = 400;
    throw error;
  }
}

async function syncAttachmentUploads(post, userId, previousFileIds = []) {
  const fileIds = (post.attachments || [])
    .map((a) => a.fileId)
    .filter((id) => id && mongoose.Types.ObjectId.isValid(id));

  if (fileIds.length > 0) {
    const uploadVis =
      post.status === "draft" ? "private" : post.visibility;
    await Upload.updateMany(
      {
        _id: { $in: fileIds },
        owner: userId,
        $or: [{ postId: null }, { postId: post._id }],
      },
      { $set: { postId: post._id, visibility: uploadVis } },
    );
  }

  const retainedIds = new Set(fileIds.map(String));
  const removedFileIds = previousFileIds.filter(
    (fileId) => !retainedIds.has(String(fileId)),
  );
  if (removedFileIds.length > 0) {
    await Upload.updateMany(
      {
        _id: { $in: removedFileIds },
        owner: userId,
        postId: post._id,
      },
      { $set: { postId: null, visibility: "private" } },
    );
  }
}

async function assertAttachmentUploadOwnership(
  attachments = [],
  userId,
  postId = null,
) {
  const fileIds = [
    ...new Set(
      attachments
        .map((attachment) => attachment.fileId)
        .filter(Boolean)
        .map((fileId) => String(fileId)),
    ),
  ];

  if (fileIds.length === 0) {
    return;
  }

  if (fileIds.some((fileId) => !mongoose.Types.ObjectId.isValid(fileId))) {
    throw new ApiError(400, "An attachment references an invalid upload.");
  }

  const uploads = await Upload.find({ _id: { $in: fileIds } })
    .select("owner postId")
    .lean();
  if (
    uploads.length !== fileIds.length ||
    uploads.some(
      (upload) =>
        String(upload.owner) !== String(userId) ||
        (upload.postId && String(upload.postId) !== String(postId)),
    )
  ) {
    throw new ApiError(
      403,
      "You can only attach your unassigned files or files already attached to this post.",
    );
  }
}

async function getAccessibleActivePost(postId, userId) {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    const error = new Error("Invalid post ID.");
    error.statusCode = 400;
    throw error;
  }

  const post = await findAccessiblePost(postId, userId);
  if (!post) {
    const error = new Error("Post not found or unavailable.");
    error.statusCode = 404;
    throw error;
  }

  return post;
}

export const createPost = async (userId, postData, seedOptions = {}) => {
  assertPostHasContent(postData);

  if (postData.visibility === "circle" || postData.circle) {
    await assertCircleMembership(postData.circle, userId);
  }
  await assertAttachmentUploadOwnership(postData.attachments, userId);

  const post = await Post.create({
    ...(seedOptions._id ? { _id: seedOptions._id } : {}),
    ...(seedOptions.seedTag ? { seedTag: seedOptions.seedTag } : {}),
    author: userId,
    title: postData.title || "",
    description: postData.description || "",
    content: postData.content || "",
    attachments: postData.attachments || [],
    tags: [...new Set(postData.tags || [])],
    visibility: postData.visibility || "public",
    circle: postData.circle || null,
    status: postData.status || "active",
    postType: postData.postType || "knowledge",
    typeData: postData.typeData || {},
  });

  await syncAttachmentUploads(post, userId);

  await post.populate([
    { path: "author", select: "name profile.avatar profile.bio profile.skills" },
    { path: "circle", select: "name slug category" },
  ]);

  return post;
};

export const getFeedPosts = async (
  userId,
  page = 1,
  limit = 10,
  postType,
  search,
  resourceKind,
  tag,
) => {
  const skip = (page - 1) * limit;

  const filter = {
    status: "active",
    ...(await getPostAccessFilter(userId)),
  };

  if (postType) {
    filter.postType = postType;
  }

  if (resourceKind) {
    filter["attachments.kind"] = resourceKind;
  }

  if (tag) {
    filter.tags = { $regex: `^${tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" };
  }

  if (search) {
    const regex = { $regex: search, $options: "i" };
    filter.$and = [
      {
        $or: [
          { title: regex },
          { description: regex },
          { content: regex },
          { tags: regex },
        ],
      },
    ];
  }

  const [posts, totalPosts] = await Promise.all([
    Post.find(filter)
      .populate({
        path: "author",
        select: "name profile.avatar profile.bio profile.skills",
      })
      .populate({
        path: "circle",
        select: "name slug category",
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Post.countDocuments(filter),
  ]);

  return {
    posts,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalPosts / limit),
      totalPosts,
      hasNextPage: page * limit < totalPosts,
      hasPreviousPage: page > 1,
    },
  };
};

export const getDraftPosts = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;
  const filter = { author: userId, status: "draft" };

  const [posts, totalPosts] = await Promise.all([
    Post.find(filter)
      .populate({ path: "author", select: "name profile.avatar profile.bio" })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Post.countDocuments(filter),
  ]);

  return {
    posts,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalPosts / limit),
      totalPosts,
      hasNextPage: page * limit < totalPosts,
      hasPreviousPage: page > 1,
    },
  };
};

export const getUserPosts = async (targetUserId, requestingUserId, page = 1, limit = 12) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  const skip = (page - 1) * limit;
  const accessFilter = await getPostAccessFilter(requestingUserId);
  const filter = {
    author: targetUserId,
    status: "active",
    $and: [accessFilter],
  };

  const [posts, totalPosts] = await Promise.all([
    Post.find(filter)
      .populate({
        path: "author",
        select: "name profile.avatar profile.bio profile.skills",
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Post.countDocuments(filter),
  ]);

  return {
    posts,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalPosts / limit),
      totalPosts,
      hasNextPage: page * limit < totalPosts,
      hasPreviousPage: page > 1,
    },
  };
};

export const getExploreOverview = async (userId) => {
  const baseFilter = {
    status: "active",
    $or: [{ visibility: "public" }, { author: userId }],
  };

  const [recentPosts, resourcePosts, codeAndGithubPosts, allTaggedPosts] = await Promise.all([
    Post.find(baseFilter)
      .populate({ path: "author", select: "name profile.avatar profile.bio profile.skills" })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Post.find({
      ...baseFilter,
      "attachments.0": { $exists: true },
    })
      .populate({ path: "author", select: "name profile.avatar profile.bio" })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Post.find({
      ...baseFilter,
      "attachments.kind": { $in: ["github", "code", "dsa"] },
    })
      .populate({ path: "author", select: "name profile.avatar profile.bio" })
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Post.find(baseFilter).select("tags likes commentsCount saved").sort({ createdAt: -1 }).limit(80).lean(),
  ]);

  // Rank trending posts by engagement score (likes + comments*2 + saves*2)
  const trendingPosts = [...recentPosts]
    .sort((a, b) => {
      const scoreA = (a.likes?.length || 0) + (a.commentsCount || 0) * 2 + (a.saved?.length || 0) * 2;
      const scoreB = (b.likes?.length || 0) + (b.commentsCount || 0) * 2 + (b.saved?.length || 0) * 2;
      return scoreB - scoreA;
    })
    .slice(0, 6);

  // Aggregate technical topics from tags
  const tagFreq = {};
  for (const p of allTaggedPosts) {
    for (const tag of p.tags || []) {
      const key = tag.trim();
      if (key) tagFreq[key] = (tagFreq[key] || 0) + 1;
    }
  }
  const topics = Object.entries(tagFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14)
    .map(([tag, count]) => ({ tag, count }));

  return {
    trendingPosts,
    resourcePosts,
    codeAndGithubPosts,
    recentPosts: recentPosts.slice(0, 6),
    topics,
  };
};

export const updatePost = async (postId, userId, postData) => {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    const error = new Error("Invalid post ID.");
    error.statusCode = 400;
    throw error;
  }

  const updateData = { ...postData };

  const currentPost = await Post.findOne({
    _id: postId,
    author: userId,
    status: { $in: ["active", "draft"] },
  });
  if (!currentPost) {
    const error = new Error("Post not found or you cannot edit this post.");
    error.statusCode = 404;
    throw error;
  }

  const nextStatus = updateData.status ?? currentPost.status;
  if (nextStatus === "active") {
    assertPostHasContent({
      title: updateData.title ?? currentPost.title,
      content: updateData.content ?? currentPost.content,
      attachments: updateData.attachments ?? currentPost.attachments,
    });
  }

  const nextVisibility = updateData.visibility || currentPost.visibility;
  const nextCircle = Object.hasOwn(updateData, "circle")
    ? updateData.circle
    : currentPost.circle;
  const circleChanged = Object.hasOwn(updateData, "circle");
  if (
    nextVisibility === "circle" &&
    (updateData.visibility === "circle" || circleChanged)
  ) {
    await assertCircleMembership(nextCircle, userId);
  } else if (updateData.circle) {
    await assertCircleMembership(updateData.circle, userId);
  }

  const previousFileIds = (currentPost.attachments || [])
    .map((attachment) => attachment.fileId)
    .filter(Boolean);
  if (updateData.attachments) {
    await assertAttachmentUploadOwnership(
      updateData.attachments,
      userId,
      currentPost._id,
    );
  }

  if (updateData.tags) {
    updateData.tags = [...new Set(updateData.tags)];
  }

  const post = await Post.findOneAndUpdate(
    {
      _id: postId,
      author: userId,
      status: { $in: ["active", "draft"] },
    },
    {
      $set: updateData,
    },
    {
      new: true,
      runValidators: true,
    },
  ).populate({
    path: "author",
    select: "name profile.avatar profile.bio profile.skills",
  });

  if (!post) {
    const error = new Error("Post not found or you cannot edit this post.");
    error.statusCode = 404;
    throw error;
  }

  await syncAttachmentUploads(post, userId, previousFileIds);

  return post;
};

export const deletePost = async (postId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    const error = new Error("Invalid post ID.");
    error.statusCode = 400;
    throw error;
  }

  const post = await Post.findOneAndUpdate(
    {
      _id: postId,
      author: userId,
      status: { $in: ["active", "draft"] },
    },
    {
      $set: { status: "deleted" },
    },
    {
      new: true,
    },
  );

  if (!post) {
    const error = new Error("Post not found or you cannot delete this post.");
    error.statusCode = 404;
    throw error;
  }

  return post;
};

export const togglePostLike = async (postId, userId) => {
  const post = await getAccessibleActivePost(postId, userId);

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const alreadyLiked = post.likes.some(
    (id) => id.toString() === userId.toString(),
  );

  const updatedPost = await Post.findOneAndUpdate(
    { _id: postId, status: "active" },
    alreadyLiked
      ? {
          $pull: {
            likes: userObjectId,
            demoSeededLikes: userObjectId,
          },
        }
      : { $addToSet: { likes: userObjectId } },
    { returnDocument: "after", select: "likes" },
  );

  if (!updatedPost) {
    const error = new Error("Post not found.");
    error.statusCode = 404;
    throw error;
  }

  if (!alreadyLiked) {
    await createNotification({
      recipient: post.author,
      actor: userId,
      type: "like",
      post: postId,
      dedupeKey: `like:${postId}:${userId}`,
    });
  }

  return {
    postId: updatedPost._id,
    isLiked: !alreadyLiked,
    likesCount: updatedPost.likes.length,
  };
};

export const addDemoSeedLike = async (postId, userId) => {
  await getAccessibleActivePost(postId, userId);
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const result = await Post.updateOne(
    {
      _id: postId,
      status: "active",
      likes: { $ne: userObjectId },
    },
    {
      $addToSet: {
        likes: userObjectId,
        demoSeededLikes: userObjectId,
      },
    },
  );
  return { added: result.modifiedCount === 1 };
};

export const togglePostReaction = async (postId, userId, reactionType) => {
  const allowed = ["insightful", "helpful", "inspiring"];
  if (!allowed.includes(reactionType)) {
    const error = new Error("Invalid reaction type.");
    error.statusCode = 400;
    throw error;
  }

  const post = await getAccessibleActivePost(postId, userId);

  const field = `reactions.${reactionType}`;
  const currentList = post.reactions?.[reactionType] || [];
  const alreadyReacted = currentList.some((id) => id.toString() === userId.toString());
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const updated = await Post.findOneAndUpdate(
    { _id: postId, status: "active" },
    alreadyReacted
      ? { $pull: { [field]: userObjectId } }
      : { $addToSet: { [field]: userObjectId } },
    { new: true, select: "reactions" },
  ).lean();

  return {
    postId,
    reactionType,
    active: !alreadyReacted,
    reactions: {
      insightful: updated.reactions?.insightful?.length || 0,
      helpful: updated.reactions?.helpful?.length || 0,
      inspiring: updated.reactions?.inspiring?.length || 0,
    },
  };
};

export const toggleSavePost = async (postId, userId) => {
  const post = await getAccessibleActivePost(postId, userId);

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const alreadySaved = post.saved.some(
    (id) => id.toString() === userId.toString(),
  );

  const updatedPost = await Post.findOneAndUpdate(
    { _id: postId, status: "active" },
    alreadySaved
      ? {
          $pull: {
            saved: userObjectId,
            demoSeededSaves: userObjectId,
          },
        }
      : { $addToSet: { saved: userObjectId } },
    { returnDocument: "after", select: "saved" },
  );

  if (!updatedPost) {
    const error = new Error("Post not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    postId: updatedPost._id,
    isSaved: !alreadySaved,
    savedCount: updatedPost.saved.length,
  };
};

export const addDemoSeedSave = async (postId, userId) => {
  await getAccessibleActivePost(postId, userId);
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const result = await Post.updateOne(
    {
      _id: postId,
      status: "active",
      saved: { $ne: userObjectId },
    },
    {
      $addToSet: {
        saved: userObjectId,
        demoSeededSaves: userObjectId,
      },
    },
  );
  return { added: result.modifiedCount === 1 };
};

export const getSavedPosts = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const filter = {
    status: "active",
    saved: userId,
    ...(await getPostAccessFilter(userId)),
  };

  const [posts, totalPosts] = await Promise.all([
    Post.find(filter)
      .populate({
        path: "author",
        select: "name profile.avatar profile.bio profile.skills",
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Post.countDocuments(filter),
  ]);

  return {
    posts,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalPosts / limit),
      totalPosts,
      hasNextPage: page * limit < totalPosts,
      hasPreviousPage: page > 1,
    },
  };
};
