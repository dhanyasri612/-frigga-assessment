import { z } from "zod";

const questionZod = z.object({
  prompt: z.string().trim().min(1).max(2000),
  type: z.enum(["mcq", "coding"]).optional().default("mcq"),
  options: z.array(z.string().trim().min(1).max(400)).optional().default([]),
  correctOptionIndex: z.number().int().min(0).optional().default(0),
  explanation: z.string().trim().max(1500).optional().default(""),
  points: z.number().int().min(1).max(100).optional().default(10),
  language: z.string().trim().max(40).optional().default("javascript"),
  codeStarter: z.string().max(5000).optional().default(""),
  sampleInput: z.string().max(1000).optional().default(""),
  sampleOutput: z.string().max(1000).optional().default(""),
});

export const createCompetitionSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(2000).optional().default(""),
  instructions: z.string().trim().max(5000).optional().default(""),
  type: z.enum(["quiz", "coding"]).optional().default("quiz"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional().default("intermediate"),
  topics: z.array(z.string().trim().min(1).max(30)).max(8).optional().default([]),
  visibility: z.enum(["public", "private"]).optional().default("public"),
  inviteCode: z.string().trim().max(20).optional(),
  invitedUsers: z.array(z.string()).optional().default([]),
  durationMinutes: z.number().int().min(1).max(300).optional().default(20),
  maxAttempts: z.number().int().min(1).max(10).optional().default(1),
  maxParticipants: z.number().int().min(1).max(10000).nullable().optional().default(null),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  questions: z.array(questionZod).min(1).max(50),
  status: z.enum(["draft", "published"]).optional().default("published"),
});

export const updateCompetitionSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().max(2000).optional(),
    instructions: z.string().trim().max(5000).optional(),
    type: z.enum(["quiz", "coding"]).optional(),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    topics: z.array(z.string().trim().min(1).max(30)).max(8).optional(),
    visibility: z.enum(["public", "private"]).optional(),
    inviteCode: z.string().trim().max(20).optional(),
    durationMinutes: z.number().int().min(1).max(300).optional(),
    maxAttempts: z.number().int().min(1).max(10).optional(),
    maxParticipants: z.number().int().min(1).max(10000).nullable().optional(),
    startsAt: z.string().optional(),
    endsAt: z.string().optional(),
    questions: z.array(questionZod).min(1).max(50).optional(),
  })
  .strict()
  .refine((payload) => Object.keys(payload).length > 0, {
    message: "At least one competition field must be provided.",
  });

const attemptAnswerSchema = z
  .object({
    questionId: z.string().min(1),
    selectedOptionIndex: z.number().int().min(0).nullable().optional(),
    codeAnswer: z.string().max(20000).optional().default(""),
  })
  .strict();

export const joinCompetitionSchema = z
  .object({
    inviteCode: z.string().trim().max(50).optional().default(""),
  })
  .strict()
  .optional()
  .default({});

export const saveAttemptAnswersSchema = z
  .object({
    version: z.number().int().min(1),
    answers: z.array(attemptAnswerSchema).max(50),
  })
  .strict();

export const submitCompetitionAttemptSchema = z
  .object({
    attemptId: z.string().min(1),
    answers: z.array(attemptAnswerSchema).max(50).optional(),
  })
  .strict();
