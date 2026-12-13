import "../tests/setup.js";
import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import User from "../src/models/User.js";
import { hashPassword } from "../src/utils/password.js";

const createUser = async (role) =>
  User.create({
    name: `Admin Access ${crypto.randomUUID()}`,
    email: `${crypto.randomUUID()}@example.test`,
    password: await hashPassword("AdminAccessPassword123!"),
    role,
    isEmailVerified: true,
    accountStatus: "active",
  });

const tokenFor = (user, role = user.role) =>
  jwt.sign({ sub: user._id.toString(), role }, env.JWT_ACCESS_SECRET, {
    expiresIn: "15m",
    algorithm: "HS256",
  });

describe("admin route authorization", () => {
  it("rejects unauthenticated and ordinary accounts, ignoring JWT role claims", async () => {
    const ordinaryUser = await createUser("user");
    const noToken = await request(app).get("/api/admin/summary");
    const forgedRole = await request(app)
      .get("/api/admin/summary")
      .set("Authorization", `Bearer ${tokenFor(ordinaryUser, "admin")}`);

    expect(noToken.status).toBe(401);
    expect(forgedRole.status).toBe(403);
  });

  it("allows an active verified admin based on the database role", async () => {
    const admin = await createUser("admin");
    const response = await request(app)
      .get("/api/admin/summary")
      .set("Authorization", `Bearer ${tokenFor(admin, "user")}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        users: expect.any(Number),
        activePosts: expect.any(Number),
        publishedCompetitions: expect.any(Number),
      }),
    );
  });
});
