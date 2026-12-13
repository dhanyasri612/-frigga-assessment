import "../tests/setup.js";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import Comment from "../src/models/Comment.js";
import Circle from "../src/models/Circle.js";
import Competition from "../src/models/Competition.js";
import CompetitionAttempt from "../src/models/CompetitionAttempt.js";
import Follow from "../src/models/Follow.js";
import Post from "../src/models/Post.js";
import Upload from "../src/models/Upload.js";
import User from "../src/models/User.js";
import { addDiscussionReply, joinCircle } from "../src/services/circle.service.js";
import { createComment } from "../src/services/comment.service.js";
import { followUser } from "../src/services/follow.service.js";
import { togglePostLike, toggleSavePost } from "../src/services/post.service.js";
import { hashPassword } from "../src/utils/password.js";
import { createPostSchema } from "../src/validators/post.validator.js";
import {
  DEMO_COMMUNITY_SEED_TAG,
  buildDemoCircles,
  buildDemoCompetitions,
  buildDemoPostDrafts,
} from "../scripts/demo-community-content.js";
import {
  cleanupDemoCommunity,
  seedDemoCommunity,
} from "../scripts/demo-community-seed.js";
import {
  DEMO_USER_SEED_TAG,
  seedDemoUsers,
} from "../scripts/demo-user-seed.js";
import {
  inspectDemoMongoUri,
  validateDemoTarget,
} from "../scripts/demo-seed-safety.js";

const COMMUNITY_UPLOAD_PREFIX = "cm-demo-community-v1-";

