import { z } from "zod";

export const createCircleSchema = z.object({
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().max(1000).optional().default(""),
  category: z.string().trim().max(60).optional().default("General"),
  skills: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  interests: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  goals: z.array(z.string().trim().min(1).max(80)).max(8).optional().default([]),
  visibility: z.enum(["public", "private"]).optional().default("public"),
});

export const discussionSchema = z.object({
  title: z.string().trim().min(2).max(180),
  content: z.string().trim().min(2).max(5000),
  tags: z.array(z.string().trim().min(1).max(30)).max(5).optional().default([]),
});

export const replySchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1500).optional().default(""),
  repoUrl: z.string().trim().max(500).optional().default(""),
  neededSkills: z.array(z.string().trim().min(1).max(40)).max(8).optional().default([]),
});

export const circleInvitationSchema = z.object({
  email: z.string().trim().email().max(254),
});
