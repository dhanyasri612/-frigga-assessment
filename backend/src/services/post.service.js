import Post from "../models/Post.js";
import mongoose from "mongoose";


export const createPost = async (userId, postData) => {
  const post = await Post.create({
    author: userId,
    content: postData.content || "",
    tags: [...new Set(postData.tags || [])],
    visibility: postData.visibility || "public",
    postType: postData.postType || "thought",
    typeData: postData.typeData || {},
  });

  await post.populate({
    path: "author",
    select: "name profile.avatar",
  });

  return post;
};


export const getFeedPosts = async (userId, page = 1, limit = 10, postType, search) => {
  const skip = (page - 1) * limit;

  const filter = {
    status: "active",
    $or: [{ visibility: "public" }, { author: userId }],
  };

  if (postType) {
    filter.postType = postType;
  }

  if (search) {
    const regex = { $regex: search, $options: "i" };
    filter.$and = [
      { $or: [{ content: regex }, { tags: regex }] },
    ];
  }

  const [posts, totalPosts] = await Promise.all([
    Post.find(filter)
      .populate({
        path: "author",
        select: "name profile.avatar profile.bio",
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


export const updatePost = async (postId, userId, postData) => {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    const error = new Error("Invalid post ID.");
    error.statusCode = 400;
    throw error;
  }

  const updateData = { ...postData };

  if (updateData.tags) {
    updateData.tags = [...new Set(updateData.tags)];
  }

  const post = await Post.findOneAndUpdate(
    {
      _id: postId,
      author: userId,
      status: "active",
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
    select: "name profile.avatar profile.bio",
  });

  if (!post) {
    const error = new Error("Post not found or you cannot edit this post.");
    error.statusCode = 404;
    throw error;
  }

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
      status: "active",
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
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    const error = new Error("Invalid post ID.");
    error.statusCode = 400;
    throw error;
  }

  // First check whether the post exists and the user has already liked it.
  const post = await Post.findOne({
    _id: postId,
    status: "active",
  }).select("likes");

  if (!post) {
    const error = new Error("Post not found.");
    error.statusCode = 404;
    throw error;
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const alreadyLiked = post.likes.some(
    (id) => id.toString() === userId.toString(),
  );

  let updatedPost;

  if (alreadyLiked) {
    // Atomically remove the user's like — $pull ensures no duplicates remain.
    updatedPost = await Post.findOneAndUpdate(
      { _id: postId, status: "active" },
      { $pull: { likes: userObjectId } },
      { new: true, select: "likes" },
    );
  } else {
    // Atomically add the user's like — $addToSet prevents duplicate IDs.
    updatedPost = await Post.findOneAndUpdate(
      { _id: postId, status: "active" },
      { $addToSet: { likes: userObjectId } },
      { new: true, select: "likes" },
    );
  }

  if (!updatedPost) {
    const error = new Error("Post not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    postId: updatedPost._id,
    isLiked: !alreadyLiked,
    likesCount: updatedPost.likes.length,
  };
};


export const toggleSavePost = async (postId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    const error = new Error("Invalid post ID.");
    error.statusCode = 400;
    throw error;
  }

  const post = await Post.findOne({
    _id: postId,
    status: "active",
  }).select("saved");

  if (!post) {
    const error = new Error("Post not found.");
    error.statusCode = 404;
    throw error;
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const alreadySaved = post.saved.some(
    (id) => id.toString() === userId.toString(),
  );

  let updatedPost;

  if (alreadySaved) {
    updatedPost = await Post.findOneAndUpdate(
      { _id: postId, status: "active" },
      { $pull: { saved: userObjectId } },
      { new: true, select: "saved" },
    );
  } else {
    updatedPost = await Post.findOneAndUpdate(
      { _id: postId, status: "active" },
      { $addToSet: { saved: userObjectId } },
      { new: true, select: "saved" },
    );
  }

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


export const getSavedPosts = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const filter = {
    status: "active",
    saved: userId,
  };

  const [posts, totalPosts] = await Promise.all([
    Post.find(filter)
      .populate({
        path: "author",
        select: "name profile.avatar profile.bio",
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
