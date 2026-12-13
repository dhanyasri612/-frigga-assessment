import "../tests/setup.js";
import { beforeAll, describe, expect, it } from "vitest";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import Comment from "../src/models/Comment.js";
import Notification from "../src/models/Notification.js";
import Post from "../src/models/Post.js";
import User from "../src/models/User.js";
import { hashPassword } from "../src/utils/password.js";

beforeAll(async () => {
  await Notification.init();
});

const createUser = async (label) =>
  User.create({
    name: `Notification ${label}`,
    email: `${label}-${crypto.randomUUID()}@example.test`,
    password: await hashPassword("NotificationPassword123!"),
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

describe("persistent notifications workflow", () => {
  it("persists follow, like, comment and reply notifications and scopes reads to the recipient", async () => {
    const actor = await createUser("actor");
    const recipient = await createUser("recipient");
    const post = await Post.create({
      author: recipient._id,
      title: "Notification test post",
      content: "Visible test content.",
      visibility: "public",
      status: "active",
    });

    expect(
      (await api("post", `/api/users/${recipient._id}/follow`, actor)).status,
    ).toBe(200);
    expect(
      (await api("patch", `/api/posts/${post._id}/like`, actor)).status,
    ).toBe(200);
    const createdComment = await api(
      "post",
      `/api/comments/${post._id}`,
      actor,
    ).send({ content: "A useful comment." });
    expect(createdComment.status).toBe(201);
    const commentId = createdComment.body.data.comment._id;
    expect(
      (
        await api(
          "post",
          `/api/comments/${post._id}/reply/${commentId}`,
          recipient,
        ).send({ content: "Thanks for sharing." })
      ).status,
    ).toBe(201);

    expect(await Notification.countDocuments()).toBe(4);
    expect(await Comment.countDocuments({ post: post._id })).toBe(2);

    const recipientList = await api("get", "/api/notifications", recipient);
    expect(recipientList.status).toBe(200);
    expect(recipientList.body.data.notifications).toHaveLength(3);
    expect(recipientList.body.data.unreadCount).toBe(3);
    expect(
      recipientList.body.data.notifications.map((item) => item.type).sort(),
    ).toEqual(["comment", "follow", "like"]);

    const recipientNotificationId =
      recipientList.body.data.notifications[0]._id;
    const crossAccountRead = await api(
      "patch",
      `/api/notifications/${recipientNotificationId}/read`,
      actor,
    );
    expect(crossAccountRead.status).toBe(404);

    const markedRead = await api(
      "patch",
      `/api/notifications/${recipientNotificationId}/read`,
      recipient,
    );
    expect(markedRead.status).toBe(200);
    expect(
      await Notification.countDocuments({
        recipient: recipient._id,
        readAt: null,
      }),
    ).toBe(2);

    const markAll = await api(
      "patch",
      "/api/notifications/read-all",
      recipient,
    );
    expect(markAll.status).toBe(200);
    expect(
      await Notification.countDocuments({
        recipient: recipient._id,
        readAt: null,
      }),
    ).toBe(0);

    const actorList = await api("get", "/api/notifications", actor);
    expect(actorList.body.data.notifications).toHaveLength(1);
    expect(actorList.body.data.notifications[0].type).toBe("reply");
  });

  it("does not create self-notifications and requires authentication", async () => {
    const user = await createUser("self");
    const post = await Post.create({
      author: user._id,
      title: "Own post",
      content: "Own post content.",
      visibility: "public",
      status: "active",
    });

    expect((await api("patch", `/api/posts/${post._id}/like`, user)).status).toBe(
      200,
    );
    expect(
      (
        await api("post", `/api/comments/${post._id}`, user).send({
          content: "Self comment.",
        })
      ).status,
    ).toBe(201);
    expect(await Notification.countDocuments()).toBe(0);

    const unauthenticated = await request(app).get("/api/notifications");
    expect(unauthenticated.status).toBe(401);
  });
});
