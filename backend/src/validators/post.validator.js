import { z } from "zod";

export const createPostSchema = z
  .object({
    content: z
      .string()
      .trim()
      .max(2000, "Post cannot exceed 2000 characters.")
      .optional()
      .default(""),

    tags: z
      .array(z.string().trim().min(1).max(30))
      .max(10, "You can add up to 10 tags.")
      .optional()
      .default([]),

    visibility: z.enum(["public", "followers"]).optional().default("public"),

    postType: z
      .enum(["thought", "note", "quiz", "project", "tutorial", "motivation"])
      .optional()
      .default("thought"),

    typeData: z.record(z.any()).optional().default({}),
  })
  .strict();


export const updatePostSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, "Post content cannot be empty.")
      .max(2000, "Post cannot exceed 2000 characters.")
      .optional(),

    tags: z
      .array(z.string().trim().min(1).max(30))
      .max(10, "You can add up to 10 tags.")
      .optional(),

    visibility: z.enum(["public", "followers"]).optional(),

    postType: z
      .enum(["thought", "note", "quiz", "project", "tutorial", "motivation"])
      .optional(),

    typeData: z.record(z.any()).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for updating.",
  });
