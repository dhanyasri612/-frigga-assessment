import "../tests/setup.js";
import { afterEach, describe, expect, it } from "vitest";
import crypto from "node:crypto";
import mongoose from "mongoose";
import fs from "node:fs/promises";
import path from "node:path";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { hashPassword } from "../src/utils/password.js";
import { createPost, updatePost } from "../src/services/post.service.js";
import { UPLOAD_DIR } from "../src/middleware/upload.js";
import Circle from "../src/models/Circle.js";
import Comment from "../src/models/Comment.js";
import Follow from "../src/models/Follow.js";
import Post from "../src/models/Post.js";
import Upload from "../src/models/Upload.js";
import User from "../src/models/User.js";

const temporaryFiles = new Set();

afterEach(async () => {
  await Promise.all(
    [...temporaryFiles].map((filePath) => fs.rm(filePath, { force: true })),
  );
  temporaryFiles.clear();
});

const createUser = async (label) =>
  User.create({
    name: `Phase One ${label}`,
    email: `${label}-${crypto.randomUUID()}@example.test`,
    password: await hashPassword("PhaseOnePassword123!"),
    isEmailVerified: true,
    accountStatus: "active",
  });

const authHeader = (user) => ({
  Authorization: `Bearer ${jwt.sign(
    { sub: user._id.toString(), role: "user" },
    env.JWT_ACCESS_SECRET,
    { expiresIn: "15m", algorithm: "HS256" },
  )}`,
});

const api = (method, url, user) =>
  request(app)[method](url).set(authHeader(user));

const createCircle = async (owner, visibility = "public") =>
  Circle.create({
    creator: owner._id,
    name: `Phase One ${crypto.randomUUID()}`,
    slug: `phase-one-${crypto.randomUUID()}`,
    visibility,
    members: [{ user: owner._id, role: "owner" }],
  });

const createStoredUpload = async (
  owner,
  { visibility = "public", postId = null, content = "Protected resource" } = {},
) => {
  const storedName = `${crypto.randomUUID()}.txt`;
  const filePath = path.join(UPLOAD_DIR, storedName);
  temporaryFiles.add(filePath);
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(filePath, content);
  return Upload.create({
    owner: owner._id,
    originalName: "protected-resource.txt",
    storedName,
    ext: ".txt",
    mimeType: "text/plain",
    kind: "document",
    size: Buffer.byteLength(content),
    visibility,
    ...(postId ? { postId } : {}),
  });
};