describe("synthetic demo community seeding", () => {
  it("uses the requested exact distributions and schema-backed activity types", () => {
    const posts = buildDemoPostDrafts();
    const counts = posts.reduce((result, post) => {
      result[post.categoryTag] = (result[post.categoryTag] || 0) + 1;
      return result;
    }, {});

    expect(posts).toHaveLength(200);
    expect(new Set(posts.map((post) => post.title)).size).toBe(200);
    expect(counts).toEqual({
      "AI/ML": 40,
      "Web Development": 40,
      "Data Science": 30,
      "Cloud/DevOps": 25,
      Cybersecurity: 20,
      "Programming/DSA": 25,
      "UI/UX": 12,
      Mobile: 4,
      Databases: 4,
    });
    expect(buildDemoCircles()).toHaveLength(20);
    expect(buildDemoCompetitions()).toHaveLength(10);
    expect(buildDemoCompetitions().filter((item) => item.type === "coding")).toHaveLength(3);
    expect(buildDemoCompetitions().filter((item) => item.type === "quiz")).toHaveLength(7);
    const answerPositions = buildDemoCompetitions()
      .filter((item) => item.type === "quiz")
      .flatMap((item) => item.questions.map((question) => question.correctOptionIndex));
    expect(new Set(answerPositions).size).toBeGreaterThan(1);
    expect(posts.some((post) => post.attachment.kind === "dsa")).toBe(true);
    expect(posts.some((post) => post.attachment.kind === "github")).toBe(true);
    expect(posts.some((post) => post.attachment.kind === "link")).toBe(true);
    expect(posts.some((post) => post.attachment.kind === "video")).toBe(true);
    expect(posts.some((post) => post.attachment.kind === "document")).toBe(true);
    expect(posts.some((post) => post.attachment.kind === "code")).toBe(true);
  });

  it("requires the existing 100 users and allows only explicitly confirmed Atlas dev/test targets", async () => {
    await expect(seedDemoCommunity()).rejects.toThrow(
      "requires exactly 100 existing demo users",
    );

    const atlasDev = "mongodb+srv://user:pass@cluster.example.mongodb.net/connectminds_dev";
    const atlasProd = "mongodb+srv://user:pass@cluster.example.mongodb.net/connectminds_prod";
    const atlasAmbiguous = "mongodb+srv://user:pass@cluster.example.mongodb.net/";

    expect(inspectDemoMongoUri(atlasDev)).toMatchObject({
      databaseName: "connectminds_dev",
      targetType: "atlas",
    });
    expect(() =>
      validateDemoTarget(
        ["--confirm-demo-community-seed"],
        "--confirm-demo-community-seed",
        atlasDev,
        "development",
      ),
    ).toThrow("Explicit Atlas confirmation required");
    expect(
      validateDemoTarget(
        [
          "--confirm-demo-community-seed",
          "--confirm-atlas-demo-community-seed",
        ],
        "--confirm-demo-community-seed",
        atlasDev,
        "development",
      ),
    ).toMatchObject({ databaseName: "connectminds_dev", targetType: "atlas" });
    expect(() =>
      validateDemoTarget(
        [
          "--confirm-demo-community-seed",
          "--confirm-atlas-demo-community-seed",
        ],
        "--confirm-demo-community-seed",
        atlasProd,
        "development",
      ),
    ).toThrow("only connectminds_dev or connectminds_test is allowed");
    expect(() =>
      validateDemoTarget(
        [
          "--confirm-demo-community-seed",
          "--confirm-atlas-demo-community-seed",
        ],
        "--confirm-demo-community-seed",
        atlasAmbiguous,
        "development",
      ),
    ).toThrow("one explicit database name");
  });

  it("seeds persistent, unique activity idempotently and cleans only demo records", async () => {
    const uploadDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "connectminds-community-test-"),
    );
    const previousDemoUserPassword = process.env.DEMO_USER_PASSWORD;
    process.env.DEMO_USER_PASSWORD = randomBytes(32).toString("base64url");
    const generatedFileNames = new Set();
    try {
      await seedDemoUsers();
      const users = await User.find({ seedTag: DEMO_USER_SEED_TAG })
        .select("+seedTag")
        .sort({ email: 1 })
        .lean();
      const firstSeed = await seedDemoCommunity({ uploadDir });

      expect(firstSeed).toMatchObject({
        posts: 200,
        follows: 600,
        likes: 450,
        savedPosts: 160,
        comments: 260,
        replies: 40,
        circles: 20,
        circleMemberships: 132,
        circleDiscussions: 40,
        circleDiscussionReplies: 64,
        competitions: 10,
        quizCompetitions: 7,
        codingCompetitions: 3,
        uploads: 38,
      });
      expect(firstSeed.postsByCategory).toEqual({
        "AI/ML": 40,
        "Web Development": 40,
        "Data Science": 30,
        "Cloud/DevOps": 25,
        Cybersecurity: 20,
        "Programming/DSA": 25,
        "UI/UX": 12,
        Mobile: 4,
        Databases: 4,
      });

      const firstPost = await Post.findOne({ seedTag: DEMO_COMMUNITY_SEED_TAG })
        .select("+seedTag")
        .lean();
      const documentPost = await Post.findOne({
        seedTag: DEMO_COMMUNITY_SEED_TAG,
        "attachments.kind": "document",
      })
        .select("+seedTag")
        .lean();
      const documentUpload = await Upload.findById(documentPost.attachments[0].fileId)
        .select("+seedTag")
        .lean();
      generatedFileNames.add(documentUpload.storedName);

      expect(firstPost.content.length).toBeGreaterThan(300);
      expect(documentUpload.seedTag).toBe(DEMO_COMMUNITY_SEED_TAG);
      expect(documentPost.attachments[0].url).toBe(`/api/uploads/${documentUpload._id}`);
      expect(
        await fs.readFile(path.join(uploadDir, documentUpload.storedName), "utf8"),
      ).toContain(documentPost.title);

      const postDocs = await Post.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
        .select("+seedTag +demoSeededLikes +demoSeededSaves")
        .lean();
      expect(new Set(postDocs.map((post) => post.title)).size).toBe(200);
      expect(postDocs.every((post) => post.status === "active" && post.visibility === "public")).toBe(true);
      expect(postDocs.every((post) => post.content.length > 300)).toBe(true);
      expect(postDocs.reduce((sum, post) => sum + post.demoSeededLikes.length, 0)).toBe(450);
      expect(postDocs.reduce((sum, post) => sum + post.demoSeededSaves.length, 0)).toBe(160);
      expect(
        postDocs.every((post) =>
          post.attachments.every(
            (attachment) =>
              !attachment.url ||
              attachment.url.startsWith("https://") ||
              attachment.url.startsWith("/api/"),
          ),
        ),
      ).toBe(true);

      const follows = await Follow.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
        .select("+seedTag follower following")
        .lean();
      expect(new Set(follows.map((follow) => `${follow.follower}:${follow.following}`)).size).toBe(600);
      expect(follows.every((follow) => String(follow.follower) !== String(follow.following))).toBe(true);

      const comments = await Comment.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
        .select("+seedTag")
        .lean();
      expect(comments).toHaveLength(260);
      expect(comments.filter((comment) => comment.parentComment)).toHaveLength(40);
      expect(
        comments.every((comment) => comment.post && comment.author && comment.content.length > 0),
      ).toBe(true);
      const commentsById = new Map(comments.map((comment) => [String(comment._id), comment]));
      expect(
        comments
          .filter((comment) => comment.parentComment)
          .every((reply) => {
            const parent = commentsById.get(String(reply.parentComment));
            return parent && String(parent.post) === String(reply.post) && !parent.parentComment;
          }),
      ).toBe(true);

      const circles = await Circle.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
        .select("+seedTag +members.seedTag +discussions.seedTag +discussions.replies.seedTag")
        .lean();
      expect(circles).toHaveLength(20);
      expect(new Set(circles.map((circle) => circle.name)).size).toBe(20);
      expect(circles.filter((circle) => circle.visibility === "private")).toHaveLength(4);
      expect(circles.filter((circle) => circle.visibility === "public")).toHaveLength(16);
      expect(
        circles.every((circle) =>
          circle.members.every((member) => users.some((user) => String(user._id) === String(member.user))),
        ),
      ).toBe(true);

      const privateCircle = circles.find((circle) => circle.visibility === "private");
      const nonMember = users.find((user) => String(user._id) !== String(privateCircle.creator));
      await expect(joinCircle(privateCircle._id, nonMember._id)).rejects.toThrow(
        "Direct joining is disabled for private Circles",
      );

      const competitions = await Competition.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
        .select("+seedTag")
        .lean();
      expect(competitions).toHaveLength(10);
      expect(competitions.filter((competition) => competition.type === "coding")).toHaveLength(3);
      expect(competitions.every((competition) => competition.questions.length > 0)).toBe(true);
      expect(await CompetitionAttempt.countDocuments({})).toBe(0);

      const userOne = users[0];
      const realUser = await User.create({
        name: "Unseeded test account",
        email: "community-safety@example.test",
        password: await hashPassword("UnseededAccountPassword!1"),
        isEmailVerified: true,
        accountStatus: "active",
      });
      const realPost = await Post.create({
        author: realUser._id,
        title: "Keep this unseeded post",
        content: "This record was not created by the demo community seeder.",
        visibility: "public",
      });
      await followUser(userOne._id, realUser._id);

      await createComment(documentPost._id, userOne._id, "An unseeded comment that must survive cleanup.");
      const publicCircle = circles.find((circle) => circle.visibility === "public");
      const seededDiscussion = publicCircle.discussions[0];
      const replyingMember = publicCircle.members.find(
        (member) => String(member.user) !== String(seededDiscussion.author),
      );
      await addDiscussionReply(
        publicCircle._id,
        seededDiscussion._id,
        replyingMember.user,
        "An unseeded reply that keeps this Circle and thread.",
      );

      const secondSeed = await seedDemoCommunity({ uploadDir });
      expect(secondSeed).toMatchObject(firstSeed);
      expect(await Post.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(200);
      expect(await Follow.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(600);
      expect(await Comment.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(260);
      expect(await Circle.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(20);
      expect(await Competition.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(10);

      const activityPost = postDocs.find(
        (post) => String(post._id) !== String(documentPost._id),
      );
      const activityUser = users.find(
        (user) =>
          String(user._id) !== String(activityPost.author) &&
          !activityPost.likes.some((id) => String(id) === String(user._id)) &&
          !activityPost.saved.some((id) => String(id) === String(user._id)),
      );
      await togglePostLike(activityPost._id, activityUser._id);
      await toggleSavePost(activityPost._id, activityUser._id);

      const cleanupResult = await cleanupDemoCommunity({ uploadDir });
      expect(cleanupResult).toMatchObject({
        commentsDeleted: 260,
        followsDeleted: 600,
        postsDeleted: 198,
        postsRetainedForUserActivity: 2,
        circlesDeleted: 19,
        circlesRetainedForUserActivity: 1,
        competitionsDeleted: 10,
        uploadsDeleted: 37,
        uploadsRetainedWithPosts: 1,
      });
      expect(await User.countDocuments({ seedTag: DEMO_USER_SEED_TAG })).toBe(100);
      expect(await User.exists({ _id: realUser._id })).toBeTruthy();
      expect(await Post.exists({ _id: realPost._id })).toBeTruthy();
      expect(await Follow.exists({ follower: userOne._id, following: realUser._id })).toBeTruthy();
      expect(await Comment.exists({ post: documentPost._id, content: "An unseeded comment that must survive cleanup." })).toBeTruthy();
      expect(await Circle.exists({ _id: publicCircle._id })).toBeTruthy();
      const preservedActivityPost = await Post.findById(activityPost._id)
        .select("+demoSeededLikes +demoSeededSaves")
        .lean();
      expect(preservedActivityPost.likes.map(String)).toEqual([String(activityUser._id)]);
      expect(preservedActivityPost.saved.map(String)).toEqual([String(activityUser._id)]);
      expect(preservedActivityPost.demoSeededLikes).toBeUndefined();
      expect(preservedActivityPost.demoSeededSaves).toBeUndefined();
      expect(await Post.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(0);
      expect(await Follow.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(0);
      expect(await Comment.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(0);
      expect(await Circle.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(0);
      expect(await Competition.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG })).toBe(0);

      const secondCleanup = await cleanupDemoCommunity({ uploadDir });
      expect(secondCleanup.postsDeleted).toBe(0);
      expect(secondCleanup.followsDeleted).toBe(0);
      expect(await User.countDocuments({ seedTag: DEMO_USER_SEED_TAG })).toBe(100);
    } finally {
      try {
        const uploads = await Upload.find({
          storedName: { $regex: `^${COMMUNITY_UPLOAD_PREFIX}` },
        })
          .select("storedName")
          .lean();
        for (const upload of uploads) {
          const storedName = path.basename(upload.storedName);
          if (storedName.startsWith(COMMUNITY_UPLOAD_PREFIX)) {
            generatedFileNames.add(storedName);
          }
        }
        for (const fileName of generatedFileNames) {
          await fs.rm(path.join(uploadDir, path.basename(fileName)), {
            force: true,
          });
        }
        await fs.rm(uploadDir, { recursive: true, force: true });
      } finally {
        if (previousDemoUserPassword === undefined) {
          delete process.env.DEMO_USER_PASSWORD;
        } else {
          process.env.DEMO_USER_PASSWORD = previousDemoUserPassword;
        }
      }
    }
  }, 30_000);

  it("keeps the internal seed marker out of public post creation input", () => {
    expect(() =>
      createPostSchema.parse({
        title: "Not an internal seed request",
        content: "This value must be rejected at the public API boundary.",
        seedTag: DEMO_COMMUNITY_SEED_TAG,
      }),
    ).toThrow();
  });
});
