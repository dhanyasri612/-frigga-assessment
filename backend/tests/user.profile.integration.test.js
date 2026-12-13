import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import "./setup.js";
import app from "../src/app.js";
import User from "../src/models/User.js";
import { env } from "../src/config/env.js";

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_ACCESS_SECRET, {
    expiresIn: "15m",
    algorithm: "HS256",
  });
}

describe("PATCH /api/users/me integration", () => {
  let user;
  let token;

  beforeEach(async () => {
    user = await User.create({
      name: "Initial Name",
      email: "profiletest@example.com",
      password: "HashedPassword123!",
      isEmailVerified: true,
      accountStatus: "active",
      profile: {
        bio: "Initial bio",
        location: "Delhi",
        education: "NIT",
        avatar: "",
        interests: ["Web Dev"],
        skills: ["JavaScript"],
        learningGoals: ["Learn Express"],
      },
    });
    token = signToken(user);
  });

  it("updates bio and preserves other existing profile fields", async () => {
    const res = await request(app)
      .patch("/api/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ bio: "Updated bio text" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.profile.bio).toBe("Updated bio text");
    expect(res.body.data.user.profile.location).toBe("Delhi");
    expect(res.body.data.user.profile.skills).toEqual(["JavaScript"]);
  });

  it("updates location, education, interests, skills, learningGoals, and name", async () => {
    const res = await request(app)
      .patch("/api/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Updated Name",
        location: "Bengaluru",
        education: "IISc",
        interests: ["AI", "Systems"],
        skills: ["React", "MongoDB"],
        learningGoals: ["Build MERN apps"],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe("Updated Name");
    expect(res.body.data.user.profile.location).toBe("Bengaluru");
    expect(res.body.data.user.profile.education).toBe("IISc");
    expect(res.body.data.user.profile.interests).toEqual(["AI", "Systems"]);
    expect(res.body.data.user.profile.skills).toEqual(["React", "MongoDB"]);
    expect(res.body.data.user.profile.learningGoals).toEqual(["Build MERN apps"]);
  });

  it("accepts a bio of exactly 300 characters and rejects 301 characters", async () => {
    const okRes = await request(app)
      .patch("/api/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ bio: "x".repeat(300) });

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.user.profile.bio).toHaveLength(300);

    const badRes = await request(app)
      .patch("/api/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ bio: "x".repeat(301) });

    expect(badRes.status).toBe(400);
  });

  it("rejects invalid field types and unauthenticated requests", async () => {
    const badType = await request(app)
      .patch("/api/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ skills: "not-an-array" });
    expect(badType.status).toBe(400);

    const unauth = await request(app).patch("/api/users/me").send({ bio: "No token" });
    expect(unauth.status).toBe(401);
  });
});
