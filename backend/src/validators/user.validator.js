import { z } from "zod";

const stringArray = (maxItems, maxLength) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);

const expertiseLevel = z.object({
  topic: z.string().trim().min(1).max(50),
  level: z.enum(["beginner", "intermediate", "advanced", "expert"]),
});

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(50, "Name cannot exceed 50 characters.")
      .optional(),

    bio: z
      .string()
      .trim()
      .max(300, "Bio cannot exceed 300 characters.")
      .optional(),

    avatar: z
      .string()
      .trim()
      .max(2048, "Avatar URL cannot exceed 2048 characters.")
      .refine(
        (val) => !val || /^https?:\/\/.+/i.test(val),
        "Avatar must be a valid HTTP or HTTPS URL.",
      )
      .optional(),

    interests: stringArray(15, 50).optional(),

    skills: stringArray(20, 50).optional(),

    learningGoals: stringArray(10, 150).optional(),

    teachingTopics: stringArray(20, 50).optional(),

    expertiseLevels: z.array(expertiseLevel).max(20).optional(),

    location: z
      .string()
      .trim()
      .max(100, "Location cannot exceed 100 characters.")
      .optional(),

    education: z
      .string()
      .trim()
      .max(150, "Education cannot exceed 150 characters.")
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field must be provided.",
  });
