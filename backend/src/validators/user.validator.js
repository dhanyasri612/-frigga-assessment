import { z } from "zod";

const stringArray = (maxItems, maxLength) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems).default([]);

export const updateProfileSchema = z
  .object({
    bio: z.string().trim().max(300).optional(),

    avatar: z.string().trim().max(2048).optional(),

    interests: stringArray(15, 50).optional(),

    skills: stringArray(20, 50).optional(),

    learningGoals: stringArray(10, 150).optional(),

    location: z.string().trim().max(100).optional(),

    education: z.string().trim().max(150).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field must be provided.",
  });
