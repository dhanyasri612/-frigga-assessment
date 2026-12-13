import { describe, it, expect, vi } from "vitest";
import { updateProfileSchema } from "../src/validators/user.validator.js";
import { authenticate } from "../src/middleware/authenticate.js";
import { validate } from "../src/middleware/validate.js";

describe("updateProfileSchema validation", () => {
  it("accepts valid flat profile payload including name, bio (300 chars), location, education, avatar, interests, skills, learningGoals", () => {
    const bio300 = "a".repeat(300);
    const parsed = updateProfileSchema.parse({
      name: "Dhanya Sri",
      bio: bio300,
      location: "Bengaluru, India",
      education: "B.Tech Computer Science",
      avatar: "https://example.com/avatar.png",
      interests: ["Distributed Systems", "AI"],
      skills: ["JavaScript", "React", "Node.js"],
      learningGoals: ["Master System Design"],
    });

    expect(parsed.name).toBe("Dhanya Sri");
    expect(parsed.bio).toHaveLength(300);
    expect(parsed.location).toBe("Bengaluru, India");
    expect(parsed.education).toBe("B.Tech Computer Science");
    expect(parsed.skills).toEqual(["JavaScript", "React", "Node.js"]);
  });

  it("accepts empty optional strings for clearing fields", () => {
    const parsed = updateProfileSchema.parse({
      bio: "",
      location: "",
      education: "",
      avatar: "",
    });
    expect(parsed.bio).toBe("");
    expect(parsed.avatar).toBe("");
  });

  it("rejects bio exceeding 300 characters", () => {
    const bio301 = "a".repeat(301);
    expect(() => updateProfileSchema.parse({ bio: bio301 })).toThrow();
  });

  it("rejects nested profile object (strict schema)", () => {
    expect(() =>
      updateProfileSchema.parse({
        name: "User",
        profile: { bio: "Hello" },
      }),
    ).toThrow();
  });

  it("rejects invalid field types and invalid avatar URLs", () => {
    expect(() => updateProfileSchema.parse({ skills: "React" })).toThrow();
    expect(() => updateProfileSchema.parse({ bio: 12345 })).toThrow();
    expect(() => updateProfileSchema.parse({ avatar: "not-a-url" })).toThrow();
    expect(() => updateProfileSchema.parse({})).toThrow();
  });
});

describe("PATCH /api/users/me middleware chain", () => {
  it("rejects unauthenticated requests with 401", () => {
    const req = { headers: {} };
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
    const next = vi.fn();

    authenticate(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects invalid body via validate(updateProfileSchema) with 400", () => {
    const middleware = validate(updateProfileSchema);
    const req = { body: { bio: "x".repeat(301) } };
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
    const next = vi.fn();

    middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});
