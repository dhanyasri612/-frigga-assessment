import "../tests/setup.js";
import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import Circle from "../src/models/Circle.js";
import User from "../src/models/User.js";
import { createCircle } from "../src/services/circle.service.js";
import { hashPassword } from "../src/utils/password.js";

const createUser = async (label) =>
  User.create({
    name: `Circle ${label}`,
    email: `${label}-${crypto.randomUUID()}@example.test`,
    password: await hashPassword("CircleInvitationPassword123!"),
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

describe("Circle creation visibility", () => {
  it("defaults to public and keeps private Circles out of unrelated discovery", async () => {
    const owner = await createUser("visibility-owner");
    const visitor = await createUser("visibility-visitor");

    const publicResponse = await api("post", "/api/circles", owner).send({
      name: `Public Circle ${crypto.randomUUID()}`,
    });
    expect(publicResponse.status).toBe(201);
    expect(publicResponse.body.data.circle.visibility).toBe("public");

    const privateResponse = await api("post", "/api/circles", owner).send({
      name: `Private Circle ${crypto.randomUUID()}`,
      visibility: "private",
    });
    expect(privateResponse.status).toBe(201);
    expect(privateResponse.body.data.circle.visibility).toBe("private");

    const discovery = await api("get", "/api/circles", visitor);
    const discoveredIds = discovery.body.data.circles.map((circle) => circle._id);
    expect(discoveredIds).toContain(publicResponse.body.data.circle._id);
    expect(discoveredIds).not.toContain(privateResponse.body.data.circle._id);

    const privateDetail = await api(
      "get",
      `/api/circles/${privateResponse.body.data.circle._id}`,
      visitor,
    );
    expect(privateDetail.status).toBe(403);

    const invalidVisibility = await api("post", "/api/circles", owner).send({
      name: `Invalid Circle ${crypto.randomUUID()}`,
      visibility: "members",
    });
    expect(invalidVisibility.status).toBe(400);
  });
});

describe("private Circle invitations", () => {
  it("allows an owner to invite and the invitee to accept before private access is granted", async () => {
    const owner = await createUser("owner");
    const invitee = await createUser("invitee");
    const circle = await createCircle(owner._id, {
      name: `Private Circle ${crypto.randomUUID()}`,
      visibility: "private",
    });

    expect(
      (
        await api("get", `/api/circles/${circle._id}`, invitee)
      ).status,
    ).toBe(403);
    expect(
      (
        await api("post", `/api/circles/${circle._id}/join`, invitee)
      ).status,
    ).toBe(403);

    const invited = await api(
      "post",
      `/api/circles/${circle._id}/invitations`,
      owner,
    ).send({ email: invitee.email });
    expect(invited.status).toBe(201);
    expect(
      (
        await api("post", `/api/circles/${circle._id}/invitations`, owner).send({
          email: invitee.email,
        })
      ).status,
    ).toBe(409);

    const invitationList = await api("get", "/api/circles/invitations", invitee);
    expect(invitationList.status).toBe(200);
    expect(invitationList.body.data.invitations).toHaveLength(1);
    expect(invitationList.body.data.invitations[0].circle._id).toBe(
      circle._id.toString(),
    );

    const accepted = await api(
      "post",
      `/api/circles/${circle._id}/invitations/accept`,
      invitee,
    );
    expect(accepted.status).toBe(200);
    const persistedCircle = await Circle.findById(circle._id).lean();
    expect(
      persistedCircle.members.some(
        (member) => String(member.user) === String(invitee._id),
      ),
    ).toBe(true);
    expect(persistedCircle.invitations[0].status).toBe("accepted");
    expect(
      (
        await api("get", `/api/circles/${circle._id}`, invitee)
      ).status,
    ).toBe(200);
  });

  it("rejects invitations from non-managers and permits re-inviting after decline", async () => {
    const owner = await createUser("manager");
    const member = await createUser("member");
    const invitee = await createUser("decline");
    const circle = await createCircle(owner._id, {
      name: `Private Circle ${crypto.randomUUID()}`,
      visibility: "private",
    });
    await Circle.updateOne(
      { _id: circle._id },
      { $push: { members: { user: member._id, role: "member" } } },
    );

    const unauthorized = await api(
      "post",
      `/api/circles/${circle._id}/invitations`,
      member,
    ).send({ email: invitee.email });
    expect(unauthorized.status).toBe(403);

    expect(
      (
        await api("post", `/api/circles/${circle._id}/invitations`, owner).send({
          email: invitee.email,
        })
      ).status,
    ).toBe(201);
    expect(
      (
        await api(
          "post",
          `/api/circles/${circle._id}/invitations/decline`,
          invitee,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await api("post", `/api/circles/${circle._id}/invitations`, owner).send({
          email: invitee.email,
        })
      ).status,
    ).toBe(201);
  });
});
