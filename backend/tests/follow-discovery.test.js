import "../tests/setup.js";
import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import User from "../src/models/User.js";
import { hashPassword } from "../src/utils/password.js";

const createUser = async (label, profile = {}) =>
  User.create({
    name: `Discovery ${label}`,
    email: `${label}-${crypto.randomUUID()}@example.test`,
    password: await hashPassword("DiscoveryPassword123!"),
    isEmailVerified: true,
    accountStatus: "active",
    profile,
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

describe("follow state and skill discovery", () => {
  it("searches profile skills and returns current follow state after follow changes", async () => {
    const viewer = await createUser("viewer");
    const person = await createUser("person", {
      skills: ["Kubernetes", "Platform Engineering"],
      interests: ["Observability"],
    });

    const skillSearch = await api(
      "get",
      "/api/users/search?q=Kubernetes",
      viewer,
    );
    expect(skillSearch.status).toBe(200);
    const found = skillSearch.body.data.users.find(
      (user) => user._id === person._id.toString(),
    );
    expect(found).toMatchObject({ name: person.name, isFollowing: false });

    expect(
      (await api("post", `/api/users/${person._id}/follow`, viewer)).status,
    ).toBe(200);
    const followedSearch = await api(
      "get",
      "/api/users/search?q=Platform",
      viewer,
    );
    expect(
      followedSearch.body.data.users.find(
        (user) => user._id === person._id.toString(),
      ).isFollowing,
    ).toBe(true);

    const following = await api(
      "get",
      `/api/users/${viewer._id}/following`,
      viewer,
    );
    expect(following.body.data.users).toHaveLength(1);
    expect(following.body.data.users[0].isFollowing).toBe(true);

    expect(
      (await api("delete", `/api/users/${person._id}/follow`, viewer)).status,
    ).toBe(200);
    const unfollowedSearch = await api(
      "get",
      "/api/users/search?q=Observability",
      viewer,
    );
    expect(
      unfollowedSearch.body.data.users.find(
        (user) => user._id === person._id.toString(),
      ).isFollowing,
    ).toBe(false);
    expect(
      (await api("get", `/api/users/${viewer._id}/following`, viewer)).body.data
        .users,
    ).toHaveLength(0);
  });

  it("treats search text literally instead of interpreting it as a regular expression", async () => {
    const viewer = await createUser("regex-viewer");
    const person = await createUser("regex-person", {
      skills: ["C++"],
    });

    const response = await api("get", "/api/users/search?q=C%2B%2B", viewer);
    expect(response.status).toBe(200);
    expect(
      response.body.data.users.some(
        (user) => user._id === person._id.toString(),
      ),
    ).toBe(true);
  });
});
