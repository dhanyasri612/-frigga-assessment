import "../tests/setup.js";
import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/services/email.service.js", () => ({
  sendVerificationEmail: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
}));

import request from "supertest";
import app from "../src/app.js";
import RefreshSession from "../src/models/RefreshSession.js";
import User from "../src/models/User.js";
import { sendVerificationEmail } from "../src/services/email.service.js";

describe("authentication lifecycle", () => {
  it("registers, verifies, logs in, refreshes, and revokes a session on logout", async () => {
    const agent = request.agent(app);
    const email = `auth-${crypto.randomUUID()}@example.test`;
    const password = "ConnectMindsPassword123!";

    const registration = await agent.post("/api/auth/register").send({
      name: "Workflow Member",
      email,
      password,
    });
    expect(registration.status).toBe(201);
    expect(registration.body.data.user.isEmailVerified).toBe(false);
    expect(sendVerificationEmail).toHaveBeenCalledOnce();

    const otp = sendVerificationEmail.mock.calls[0][1];
    const verification = await agent.post("/api/auth/verify-email").send({
      email: email.toUpperCase(),
      otp,
    });
    expect(verification.status).toBe(200);
    expect(verification.body.data.user.isEmailVerified).toBe(true);

    const user = await User.findOne({ email });
    const login = await agent.post("/api/auth/login").send({ email, password });
    expect(login.status).toBe(200);
    expect(login.body.data.accessToken).toBeTruthy();

    const currentUser = await agent
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${login.body.data.accessToken}`);
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.data.user.id).toBe(user._id.toString());

    const refresh = await agent.post("/api/auth/refresh");
    expect(refresh.status).toBe(200);
    expect(refresh.body.data.accessToken).toBeTruthy();

    const logout = await agent.post("/api/auth/logout");
    expect(logout.status).toBe(200);
    expect(
      await RefreshSession.countDocuments({ user: user._id, revokedAt: null }),
    ).toBe(0);
    expect((await agent.post("/api/auth/refresh")).status).toBe(401);
  });
});
