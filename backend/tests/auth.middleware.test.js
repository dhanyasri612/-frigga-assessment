import { describe, it, expect, vi } from "vitest";
import jwt from "jsonwebtoken";
import { authenticate } from "../src/middleware/authenticate.js";

// Use a fixed test secret so we don't depend on .env during tests.
// IMPORTANT: this string must be inlined in vi.mock() — Vitest hoists vi.mock()
// to the top of the file before any `const` declarations run.
vi.mock("../src/config/env.js", () => ({
  env: {
    JWT_ACCESS_SECRET: "test_secret_at_least_32_characters_long_ok",
    JWT_ACCESS_EXPIRES_IN: "15m",
  },
}));

const TEST_SECRET = "test_secret_at_least_32_characters_long_ok";

const makeRes = () => {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe("authenticate middleware", () => {
  it("rejects a request with no Authorization header", () => {
    const req = { headers: {} };
    const res = makeRes();
    const next = vi.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects a request with a malformed Authorization header", () => {
    const req = { headers: { authorization: "Token abc123" } };
    const res = makeRes();
    const next = vi.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects an expired token", () => {
    const token = jwt.sign(
      { sub: "user123", role: "user" },
      TEST_SECRET,
      { expiresIn: -1, algorithm: "HS256" },
    );

    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = makeRes();
    const next = vi.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects a token signed with the wrong secret", () => {
    const token = jwt.sign(
      { sub: "user123", role: "user" },
      "wrong_secret_32_chars_paddingpadding",
      { algorithm: "HS256" },
    );

    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = makeRes();
    const next = vi.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("accepts a valid token and sets req.user", () => {
    const token = jwt.sign(
      { sub: "user123", role: "admin" },
      TEST_SECRET,
      { expiresIn: "15m", algorithm: "HS256" },
    );

    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = makeRes();
    const next = vi.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.user).toEqual({ id: "user123", role: "admin" });
  });
});
