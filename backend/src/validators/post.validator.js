import { z } from "zod";

const attachmentZod = z.object({
  id: z.string().min(1).max(100),
  kind: z.enum([
    "document",
    "archive",
    "folder",
    "link",
    "github",
    "code",
    "dsa",
    "image",
    "video",
    "other",
  ]),
  title: z.string().trim().max(200).optional().default(""),
  description: z.string().trim().max(500).optional().default(""),
  url: z.string().trim().max(2000).optional().default(""),
  fileId: z.string().nullable().optional().default(null),
  fileName: z.string().trim().max(255).optional().default(""),
  fileExt: z.string().trim().max(20).optional().default(""),
  fileSize: z.number().min(0).optional().default(0),
  mimeType: z.string().trim().max(120).optional().default(""),
  code: z.string().max(20000).optional().default(""),
  language: z.string().trim().max(40).optional().default(""),
  dsa: z
    .object({
      problemTitle: z.string().trim().max(200).optional().default(""),
      difficulty: z.string().trim().max(30).optional().default(""),
      platform: z.string().trim().max(60).optional().default(""),
      problemUrl: z.string().trim().max(1000).optional().default(""),
      approach: z.string().trim().max(2000).optional().default(""),
      timeComplexity: z.string().trim().max(80).optional().default(""),
      spaceComplexity: z.string().trim().max(80).optional().default(""),
    })
    .optional(),
  github: z
    .object({
      owner: z.string().trim().max(100).optional().default(""),
      repo: z.string().trim().max(100).optional().default(""),
      fullName: z.string().trim().max(200).optional().default(""),
      description: z.string().trim().max(500).optional().default(""),
      stars: z.number().nullable().optional().default(null),
      forks: z.number().nullable().optional().default(null),
      language: z.string().trim().max(60).optional().default(""),
      topics: z.array(z.string().max(40)).optional().default([]),
      htmlUrl: z.string().trim().max(500).optional().default(""),
    })
    .optional(),
  folderMeta: z
    .object({
      folderName: z.string().trim().max(200).optional().default(""),
      fileCount: z.number().min(0).optional().default(0),
      totalSize: z.number().min(0).optional().default(0),
      sampleFiles: z.array(z.string().max(255)).max(30).optional().default([]),
    })
    .optional(),
  order: z.number().int().min(0).optional().default(0),
});

export const createPostSchema = z
  .object({
    title: z
      .string()
      .trim()
      .max(200, "Title cannot exceed 200 characters.")
      .optional()
      .default(""),

    description: z
      .string()
      .trim()
      .max(500, "Description cannot exceed 500 characters.")
      .optional()
      .default(""),

    content: z
      .string()
      .trim()
      .max(15000, "Post cannot exceed 15000 characters.")
      .optional()
      .default(""),

    attachments: z
      .array(attachmentZod)
      .max(15, "A post can have up to 15 attachments.")
      .optional()
      .default([]),

    tags: z
      .array(z.string().trim().min(1).max(30))
      .max(10, "You can add up to 10 tags.")
      .optional()
      .default([]),

    visibility: z
      .enum(["public", "followers", "circle"])
      .optional()
      .default("public"),

    circle: z.string().nullable().optional().default(null),

    status: z.enum(["active", "draft"]).optional().default("active"),

    postType: z
      .enum([
        "knowledge",
        "thought",
        "note",
        "quiz",
        "project",
        "tutorial",
        "motivation",
      ])
      .optional()
      .default("knowledge"),

    typeData: z.record(z.any()).optional().default({}),
  })
  .strict();

export const updatePostSchema = z
  .object({
    title: z.string().trim().max(200).optional(),
    description: z.string().trim().max(500).optional(),
    content: z
      .string()
      .trim()
      .max(15000, "Post cannot exceed 15000 characters.")
      .optional(),
    attachments: z.array(attachmentZod).max(15).optional(),
    tags: z
      .array(z.string().trim().min(1).max(30))
      .max(10, "You can add up to 10 tags.")
      .optional(),
    visibility: z.enum(["public", "followers", "circle"]).optional(),
    circle: z.string().nullable().optional(),
    status: z.enum(["active", "draft"]).optional(),
    postType: z
      .enum([
        "knowledge",
        "thought",
        "note",
        "quiz",
        "project",
        "tutorial",
        "motivation",
      ])
      .optional(),
    typeData: z.record(z.any()).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for updating.",
  });
