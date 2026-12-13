import "../tests/setup.js";
import { describe, expect, it } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import User from "../src/models/User.js";
import Post from "../src/models/Post.js";
import { createPost, updatePost } from "../src/services/post.service.js";
import { hashPassword } from "../src/utils/password.js";

const EMPTY_POST_MESSAGE =
  "Please add a title, content, or at least one resource attachment.";

const createUser = async () =>
  User.create({
    name: "Post Update Test User",
    email: `${randomUUID()}@example.test`,
    password: await hashPassword(randomBytes(32).toString("base64url")),
    isEmailVerified: true,
    accountStatus: "active",
  });

const linkAttachment = (id) => ({
  id,
  kind: "link",
  url: `https://example.test/${id}`,
});

const expectEmptyUpdateRejected = (post, user, patch) =>
  expect(updatePost(post._id, user._id, patch)).rejects.toMatchObject({
    statusCode: 400,
    message: EMPTY_POST_MESSAGE,
  });

describe("active post update integrity", () => {
  it("rejects clearing the only title and leaves the post unchanged", async () => {
    const user = await createUser();
    const post = await createPost(user._id, { title: "Title only" });

    await expectEmptyUpdateRejected(post, user, { title: "" });

    const persisted = await Post.findById(post._id);
    expect(persisted.title).toBe("Title only");
  });

  it("rejects clearing the only content and leaves the post unchanged", async () => {
    const user = await createUser();
    const post = await createPost(user._id, { content: "Content only" });

    await expectEmptyUpdateRejected(post, user, { content: "" });

    const persisted = await Post.findById(post._id);
    expect(persisted.content).toBe("Content only");
  });

  it("rejects removing the last attachment from an attachment-only post", async () => {
    const user = await createUser();
    const post = await createPost(user._id, {
      attachments: [linkAttachment("only-resource")],
    });

    await expectEmptyUpdateRejected(post, user, { attachments: [] });

    const persisted = await Post.findById(post._id);
    expect(persisted.attachments).toHaveLength(1);
  });

  it("allows a valid partial update and retains omitted fields", async () => {
    const user = await createUser();
    const post = await createPost(user._id, {
      title: "Existing title",
      content: "Existing content",
      attachments: [linkAttachment("existing-resource")],
    });

    const updated = await updatePost(post._id, user._id, {
      description: "Updated description",
    });

    expect(updated.description).toBe("Updated description");
    expect(updated.title).toBe("Existing title");
    expect(updated.content).toBe("Existing content");
    expect(updated.attachments).toHaveLength(1);
  });

  it("retains existing content when only the title is changed", async () => {
    const user = await createUser();
    const post = await createPost(user._id, {
      title: "Original title",
      content: "Content remains available",
    });

    const updated = await updatePost(post._id, user._id, {
      title: "Updated title",
    });

    expect(updated.title).toBe("Updated title");
    expect(updated.content).toBe("Content remains available");
  });

  it("allows attachment-only posts to replace their resource attachment", async () => {
    const user = await createUser();
    const post = await createPost(user._id, {
      attachments: [linkAttachment("first-resource")],
    });

    const updated = await updatePost(post._id, user._id, {
      attachments: [linkAttachment("second-resource")],
    });

    expect(updated.title).toBe("");
    expect(updated.content).toBe("");
    expect(updated.attachments).toHaveLength(1);
    expect(updated.attachments[0].id).toBe("second-resource");
  });
});