describe("Circle authorization", () => {
  it("denies direct joins to private Circles and persists permitted public joins", async () => {
    const owner = await createUser("circle-owner");
    const member = await createUser("circle-member");
    const privateCircle = await createCircle(owner, "private");

    const denied = await api(
      "post",
      `/api/circles/${privateCircle._id}/join`,
      member,
    );
    expect(denied.status).toBe(403);
    const unchangedPrivateCircle = await Circle.findById(privateCircle._id);
    expect(
      unchangedPrivateCircle.members.some(
        (entry) => entry.user.toString() === member._id.toString(),
      ),
    ).toBe(false);

    const publicCircle = await createCircle(owner);
    const joined = await api(
      "post",
      `/api/circles/${publicCircle._id}/join`,
      member,
    );
    expect(joined.status).toBe(200);
    const persistedPublicCircle = await Circle.findById(publicCircle._id);
    expect(
      persistedPublicCircle.members.some(
        (entry) => entry.user.toString() === member._id.toString(),
      ),
    ).toBe(true);
  });

  it("limits Circle-only posts to members and requires membership to publish them", async () => {
    const owner = await createUser("circle-post-owner");
    const member = await createUser("circle-post-member");
    const outsider = await createUser("circle-post-outsider");
    const circle = await createCircle(owner);
    const post = await createPost(owner._id, {
      title: "Members only",
      content: "Circle content",
      visibility: "circle",
      circle: circle._id,
    });

    await expect(
      createPost(outsider._id, {
        title: "Unauthorized Circle post",
        content: "Should not persist",
        visibility: "circle",
        circle: circle._id,
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    const outsiderRead = await api(
      "get",
      `/api/circles/${circle._id}`,
      outsider,
    );
    expect(outsiderRead.status).toBe(200);
    expect(
      outsiderRead.body.data.circle.posts.some(
        (entry) => entry._id === post._id.toString(),
      ),
    ).toBe(false);

    await Circle.updateOne(
      { _id: circle._id },
      { $push: { members: { user: member._id, role: "member" } } },
    );
    const memberRead = await api("get", `/api/circles/${circle._id}`, member);
    expect(memberRead.status).toBe(200);
    expect(
      memberRead.body.data.circle.posts.some(
        (entry) => entry._id === post._id.toString(),
      ),
    ).toBe(true);
  });

  it("restricts uploaded Circle attachments to members and persists Circle visibility", async () => {
    const owner = await createUser("upload-owner");
    const member = await createUser("upload-member");
    const outsider = await createUser("upload-outsider");
    const circle = await createCircle(owner);
    const upload = await createStoredUpload(owner, {
      content: "Circle-only resource",
    });
    const post = await createPost(owner._id, {
      title: "Circle resource",
      content: "See attached resource",
      visibility: "circle",
      circle: circle._id,
      attachments: [
        {
          id: upload._id.toString(),
          kind: "document",
          title: "Circle resource",
          fileId: upload._id,
        },
      ],
    });

    const persistedUpload = await Upload.findById(upload._id);
    expect(persistedUpload.postId.toString()).toBe(post._id.toString());
    expect(persistedUpload.visibility).toBe("circle");

    const denied = await api(
      "get",
      `/api/uploads/${upload._id}`,
      outsider,
    );
    expect(denied.status).toBe(403);
    expect(denied.text).not.toContain("Circle-only resource");

    const ownerRead = await api("get", `/api/uploads/${upload._id}`, owner);
    expect(ownerRead.status).toBe(200);
    expect(ownerRead.text).toBe("Circle-only resource");
    await Circle.updateOne(
      { _id: circle._id },
      { $push: { members: { user: member._id, role: "member" } } },
    );
    const allowed = await api("get", `/api/uploads/${upload._id}`, member);
    expect(allowed.status).toBe(200);
    expect(allowed.text).toBe("Circle-only resource");

    await Circle.updateOne(
      { _id: circle._id },
      { $pull: { members: { user: member._id } } },
    );
    const revoked = await api("get", `/api/uploads/${upload._id}`, member);
    expect(revoked.status).toBe(403);
    expect(revoked.text).not.toContain("Circle-only resource");
  });
});

describe("Upload visibility authorization", () => {
  it("keeps new files private until attached to a public post", async () => {
    const owner = await createUser("public-upload-owner");
    const reader = await createUser("public-upload-reader");
    const uploadResponse = await api(
      "post",
      "/api/uploads?visibility=public",
      owner,
    ).attach("files", Buffer.from("Public resource content"), {
      filename: "public-resource.txt",
      contentType: "text/plain",
    });

    expect(uploadResponse.status).toBe(201);
    const uploadId = uploadResponse.body.data.files[0]._id;
    const unassignedUpload = await Upload.findById(uploadId);
    temporaryFiles.add(path.join(UPLOAD_DIR, unassignedUpload.storedName));
    expect(unassignedUpload.visibility).toBe("private");

    const unassignedDenied = await api(
      "get",
      `/api/uploads/${uploadId}`,
      reader,
    );
    expect(unassignedDenied.status).toBe(404);
    expect(unassignedDenied.text).not.toContain("Public resource content");

    const ownerRead = await api("get", `/api/uploads/${uploadId}`, owner);
    expect(ownerRead.status).toBe(200);
    expect(ownerRead.text).toBe("Public resource content");

    await createPost(owner._id, {
      title: "Public resource post",
      content: "This attached resource is public.",
      visibility: "public",
      attachments: [
        {
          id: uploadId,
          kind: "document",
          title: "Public resource",
          fileId: uploadId,
        },
      ],
    });

    const publicRead = await api("get", `/api/uploads/${uploadId}`, reader);
    expect(publicRead.status).toBe(200);
    expect(publicRead.text).toBe("Public resource content");
  });

  it("applies follower and draft post access to files at request time", async () => {
    const author = await createUser("restricted-upload-author");
    const follower = await createUser("restricted-upload-follower");
    const unrelated = await createUser("restricted-upload-unrelated");
    await Follow.create({ follower: follower._id, following: author._id });

    const followerUpload = await createStoredUpload(author);
    const followerPost = await createPost(author._id, {
      title: "Followers resource",
      content: "Shared with followers.",
      visibility: "followers",
      attachments: [
        {
          id: followerUpload._id.toString(),
          kind: "document",
          fileId: followerUpload._id,
        },
      ],
    });

    const followerRead = await api(
      "get",
      `/api/uploads/${followerUpload._id}`,
      follower,
    );
    const unrelatedRead = await api(
      "get",
      `/api/uploads/${followerUpload._id}`,
      unrelated,
    );
    expect(followerRead.status).toBe(200);
    expect(unrelatedRead.status).toBe(403);
    expect(unrelatedRead.text).not.toContain("Protected resource");

    const draftUpload = await createStoredUpload(author);
    const draftPost = await createPost(author._id, {
      title: "Private draft resource",
      content: "Draft only.",
      status: "draft",
      attachments: [
        {
          id: draftUpload._id.toString(),
          kind: "document",
          fileId: draftUpload._id,
        },
      ],
    });
    const draftOwnerRead = await api(
      "get",
      `/api/uploads/${draftUpload._id}`,
      author,
    );
    const draftOtherRead = await api(
      "get",
      `/api/uploads/${draftUpload._id}`,
      follower,
    );
    expect(draftOwnerRead.status).toBe(200);
    expect(draftOtherRead.status).toBe(403);
    expect(draftOtherRead.text).not.toContain("Protected resource");
    expect(followerPost.status).toBe("active");
    expect(draftPost.status).toBe("draft");
  });

  it("fails closed for missing, deleted, or detached post attachments", async () => {
    const owner = await createUser("missing-post-owner");
    const reader = await createUser("missing-post-reader");

    const missingPostUpload = await createStoredUpload(owner, {
      visibility: "public",
      postId: new mongoose.Types.ObjectId(),
      content: "Missing post content",
    });
    const missingPostRead = await api(
      "get",
      `/api/uploads/${missingPostUpload._id}`,
      reader,
    );
    expect(missingPostRead.status).toBe(404);
    expect(missingPostRead.text).not.toContain("Missing post content");

    const orphanCircleUpload = await createStoredUpload(owner, {
      content: "Missing Circle content",
    });
    const orphanCircleId = new mongoose.Types.ObjectId();
    const orphanCirclePost = await Post.create({
      author: owner._id,
      title: "Post with missing Circle",
      visibility: "circle",
      circle: orphanCircleId,
      status: "active",
      attachments: [
        {
          id: orphanCircleUpload._id.toString(),
          kind: "document",
          fileId: orphanCircleUpload._id,
        },
      ],
    });
    await Upload.updateOne(
      { _id: orphanCircleUpload._id },
      { $set: { postId: orphanCirclePost._id, visibility: "circle" } },
    );
    const missingCircleRead = await api(
      "get",
      `/api/uploads/${orphanCircleUpload._id}`,
      reader,
    );
    expect(missingCircleRead.status).toBe(403);
    expect(missingCircleRead.text).not.toContain("Missing Circle content");

    const publicDuplicate = await Post.create({
      author: owner._id,
      title: "Second context for the same file",
      visibility: "public",
      status: "active",
      attachments: [
        {
          id: orphanCircleUpload._id.toString(),
          kind: "document",
          fileId: orphanCircleUpload._id,
        },
      ],
    });
    await Upload.updateOne(
      { _id: orphanCircleUpload._id },
      { $set: { postId: publicDuplicate._id, visibility: "public" } },
    );
    const reusedRead = await api(
      "get",
      `/api/uploads/${orphanCircleUpload._id}`,
      reader,
    );
    expect(reusedRead.status).toBe(403);
    expect(reusedRead.text).not.toContain("Missing Circle content");

    const deletedUpload = await createStoredUpload(owner, {
      content: "Deleted post content",
    });
    const deletedPost = await createPost(owner._id, {
      title: "Deleted resource post",
      content: "Will be deleted.",
      visibility: "public",
      attachments: [
        {
          id: deletedUpload._id.toString(),
          kind: "document",
          fileId: deletedUpload._id,
        },
      ],
    });
    await Post.updateOne({ _id: deletedPost._id }, { $set: { status: "deleted" } });
    const deletedPostRead = await api(
      "get",
      `/api/uploads/${deletedUpload._id}`,
      reader,
    );
    expect(deletedPostRead.status).toBe(404);
    expect(deletedPostRead.text).not.toContain("Deleted post content");

    const detachedUpload = await createStoredUpload(owner, {
      content: "Detached post content",
    });
    const attachedPost = await createPost(owner._id, {
      title: "Resource to detach",
      content: "Will be edited.",
      visibility: "public",
      attachments: [
        {
          id: detachedUpload._id.toString(),
          kind: "document",
          fileId: detachedUpload._id,
        },
      ],
    });
    await expect(
      createPost(owner._id, {
        title: "Second post cannot reuse a resource",
        content: "This would create ambiguous ownership.",
        visibility: "public",
        attachments: [
          {
            id: detachedUpload._id.toString(),
            kind: "document",
            fileId: detachedUpload._id,
          },
        ],
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    await updatePost(attachedPost._id, owner._id, { attachments: [] });
    const detachedRecord = await Upload.findById(detachedUpload._id);
    expect(detachedRecord.postId).toBeNull();
    expect(detachedRecord.visibility).toBe("private");
    const detachedRead = await api(
      "get",
      `/api/uploads/${detachedUpload._id}`,
      reader,
    );
    expect(detachedRead.status).toBe(404);
    expect(detachedRead.text).not.toContain("Detached post content");
  });
});

describe("Post visibility authorization", () => {
  it("filters feed access before pagination for public, follower, Circle, and draft posts", async () => {
    const author = await createUser("feed-author");
    const follower = await createUser("feed-follower");
    const circleMember = await createUser("feed-circle-member");
    const unrelated = await createUser("feed-unrelated");
    await Follow.create({ follower: follower._id, following: author._id });
    await Follow.create({ follower: author._id, following: unrelated._id });

    const circle = await createCircle(author);
    await Circle.updateOne(
      { _id: circle._id },
      { $push: { members: { user: circleMember._id, role: "member" } } },
    );

    const publicPost = await Post.create({
      author: author._id,
      title: "Public feed entry",
      visibility: "public",
      status: "active",
    });
    const followersPost = await Post.create({
      author: author._id,
      title: "Follower feed entry",
      visibility: "followers",
      status: "active",
    });
    const circlePost = await Post.create({
      author: author._id,
      title: "Circle feed entry",
      visibility: "circle",
      circle: circle._id,
      status: "active",
    });
    const draftPost = await Post.create({
      author: author._id,
      title: "Draft feed entry",
      visibility: "public",
      status: "draft",
    });
    const otherCirclePosts = await Post.create(
      Array.from({ length: 3 }, (_, index) => ({
        author: author._id,
        title: `Additional Circle entry ${index}`,
        visibility: "circle",
        circle: circle._id,
        status: "active",
      })),
    );

    const followerPageOne = await api(
      "get",
      "/api/posts?page=1&limit=1",
      follower,
    );
    const followerPageTwo = await api(
      "get",
      "/api/posts?page=2&limit=1",
      follower,
    );
    expect(followerPageOne.status).toBe(200);
    expect(followerPageTwo.status).toBe(200);
    expect(followerPageOne.body.data.pagination.totalPosts).toBe(2);
    expect(followerPageTwo.body.data.pagination.totalPosts).toBe(2);
    expect(
      [
        ...followerPageOne.body.data.posts,
        ...followerPageTwo.body.data.posts,
      ]
        .map((post) => post._id)
        .sort(),
    ).toEqual([publicPost._id, followersPost._id].map(String).sort());

    const circleMemberFeed = await api("get", "/api/posts", circleMember);
    const circleMemberIds = circleMemberFeed.body.data.posts.map(
      (post) => post._id,
    );
    expect(circleMemberIds).toContain(circlePost._id.toString());
    expect(circleMemberIds).not.toContain(followersPost._id.toString());
    expect(circleMemberIds).not.toContain(draftPost._id.toString());

    const unrelatedFeed = await api("get", "/api/posts", unrelated);
    expect(
      unrelatedFeed.body.data.posts.map((post) => post._id),
    ).toEqual([publicPost._id.toString()]);

    const authorFeed = await api("get", "/api/posts", author);
    const authorIds = authorFeed.body.data.posts.map((post) => post._id);
    expect(authorIds).toContain(publicPost._id.toString());
    expect(authorIds).toContain(followersPost._id.toString());
    expect(authorIds).toContain(circlePost._id.toString());
    expect(authorIds).not.toContain(draftPost._id.toString());
    expect(otherCirclePosts).toHaveLength(3);

    const authorDrafts = await api("get", "/api/posts/drafts", author);
    const unrelatedDrafts = await api("get", "/api/posts/drafts", unrelated);
    expect(
      authorDrafts.body.data.posts.map((post) => post._id),
    ).toContain(draftPost._id.toString());
    expect(unrelatedDrafts.body.data.posts).toHaveLength(0);

    await Circle.updateOne(
      { _id: circle._id },
      { $pull: { members: { user: circleMember._id } } },
    );
    const feedAfterRemoval = await api("get", "/api/posts", circleMember);
    expect(
      feedAfterRemoval.body.data.posts.map((post) => post._id),
    ).not.toContain(circlePost._id.toString());
  });

  it("rejects attachments uploaded by another account without creating a post", async () => {
    const uploader = await createUser("attachment-uploader");
    const poster = await createUser("attachment-poster");
    const upload = await Upload.create({
      owner: uploader._id,
      originalName: "owned-by-another-user.txt",
      storedName: `${crypto.randomUUID()}.txt`,
      ext: ".txt",
      mimeType: "text/plain",
      kind: "document",
      size: 12,
    });

    await expect(
      createPost(poster._id, {
        title: "Unauthorized attachment reference",
        content: "This must not persist",
        attachments: [
          {
            id: upload._id.toString(),
            kind: "document",
            fileId: upload._id,
            title: "Owned by another user",
          },
        ],
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(await Post.countDocuments({ author: poster._id })).toBe(0);
    const unchangedUpload = await Upload.findById(upload._id);
    expect(unchangedUpload.postId).toBeNull();
    expect(unchangedUpload.owner.toString()).toBe(uploader._id.toString());
  });

  it("allows followers, rejects outsiders, and rechecks saved posts after access changes", async () => {
    const author = await createUser("visibility-author");
    const follower = await createUser("visibility-follower");
    const outsider = await createUser("visibility-outsider");
    await Follow.create({ follower: follower._id, following: author._id });
    const post = await Post.create({
      author: author._id,
      title: "Followers post",
      content: "Followers only",
      visibility: "followers",
      status: "active",
    });

    const followerFeed = await api("get", "/api/posts", follower);
    expect(followerFeed.status).toBe(200);
    expect(
      followerFeed.body.data.posts.some(
        (entry) => entry._id === post._id.toString(),
      ),
    ).toBe(true);

    const outsiderFeed = await api("get", "/api/posts", outsider);
    expect(
      outsiderFeed.body.data.posts.some(
        (entry) => entry._id === post._id.toString(),
      ),
    ).toBe(false);
    const followerProfilePosts = await api(
      "get",
      `/api/posts/user/${author._id}`,
      follower,
    );
    const outsiderProfilePosts = await api(
      "get",
      `/api/posts/user/${author._id}`,
      outsider,
    );
    expect(
      followerProfilePosts.body.data.posts.some(
        (entry) => entry._id === post._id.toString(),
      ),
    ).toBe(true);
    expect(
      outsiderProfilePosts.body.data.posts.some(
        (entry) => entry._id === post._id.toString(),
      ),
    ).toBe(false);

    const allowedLike = await api(
      "patch",
      `/api/posts/${post._id}/like`,
      follower,
    );
    const deniedLike = await api(
      "patch",
      `/api/posts/${post._id}/like`,
      outsider,
    );
    const allowedSave = await api(
      "patch",
      `/api/posts/${post._id}/save`,
      follower,
    );
    const deniedSave = await api(
      "patch",
      `/api/posts/${post._id}/save`,
      outsider,
    );
    const allowedReaction = await api(
      "patch",
      `/api/posts/${post._id}/react`,
      follower,
    ).send({ reactionType: "helpful" });
    const deniedReaction = await api(
      "patch",
      `/api/posts/${post._id}/react`,
      outsider,
    ).send({ reactionType: "helpful" });

    expect(allowedLike.status).toBe(200);
    expect(deniedLike.status).toBe(404);
    expect(allowedSave.status).toBe(200);
    expect(deniedSave.status).toBe(404);
    expect(allowedReaction.status).toBe(200);
    expect(deniedReaction.status).toBe(404);

    const persisted = await Post.findById(post._id);
    expect(persisted.likes.map(String)).toContain(follower._id.toString());
    expect(persisted.saved.map(String)).toContain(follower._id.toString());
    expect(persisted.reactions.helpful.map(String)).toContain(
      follower._id.toString(),
    );

    await Follow.deleteOne({ follower: follower._id, following: author._id });
    const savedAfterRevocation = await api(
      "get",
      "/api/posts/saved",
      follower,
    );
    expect(
      savedAfterRevocation.body.data.posts.some(
        (entry) => entry._id === post._id.toString(),
      ),
    ).toBe(false);
    const mutationAfterRevocation = await api(
      "patch",
      `/api/posts/${post._id}/save`,
      follower,
    );
    expect(mutationAfterRevocation.status).toBe(404);
  });
});

describe("Comment visibility and thread integrity", () => {
  it("authorizes follower comments, rejects outsiders, and binds replies to their parent post", async () => {
    const author = await createUser("comment-author");
    const follower = await createUser("comment-follower");
    const outsider = await createUser("comment-outsider");
    await Follow.create({ follower: follower._id, following: author._id });
    const followerPost = await Post.create({
      author: author._id,
      content: "Follower post",
      visibility: "followers",
      status: "active",
    });
    const otherPost = await Post.create({
      author: author._id,
      content: "Separate public post",
      visibility: "public",
      status: "active",
    });

    const commentResponse = await api(
      "post",
      `/api/comments/${followerPost._id}`,
      follower,
    ).send({ content: "Authorized comment" });
    expect(commentResponse.status).toBe(201);
    const comment = commentResponse.body.data.comment;
    expect(
      (await Comment.findById(comment._id)).content,
    ).toBe("Authorized comment");

    const listed = await api(
      "get",
      `/api/comments/${followerPost._id}`,
      follower,
    );
    expect(listed.status).toBe(200);
    expect(listed.body.data.comments).toHaveLength(1);
    const authorizedEdit = await api(
      "patch",
      `/api/comments/${comment._id}`,
      follower,
    ).send({ content: "Updated while authorized" });
    const authorizedLike = await api(
      "patch",
      `/api/comments/${comment._id}/like`,
      follower,
    );
    expect(authorizedEdit.status).toBe(200);
    expect(authorizedLike.status).toBe(200);
    expect((await Comment.findById(comment._id)).content).toBe(
      "Updated while authorized",
    );
    expect(
      (await Comment.findById(comment._id)).likes.map(String),
    ).toContain(follower._id.toString());

    const outsiderList = await api(
      "get",
      `/api/comments/${followerPost._id}`,
      outsider,
    );
    const outsiderCreate = await api(
      "post",
      `/api/comments/${followerPost._id}`,
      outsider,
    ).send({ content: "Unauthorized comment" });
    expect(outsiderList.status).toBe(404);
    expect(outsiderCreate.status).toBe(404);

    const samePostReply = await api(
      "post",
      `/api/comments/${followerPost._id}/reply/${comment._id}`,
      follower,
    ).send({ content: "Reply to root on same post" });
    expect(samePostReply.status).toBe(201);
    const wrongPostReply = await api(
      "post",
      `/api/comments/${otherPost._id}/reply/${comment._id}`,
      follower,
    ).send({ content: "Must not attach across posts" });
    expect(wrongPostReply.status).toBe(404);

    const repliesRead = await api(
      "get",
      `/api/comments/${comment._id}/replies`,
      outsider,
    );
    expect(repliesRead.status).toBe(404);

    await Follow.deleteOne({ follower: follower._id, following: author._id });
    const deniedLike = await api(
      "patch",
      `/api/comments/${comment._id}/like`,
      follower,
    );
    const deniedEdit = await api(
      "patch",
      `/api/comments/${comment._id}`,
      follower,
    ).send({ content: "Access has been revoked" });
    const deniedDelete = await api(
      "delete",
      `/api/comments/${comment._id}`,
      follower,
    );
    expect(deniedLike.status).toBe(404);
    expect(deniedEdit.status).toBe(404);
    expect(deniedDelete.status).toBe(404);
    expect((await Comment.findById(comment._id)).content).toBe(
      "Updated while authorized",
    );
  });
});
