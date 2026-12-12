import "../tests/setup.js";
import { describe, it, expect } from "vitest";
import mongoose from "mongoose";
import { hashPassword } from "../src/utils/password.js";
import { generateOTP, hashOTP } from "../src/utils/otp.js";
import User from "../src/models/User.js";
import VerificationToken from "../src/models/VerificationToken.js";
import Post from "../src/models/Post.js";
import Comment from "../src/models/Comment.js";
import { togglePostLike } from "../src/services/post.service.js";
import { updatePost, deletePost } from "../src/services/post.service.js";
import { updateComment, deleteComment } from "../src/services/comment.service.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const createVerifiedUser = async (email = "test@example.com") => {
  const password = await hashPassword("Password123!");
  const user = await User.create({
    name: "Test User",
    email,
    password,
    isEmailVerified: true,
    accountStatus: "active",
  });
  return user;
};

const createPost = async (userId) =>
  Post.create({
    author: userId,
    content: "Hello world",
    tags: ["test"],
    visibility: "public",
    status: "active",
  });

const createComment = async (postId, userId) =>
  Comment.create({
    post: postId,
    author: userId,
    content: "A comment",
    status: "active",
  });

// ─── Like / Unlike ────────────────────────────────────────────────────────────

describe("togglePostLike", () => {
  it("adds a like for the first time", async () => {
    const user = await createVerifiedUser("like1@example.com");
    const post = await createPost(user._id);

    const result = await togglePostLike(post._id.toString(), user._id.toString());

    expect(result.isLiked).toBe(true);
    expect(result.likesCount).toBe(1);

    const updated = await Post.findById(post._id);
    expect(updated.likes).toHaveLength(1);
    expect(updated.likes[0].toString()).toBe(user._id.toString());
  });

  it("removes a like on the second call (toggle)", async () => {
    const user = await createVerifiedUser("like2@example.com");
    const post = await createPost(user._id);

    await togglePostLike(post._id.toString(), user._id.toString());
    const result = await togglePostLike(post._id.toString(), user._id.toString());

    expect(result.isLiked).toBe(false);
    expect(result.likesCount).toBe(0);

    const updated = await Post.findById(post._id);
    expect(updated.likes).toHaveLength(0);
  });

  it("does not create duplicate likes on repeated calls", async () => {
    const user = await createVerifiedUser("like3@example.com");
    const post = await createPost(user._id);

    // Like once.
    await togglePostLike(post._id.toString(), user._id.toString());

    // Manually inject a duplicate to simulate an older race condition, then
    // ensure the atomic fix cleans it up on the next unlike.
    await Post.updateOne({ _id: post._id }, {
      $push: { likes: new mongoose.Types.ObjectId(user._id) },
    });

    const before = await Post.findById(post._id);
    expect(before.likes).toHaveLength(2); // Two entries now.

    // Unlike – $pull removes ALL matching entries.
    const result = await togglePostLike(post._id.toString(), user._id.toString());
    expect(result.isLiked).toBe(false);

    const after = await Post.findById(post._id);
    expect(after.likes).toHaveLength(0);
  });

  it("preserves another user's like when user B toggles", async () => {
    const userA = await createVerifiedUser("likeA@example.com");
    const userB = await createVerifiedUser("likeB@example.com");
    const post = await createPost(userA._id);

    // User A likes.
    await togglePostLike(post._id.toString(), userA._id.toString());
    // User B likes.
    await togglePostLike(post._id.toString(), userB._id.toString());
    // User B unlikes.
    await togglePostLike(post._id.toString(), userB._id.toString());

    const updated = await Post.findById(post._id);
    expect(updated.likes).toHaveLength(1);
    expect(updated.likes[0].toString()).toBe(userA._id.toString());
  });

  it("throws 404 for a non-existent post", async () => {
    const user = await createVerifiedUser("like5@example.com");
    const fakeId = new mongoose.Types.ObjectId().toString();

    await expect(
      togglePostLike(fakeId, user._id.toString()),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

// ─── Post ownership ───────────────────────────────────────────────────────────

describe("updatePost ownership", () => {
  it("allows the author to update their post", async () => {
    const user = await createVerifiedUser("edit1@example.com");
    const post = await createPost(user._id);

    const updated = await updatePost(post._id.toString(), user._id.toString(), {
      content: "Updated content",
    });

    expect(updated.content).toBe("Updated content");
  });

  it("throws 404 when a non-author tries to update", async () => {
    const author = await createVerifiedUser("edit2@example.com");
    const other = await createVerifiedUser("edit3@example.com");
    const post = await createPost(author._id);

    await expect(
      updatePost(post._id.toString(), other._id.toString(), { content: "Hacked" }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe("deletePost ownership", () => {
  it("allows the author to delete their post", async () => {
    const user = await createVerifiedUser("del1@example.com");
    const post = await createPost(user._id);

    await deletePost(post._id.toString(), user._id.toString());

    const found = await Post.findById(post._id);
    expect(found.status).toBe("deleted");
  });

  it("throws 404 when a non-author tries to delete", async () => {
    const author = await createVerifiedUser("del2@example.com");
    const other = await createVerifiedUser("del3@example.com");
    const post = await createPost(author._id);

    await expect(
      deletePost(post._id.toString(), other._id.toString()),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

// ─── Comment ownership ────────────────────────────────────────────────────────

describe("updateComment ownership", () => {
  it("allows the comment author to update their comment", async () => {
    const user = await createVerifiedUser("cedit1@example.com");
    const post = await createPost(user._id);
    const comment = await createComment(post._id, user._id);

    const updated = await updateComment(
      comment._id.toString(),
      user._id.toString(),
      "Updated comment",
    );

    expect(updated.content).toBe("Updated comment");
  });

  it("throws 404 when a non-author tries to update a comment", async () => {
    const author = await createVerifiedUser("cedit2@example.com");
    const other = await createVerifiedUser("cedit3@example.com");
    const post = await createPost(author._id);
    const comment = await createComment(post._id, author._id);

    await expect(
      updateComment(comment._id.toString(), other._id.toString(), "Hacked"),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe("deleteComment ownership", () => {
  it("allows the comment author to delete their comment", async () => {
    const user = await createVerifiedUser("cdel1@example.com");
    const post = await createPost(user._id);
    const comment = await createComment(post._id, user._id);

    await deleteComment(comment._id.toString(), user._id.toString());

    const found = await Comment.findById(comment._id);
    expect(found.status).toBe("deleted");
  });

  it("throws 404 when a non-author tries to delete a comment", async () => {
    const author = await createVerifiedUser("cdel2@example.com");
    const other = await createVerifiedUser("cdel3@example.com");
    const post = await createPost(author._id);
    const comment = await createComment(post._id, author._id);

    await expect(
      deleteComment(comment._id.toString(), other._id.toString()),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

// ─── OTP hashing ──────────────────────────────────────────────────────────────

describe("OTP utilities", () => {
  it("generates a 6-digit OTP string", () => {
    const otp = generateOTP();
    expect(otp).toMatch(/^\d{6}$/);
  });

  it("hashOTP produces a consistent hash for the same value", () => {
    const otp = "123456";
    expect(hashOTP(otp)).toBe(hashOTP(otp));
  });

  it("hashOTP produces different hashes for different OTPs", () => {
    expect(hashOTP("111111")).not.toBe(hashOTP("222222"));
  });
});
