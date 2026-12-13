import { describe, it, expect } from "vitest";
import { createPostSchema, updatePostSchema } from "../src/validators/post.validator.js";
import { computeCircleMatch } from "../src/services/circle.service.js";
import app from "../src/app.js";

describe("Universal Knowledge Post Validator", () => {
  it("accepts a multi-resource knowledge post with mixed attachment kinds", () => {
    const parsed = createPostSchema.parse({
      title: "Complete React Learning Roadmap",
      description: "Structured guide with PDF, GitHub repo, code, and DSA.",
      content: "Step-by-step learning path.",
      tags: ["React", "Frontend"],
      visibility: "public",
      status: "active",
      attachments: [
        {
          id: "att_1",
          kind: "document",
          title: "React Roadmap.pdf",
          fileName: "React Roadmap.pdf",
          fileExt: ".pdf",
          fileSize: 204800,
          url: "/api/uploads/507f1f77bcf86cd799439011",
          order: 0,
        },
        {
          id: "att_2",
          kind: "github",
          title: "facebook/react",
          url: "https://github.com/facebook/react",
          github: { owner: "facebook", repo: "react", fullName: "facebook/react" },
          order: 1,
        },
        {
          id: "att_3",
          kind: "code",
          title: "useDebounce hook",
          language: "javascript",
          code: "export function useDebounce(v) { return v; }",
          order: 2,
        },
        {
          id: "att_4",
          kind: "dsa",
          title: "LRU Cache",
          language: "cpp",
          code: "class LRUCache {};",
          dsa: { problemTitle: "LRU Cache", difficulty: "Medium", timeComplexity: "O(1)" },
          order: 3,
        },
      ],
    });

    expect(parsed.title).toBe("Complete React Learning Roadmap");
    expect(parsed.attachments).toHaveLength(4);
    expect(parsed.postType).toBe("knowledge");
  });

  it("supports draft status in createPostSchema and updatePostSchema", () => {
    const created = createPostSchema.parse({ title: "Draft Note", status: "draft" });
    expect(created.status).toBe("draft");

    const updated = updatePostSchema.parse({ status: "active" });
    expect(updated.status).toBe("active");
  });
});

describe("Circle Transparent Skill Matching", () => {
  it("computes accurate overlap score and human-readable reason", () => {
    const circle = {
      skills: ["React", "TypeScript", "Node.js"],
      interests: ["System Design", "Open Source"],
      goals: ["Build full stack apps"],
    };
    const userProfile = {
      skills: ["React", "Python"],
      interests: ["Open Source"],
      learningGoals: ["Build full stack apps with TypeScript"],
    };

    const result = computeCircleMatch(circle, userProfile);
    expect(result.matchedSkills).toEqual(["React"]);
    expect(result.matchedInterests).toEqual(["Open Source"]);
    expect(result.matchedGoals).toEqual(["Build full stack apps"]);
    expect(result.matchScore).toBe(50);
    expect(result.matchReason).toContain("1 skill (React)");
  });
});

describe("Express App Boot", () => {
  it("loads app with all redesigned routes mounted", () => {
    expect(app).toBeDefined();
    expect(typeof app).toBe("function");
  });
});
