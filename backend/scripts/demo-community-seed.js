import { createHash } from "crypto";
import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import Comment from "../src/models/Comment.js";
import Circle from "../src/models/Circle.js";
import Competition from "../src/models/Competition.js";
import CompetitionAttempt from "../src/models/CompetitionAttempt.js";
import Follow from "../src/models/Follow.js";
import Post from "../src/models/Post.js";
import Upload from "../src/models/Upload.js";
import User from "../src/models/User.js";
import { DEMO_COMMUNITY_SEED_TAG } from "../src/constants/demoSeed.js";
import { UPLOAD_DIR } from "../src/middleware/upload.js";
import {
  addCircleDiscussion,
  addDiscussionReply,
  createCircle,
  joinCircle,
} from "../src/services/circle.service.js";
import { createComment, replyToComment } from "../src/services/comment.service.js";
import { createCompetition } from "../src/services/competition.service.js";
import { followUser } from "../src/services/follow.service.js";
import {
  addDemoSeedLike,
  addDemoSeedSave,
  createPost,
} from "../src/services/post.service.js";
import { createPostSchema } from "../src/validators/post.validator.js";
import { DEMO_USER_SEED_TAG } from "./demo-user-seed.js";
import { createCircleSchema, discussionSchema, replySchema } from "../src/validators/circle.validator.js";
import { createCompetitionSchema } from "../src/validators/competition.validator.js";
import { createCommentSchema } from "../src/validators/comment.validator.js";
import {
  buildDemoCircles,
  buildDemoCompetitions,
  buildDemoPostDrafts,
} from "./demo-community-content.js";

const DEMO_USER_COUNT = 100;
const FOLLOW_TARGET = 600;
const LIKE_TARGET = 450;
const SAVE_TARGET = 160;
const COMMENT_TARGET = 260;
const CIRCLE_DISCUSSIONS_PER_CIRCLE = 2;
const REPLIES_PER_PUBLIC_DISCUSSION = 2;
const UPLOAD_PREFIX = "cm-demo-community-v1-";

function stableObjectId(collection, key) {
  const hex = createHash("sha256")
    .update(`connectminds:${DEMO_COMMUNITY_SEED_TAG}:${collection}:${key}`)
    .digest("hex")
    .slice(0, 24);
  return new mongoose.Types.ObjectId(hex);
}

function idString(id) {
  return String(id?._id || id);
}

function userMatchesSkills(user, skills = []) {
  const profileSkills = (user.profile?.skills || []).map((skill) => skill.toLowerCase());
  const interests = (user.profile?.interests || []).map((interest) => interest.toLowerCase());
  return skills.some((skill) => {
    const target = skill.toLowerCase();
    return [...profileSkills, ...interests].some(
      (value) => value === target || value.includes(target) || target.includes(value),
    );
  });
}

function chooseUser(users, skills, index) {
  const matches = users.filter((user) => userMatchesSkills(user, skills));
  const candidates = matches.length > 0 ? matches : users;
  return candidates[index % candidates.length];
}

function chooseDifferentUser(users, excludedIds, startIndex) {
  const excluded = new Set(excludedIds.map(idString));
  for (let offset = 0; offset < users.length; offset += 1) {
    const candidate = users[(startIndex + offset) % users.length];
    if (!excluded.has(idString(candidate._id))) {
      return candidate;
    }
  }
  throw new Error("Unable to select a distinct seeded demo user.");
}

async function getSeededUsers() {
  const count = await User.countDocuments({ seedTag: DEMO_USER_SEED_TAG });
  if (count !== DEMO_USER_COUNT) {
    throw new Error(
      `Community seeding requires exactly ${DEMO_USER_COUNT} existing demo users; found ${count}.`,
    );
  }

  const users = await User.find({
    seedTag: DEMO_USER_SEED_TAG,
    isEmailVerified: true,
    accountStatus: "active",
  })
    .select("+seedTag")
    .sort({ email: 1 })
    .lean();

  const emails = new Set(users.map((user) => user.email));
  if (users.length !== DEMO_USER_COUNT || emails.size !== DEMO_USER_COUNT) {
    throw new Error(
      "All 100 demo users must be verified, active, and have unique emails.",
    );
  }
  return users;
}

function getAttachmentId(type, key) {
  return stableObjectId(type, key);
}

function makeDocumentText(draft) {
  return [
    draft.title,
    "=".repeat(Math.min(draft.title.length, 72)),
    "",
    draft.description,
    "",
    draft.content,
    "",
    "These notes are fictional synthetic learning material created for the ConnectMinds demo dataset.",
    "",
  ].join("\n");
}

async function ensureDocumentUpload(draft, authorId, uploadDir) {
  const uploadId = getAttachmentId("upload", draft.key);
  const storedName = `${UPLOAD_PREFIX}${uploadId.toString()}.txt`;
  const originalName = draft.attachment.fileName;
  const content = Buffer.from(makeDocumentText(draft), "utf8");
  const filePath = path.join(uploadDir, storedName);
  const existing = await Upload.findById(uploadId).select("+seedTag").lean();

  if (existing) {
    if (
      existing.seedTag !== DEMO_COMMUNITY_SEED_TAG ||
      idString(existing.owner) !== idString(authorId) ||
      existing.storedName !== storedName ||
      existing.originalName !== originalName
    ) {
      throw new Error(`Seeded upload identity conflict for ${draft.key}.`);
    }
    const existingContent = await fs.readFile(filePath).catch(() => null);
    if (!existingContent || !existingContent.equals(content)) {
      throw new Error(`Seeded upload content is missing or changed for ${draft.key}.`);
    }
    return existing;
  }

  if (
    (await Upload.exists({ storedName })) ||
    (await fs.access(filePath).then(() => true).catch(() => false))
  ) {
    throw new Error(`Refusing to overwrite an unmarked upload for ${draft.key}.`);
  }

  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(filePath, content, { flag: "wx" });
  try {
    const upload = await Upload.create({
      _id: uploadId,
      seedTag: DEMO_COMMUNITY_SEED_TAG,
      owner: authorId,
      originalName,
      storedName,
      ext: ".txt",
      mimeType: "text/plain; charset=utf-8",
      kind: "document",
      size: content.length,
      visibility: "public",
    });
    return upload;
  } catch (error) {
    await fs.rm(filePath, { force: true });
    throw error;
  }
}

async function createPostAttachment(draft, authorId, uploadDir) {
  if (draft.attachment.kind !== "document") {
    return draft.attachment;
  }

  const upload = await ensureDocumentUpload(draft, authorId, uploadDir);
  return {
    ...draft.attachment,
    fileId: String(upload._id),
    fileName: upload.originalName,
    fileExt: upload.ext,
    fileSize: upload.size,
    mimeType: upload.mimeType,
    url: `/api/uploads/${upload._id}`,
  };
}

async function seedPosts(users, uploadDir) {
  const drafts = buildDemoPostDrafts();
  if (
    drafts.length !== 200 ||
    new Set(drafts.map((draft) => draft.key)).size !== 200 ||
    new Set(drafts.map((draft) => draft.title)).size !== 200
  ) {
    throw new Error("The generated contribution catalog must contain 200 unique posts.");
  }

  const postsByKey = new Map();
  for (let index = 0; index < drafts.length; index += 1) {
    const draft = drafts[index];
    const author = chooseUser(users, draft.authorSkills, index);
    const postId = stableObjectId("post", draft.key);
    const attachment = await createPostAttachment(draft, author._id, uploadDir);
    const payload = createPostSchema.parse({
      title: draft.title,
      description: draft.description,
      content: draft.content,
      attachments: [attachment],
      tags: draft.tags,
      visibility: "public",
      status: "active",
      postType: draft.postType,
    });

    const existing = await Post.findById(postId).select("+seedTag").lean();
    if (existing) {
      if (
        existing.seedTag !== DEMO_COMMUNITY_SEED_TAG ||
        idString(existing.author) !== idString(author._id) ||
        existing.title !== draft.title ||
        existing.content !== draft.content ||
        existing.status !== "active"
      ) {
        throw new Error(`Seeded post identity conflict for ${draft.key}.`);
      }
      postsByKey.set(draft.key, { ...existing, categoryKey: draft.categoryKey });
      continue;
    }

    const post = await createPost(author._id, payload, {
      _id: postId,
      seedTag: DEMO_COMMUNITY_SEED_TAG,
    });
    postsByKey.set(draft.key, { ...post.toObject(), categoryKey: draft.categoryKey });
  }

  const count = await Post.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG });
  if (count !== drafts.length) {
    throw new Error(`Expected 200 seeded posts, found ${count}.`);
  }
  return { drafts, posts: drafts.map((draft) => postsByKey.get(draft.key)) };
}

function buildFollowCandidates(users) {
  const pairs = [];
  for (let offset = 1; offset < users.length; offset += 1) {
    for (let index = 0; index < users.length; index += 1) {
      pairs.push({
        follower: users[index],
        following: users[(index + offset) % users.length],
      });
    }
  }
  return pairs;
}

async function seedFollows(users) {
  const existingTagged = await Follow.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
    .select("+seedTag follower following")
    .lean();
  if (existingTagged.length > FOLLOW_TARGET) {
    throw new Error(`Found more than ${FOLLOW_TARGET} tagged demo follow records.`);
  }

  const taggedPairs = new Set(
    existingTagged.map((follow) => `${idString(follow.follower)}:${idString(follow.following)}`),
  );
  let createdCount = existingTagged.length;
  for (const pair of buildFollowCandidates(users)) {
    if (createdCount >= FOLLOW_TARGET) break;
    const key = `${idString(pair.follower._id)}:${idString(pair.following._id)}`;
    if (taggedPairs.has(key)) continue;
    if (await Follow.exists({ follower: pair.follower._id, following: pair.following._id })) {
      continue;
    }

    await followUser(pair.follower._id, pair.following._id, {
      _id: stableObjectId("follow", key),
      seedTag: DEMO_COMMUNITY_SEED_TAG,
    });
    const tagged = await Follow.exists({
      follower: pair.follower._id,
      following: pair.following._id,
      seedTag: DEMO_COMMUNITY_SEED_TAG,
    });
    if (tagged) {
      taggedPairs.add(key);
      createdCount += 1;
    }
  }

  if (createdCount !== FOLLOW_TARGET) {
    throw new Error(`Could only create ${createdCount} of ${FOLLOW_TARGET} demo follows.`);
  }
  return createdCount;
}

function buildEngagementCandidates(posts, users, perPost) {
  const candidates = [];
  for (let postIndex = 0; postIndex < posts.length; postIndex += 1) {
    const post = posts[postIndex];
    const desired = perPost(postIndex);
    const chosen = new Set();
    for (let slot = 0; chosen.size < desired && slot < users.length; slot += 1) {
      const user = users[(postIndex * 17 + slot * 31 + 1) % users.length];
      const userId = idString(user._id);
      if (userId === idString(post.author) || chosen.has(userId)) continue;
      chosen.add(userId);
      candidates.push({ post, user });
    }
  }
  return candidates;
}

async function countSeededPostEngagement(field) {
  const posts = await Post.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
    .select(`+${field}`)
    .lean();
  return posts.reduce((sum, post) => sum + (post[field]?.length || 0), 0);
}

async function seedLikes(posts, users) {
  let seededCount = await countSeededPostEngagement("demoSeededLikes");
  const addLike = async (post, user) => {
    if (seededCount >= LIKE_TARGET) return;
    if ((post.likes || []).some((id) => idString(id) === idString(user._id))) return;
    const result = await addDemoSeedLike(post._id, user._id);
    if (!result.added) return;
    post.likes = [...(post.likes || []), user._id];
    seededCount += 1;
  };

  for (const { post, user } of buildEngagementCandidates(
    posts,
    users,
    (postIndex) => (postIndex < 50 ? 3 : 2),
  )) {
    if (seededCount >= LIKE_TARGET) break;
    await addLike(post, user);
  }

  for (let postIndex = 0; seededCount < LIKE_TARGET && postIndex < posts.length; postIndex += 1) {
    const post = posts[postIndex];
    for (let slot = 0; seededCount < LIKE_TARGET && slot < users.length; slot += 1) {
      const user = users[(postIndex * 17 + slot * 31 + 1) % users.length];
      if (idString(user._id) !== idString(post.author)) {
        await addLike(post, user);
      }
    }
  }
  if (seededCount !== LIKE_TARGET) {
    throw new Error(`Could only mark ${seededCount} of ${LIKE_TARGET} demo likes.`);
  }
  return seededCount;
}

async function seedSavedPosts(posts, users) {
  let seededCount = await countSeededPostEngagement("demoSeededSaves");
  const addSave = async (post, user) => {
    if (seededCount >= SAVE_TARGET) return;
    if ((post.saved || []).some((id) => idString(id) === idString(user._id))) return;
    const result = await addDemoSeedSave(post._id, user._id);
    if (!result.added) return;
    post.saved = [...(post.saved || []), user._id];
    seededCount += 1;
  };

  const candidates = buildEngagementCandidates(posts, users, () => 1);
  for (const { post, user } of candidates) {
    if (seededCount >= SAVE_TARGET) break;
    await addSave(post, user);
  }

  for (let postIndex = 0; seededCount < SAVE_TARGET && postIndex < posts.length; postIndex += 1) {
    const post = posts[postIndex];
    for (let slot = 0; seededCount < SAVE_TARGET && slot < users.length; slot += 1) {
      const user = users[(postIndex * 17 + slot * 31 + 1) % users.length];
      if (idString(user._id) !== idString(post.author)) {
        await addSave(post, user);
      }
    }
  }
  if (seededCount !== SAVE_TARGET) {
    throw new Error(`Could only mark ${seededCount} of ${SAVE_TARGET} saved posts.`);
  }
  return seededCount;
}

function buildRootComments(posts, users) {
  const roots = [];
  for (let postIndex = 0; postIndex < posts.length; postIndex += 1) {
    const post = posts[postIndex];
    const countForPost = postIndex < 20 ? 2 : 1;
    for (let ordinal = 0; ordinal < countForPost; ordinal += 1) {
      const author = chooseDifferentUser(
        users,
        [post.author],
        postIndex * 13 + ordinal * 19 + 5,
      );
      const draftKey = `${post.categoryKey}-${String(postIndex + 1).padStart(3, "0")}`;
      const content =
        ordinal === 0
          ? `The reminder to test the edge cases around this topic is useful. I would also record the assumption that most affects ${post.title.toLowerCase()}.`
          : `A small reproducible example would make the trade-off clearer. How would you verify the failure path before applying this approach to a larger project?`;
      roots.push({
        key: `root-${draftKey}-${ordinal + 1}`,
        post,
        author,
        content,
      });
    }
  }
  return roots;
}

async function seedComments(posts, users) {
  const roots = buildRootComments(posts, users);
  const seededRoots = [];
  for (const root of roots) {
    const commentId = stableObjectId("comment", root.key);
    const existing = await Comment.findById(commentId).select("+seedTag").lean();
    if (existing) {
      if (
        existing.seedTag !== DEMO_COMMUNITY_SEED_TAG ||
        idString(existing.post) !== idString(root.post._id) ||
        idString(existing.author) !== idString(root.author._id) ||
        existing.content !== root.content
      ) {
        throw new Error(`Seeded comment identity conflict for ${root.key}.`);
      }
      seededRoots.push({ ...root, _id: commentId });
      continue;
    }

    await createComment(
      root.post._id,
      root.author._id,
      createCommentSchema.parse({ content: root.content }).content,
      {
        _id: commentId,
        seedTag: DEMO_COMMUNITY_SEED_TAG,
      },
    );
    seededRoots.push({ ...root, _id: commentId });
  }

  for (let index = 0; index < 40; index += 1) {
    const root = seededRoots[index];
    const author = chooseDifferentUser(
      users,
      [root.post.author, root.author._id],
      index * 23 + 11,
    );
    const key = `reply-${root.key}`;
    const commentId = stableObjectId("comment", key);
    const content = `I would add a focused regression case for ${root.post.title.toLowerCase()} and keep the result alongside the assumptions, so the next change is easy to review.`;
    const existing = await Comment.findById(commentId).select("+seedTag").lean();
    if (existing) {
      if (
        existing.seedTag !== DEMO_COMMUNITY_SEED_TAG ||
        idString(existing.post) !== idString(root.post._id) ||
        idString(existing.parentComment) !== idString(root._id) ||
        idString(existing.author) !== idString(author._id) ||
        existing.content !== content
      ) {
        throw new Error(`Seeded reply identity conflict for ${key}.`);
      }
      continue;
    }
    await replyToComment(root.post._id, root._id, author._id, createCommentSchema.parse({ content }).content, {
      _id: commentId,
      seedTag: DEMO_COMMUNITY_SEED_TAG,
    });
  }

  const total = await Comment.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG });
  if (total !== COMMENT_TARGET) {
    throw new Error(`Expected ${COMMENT_TARGET} seeded comments and replies, found ${total}.`);
  }
  return total;
}

function circleSlug(key) {
  return `cm-demo-${key}`;
}

async function ensureCircle(circleDefinition, users, index) {
  const creator = chooseUser(users, circleDefinition.skills, index);
  const circleId = stableObjectId("circle", circleDefinition.key);
  let circle = await Circle.findById(circleId)
    .select("+seedTag +members.seedTag +discussions.seedTag +discussions.replies.seedTag")
    .lean();

  if (circle) {
    if (
      circle.seedTag !== DEMO_COMMUNITY_SEED_TAG ||
      idString(circle.creator) !== idString(creator._id) ||
      circle.name !== circleDefinition.name
    ) {
      throw new Error(`Seeded Circle identity conflict for ${circleDefinition.key}.`);
    }
  } else {
    await createCircle(
      creator._id,
      createCircleSchema.parse({
        name: circleDefinition.name,
        description: circleDefinition.description,
        category: circleDefinition.category,
        skills: circleDefinition.skills,
        interests: circleDefinition.interests,
        goals: circleDefinition.goals,
        visibility: circleDefinition.visibility,
      }),
      {
        _id: circleId,
        slug: circleSlug(circleDefinition.key),
        seedTag: DEMO_COMMUNITY_SEED_TAG,
      },
    );
    circle = await Circle.findById(circleId)
      .select("+seedTag +members.seedTag +discussions.seedTag +discussions.replies.seedTag")
      .lean();
  }

  if (circleDefinition.visibility === "public") {
    const markedMembers = (circle.members || []).filter(
      (member) => member.seedTag === DEMO_COMMUNITY_SEED_TAG && idString(member.user) !== idString(creator._id),
    );
    const eligible = users
      .filter((user) => idString(user._id) !== idString(creator._id))
      .filter((user) => userMatchesSkills(user, circleDefinition.skills))
      .sort((left, right) => left.email.localeCompare(right.email));

    for (const candidate of eligible) {
      if (markedMembers.length >= 7) break;
      const alreadyMember = (circle.members || []).some(
        (member) => idString(member.user) === idString(candidate._id),
      );
      if (alreadyMember) continue;
      await joinCircle(circleId, candidate._id, { seedTag: DEMO_COMMUNITY_SEED_TAG });
      markedMembers.push({ user: candidate._id, seedTag: DEMO_COMMUNITY_SEED_TAG });
      circle.members.push({
        user: candidate._id,
        role: "member",
        seedTag: DEMO_COMMUNITY_SEED_TAG,
      });
    }

    if (markedMembers.length < 7) {
      throw new Error(`Could not seed seven members for ${circleDefinition.name}.`);
    }
  }

  return {
    circleId,
    creator,
    members: circle.members || [],
    definition: circleDefinition,
  };
}

async function ensureCircleActivity(circleInfo, users, circleIndex) {
  const { circleId, definition } = circleInfo;
  for (let index = 0; index < CIRCLE_DISCUSSIONS_PER_CIRCLE; index += 1) {
    const key = `${definition.key}-discussion-${index + 1}`;
    const discussionId = stableObjectId("circle-discussion", key);
    const title = `${definition.category} practice prompt ${index + 1}`;
    const content = `Share a recent learning question about ${definition.skills[index % definition.skills.length]}. Include the constraint you faced, how you checked your assumptions, and one result that would change your approach.`;
    let circle = await Circle.findById(circleId)
      .select("+seedTag +members.seedTag +discussions.seedTag +discussions.replies.seedTag")
      .lean();
    let discussion = (circle.discussions || []).find(
      (entry) => idString(entry._id) === idString(discussionId),
    );
    if (discussion) {
      if (
        discussion.seedTag !== DEMO_COMMUNITY_SEED_TAG ||
        discussion.title !== title ||
        discussion.content !== content
      ) {
        throw new Error(`Seeded discussion identity conflict for ${key}.`);
      }
    } else {
      const members = circle.members || [];
      const authorEntry = members[(circleIndex + index) % members.length];
      const authorId = authorEntry.user?._id || authorEntry.user;
      await addCircleDiscussion(
        circleId,
        authorId,
        discussionSchema.parse({
          title,
          content,
          tags: [definition.category, definition.skills[0]],
        }),
        { _id: discussionId, seedTag: DEMO_COMMUNITY_SEED_TAG },
      );
    }

    if (definition.visibility === "private") continue;
    circle = await Circle.findById(circleId)
      .select("+seedTag +members.seedTag +discussions.seedTag +discussions.replies.seedTag")
      .lean();
    discussion = (circle.discussions || []).find(
      (entry) => idString(entry._id) === idString(discussionId),
    );
    const members = circle.members || [];
    for (let replyIndex = 0; replyIndex < REPLIES_PER_PUBLIC_DISCUSSION; replyIndex += 1) {
      const replyKey = `${key}-reply-${replyIndex + 1}`;
      const replyId = stableObjectId("circle-reply", replyKey);
      const authorEntry = members[(circleIndex + index + replyIndex + 1) % members.length];
      const authorId = authorEntry.user?._id || authorEntry.user;
      const replyContent = `A useful next check is to try ${definition.skills[(replyIndex + 1) % definition.skills.length]} with one explicit edge case and share what changed.`;
      const existing = (discussion.replies || []).find(
        (reply) => idString(reply._id) === idString(replyId),
      );
      if (existing) {
        if (
          existing.seedTag !== DEMO_COMMUNITY_SEED_TAG ||
          idString(existing.author) !== idString(authorId) ||
          existing.content !== replyContent
        ) {
          throw new Error(`Seeded Circle reply identity conflict for ${replyKey}.`);
        }
        continue;
      }
      await addDiscussionReply(
        circleId,
        discussionId,
        authorId,
        replySchema.parse({ content: replyContent }).content,
        { _id: replyId, seedTag: DEMO_COMMUNITY_SEED_TAG },
      );
      discussion.replies.push({ _id: replyId, author: authorId, content: replyContent });
    }
  }
}

async function seedCircles(users) {
  const definitions = buildDemoCircles();
  if (definitions.length !== 20 || new Set(definitions.map((circle) => circle.name)).size !== 20) {
    throw new Error("The Circle catalog must contain 20 unique entries.");
  }

  for (let index = 0; index < definitions.length; index += 1) {
    const circle = await ensureCircle(definitions[index], users, index);
    await ensureCircleActivity(circle, users, index);
  }
  return Circle.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG });
}

async function seedCompetitions(users) {
  const definitions = buildDemoCompetitions();
  if (definitions.length !== 10 || new Set(definitions.map((item) => item.title)).size !== 10) {
    throw new Error("The competition catalog must contain 10 unique entries.");
  }

  for (let index = 0; index < definitions.length; index += 1) {
    const definition = definitions[index];
    const creator = chooseUser(users, definition.topics, index * 7);
    const competitionId = stableObjectId("competition", definition.title);
    const existing = await Competition.findById(competitionId).select("+seedTag").lean();
    if (existing) {
      if (
        existing.seedTag !== DEMO_COMMUNITY_SEED_TAG ||
        idString(existing.creator) !== idString(creator._id) ||
        existing.title !== definition.title ||
        existing.type !== definition.type
      ) {
        throw new Error(`Seeded competition identity conflict for "${definition.title}".`);
      }
      continue;
    }
    const payload = createCompetitionSchema.parse({
      ...definition,
      startsAt: definition.startsAt.toISOString(),
      endsAt: definition.endsAt.toISOString(),
    });
    await createCompetition(creator._id, payload, {
      _id: competitionId,
      seedTag: DEMO_COMMUNITY_SEED_TAG,
    });
  }

  return Competition.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG });
}

async function getSeededPostCategoryCounts() {
  const posts = await Post.find({ seedTag: DEMO_COMMUNITY_SEED_TAG }).select("tags").lean();
  const categories = {};
  for (const post of posts) {
    const tag = post.tags?.[0] || "Uncategorized";
    categories[tag] = (categories[tag] || 0) + 1;
  }
  return categories;
}

export async function seedDemoCommunity({ uploadDir = UPLOAD_DIR } = {}) {
  const users = await getSeededUsers();
  const { posts, drafts } = await seedPosts(users, uploadDir);
  const follows = await seedFollows(users);
  const likes = await seedLikes(posts, users);
  const saved = await seedSavedPosts(posts, users);
  await seedComments(posts, users);
  const circles = await seedCircles(users);
  const competitions = await seedCompetitions(users);

  const [followCount, commentDocs, circleDocs, competitionDocs, uploads] = await Promise.all([
    Follow.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG }),
    Comment.find({ seedTag: DEMO_COMMUNITY_SEED_TAG }).select("+seedTag parentComment").lean(),
    Circle.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
      .select("+seedTag +members.seedTag +discussions.seedTag +discussions.replies.seedTag")
      .lean(),
    Competition.find({ seedTag: DEMO_COMMUNITY_SEED_TAG }).select("+seedTag type").lean(),
    Upload.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG }),
  ]);
  const postCount = await Post.countDocuments({ seedTag: DEMO_COMMUNITY_SEED_TAG });
  const postDocs = await Post.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
    .select("+seedTag likes saved")
    .lean();
  const totalLikes = postDocs.reduce((sum, post) => sum + (post.likes?.length || 0), 0);
  const totalSaved = postDocs.reduce((sum, post) => sum + (post.saved?.length || 0), 0);
  const totalMembers = circleDocs.reduce((sum, circle) => sum + (circle.members?.length || 0), 0);
  const totalDiscussions = circleDocs.reduce(
    (sum, circle) =>
      sum +
      (circle.discussions || []).filter(
        (discussion) => discussion.seedTag === DEMO_COMMUNITY_SEED_TAG,
      ).length,
    0,
  );
  const totalDiscussionReplies = circleDocs.reduce(
    (sum, circle) =>
      sum +
      (circle.discussions || []).reduce(
        (replySum, discussion) =>
          replySum +
          (discussion.replies || []).filter(
            (reply) => reply.seedTag === DEMO_COMMUNITY_SEED_TAG,
          ).length,
        0,
      ),
    0,
  );
  const comments = commentDocs.length;
  const replies = commentDocs.filter((comment) => comment.parentComment).length;

  const results = {
    posts: postCount,
    postsByCategory: await getSeededPostCategoryCounts(),
    follows: followCount,
    likes,
    savedPosts: saved,
    totalLikes,
    totalSaved,
    comments,
    replies,
    circles,
    circleMemberships: totalMembers,
    circleDiscussions: totalDiscussions,
    circleDiscussionReplies: totalDiscussionReplies,
    competitions,
    quizCompetitions: competitionDocs.filter((item) => item.type === "quiz").length,
    codingCompetitions: competitionDocs.filter((item) => item.type === "coding").length,
    uploads,
  };

  const expectedCategoryCounts = {
    "AI/ML": 40,
    "Web Development": 40,
    "Data Science": 30,
    "Cloud/DevOps": 25,
    Cybersecurity: 20,
    "Programming/DSA": 25,
    "UI/UX": 12,
    Mobile: 4,
    Databases: 4,
  };
  if (
    drafts.length !== 200 ||
    postCount !== 200 ||
    follows !== 600 ||
    likes !== LIKE_TARGET ||
    saved !== SAVE_TARGET ||
    comments !== COMMENT_TARGET ||
    replies !== 40 ||
    circles !== 20 ||
    competitions !== 10 ||
    Object.entries(expectedCategoryCounts).some(
      ([tag, expected]) => results.postsByCategory[tag] !== expected,
    )
  ) {
    throw new Error("Community seed verification failed; inspect generated totals before retrying.");
  }

  return results;
}

async function cleanupTaggedComments() {
  const comments = await Comment.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
    .select("+seedTag")
    .lean();
  let deletedCount = 0;
  let retainedCount = 0;
  for (const comment of comments) {
    const hasUnseededReplies = await Comment.exists({
      parentComment: comment._id,
      seedTag: { $ne: DEMO_COMMUNITY_SEED_TAG },
    });
    if (hasUnseededReplies) {
      await Comment.updateOne(
        { _id: comment._id, seedTag: DEMO_COMMUNITY_SEED_TAG },
        { $unset: { seedTag: 1 } },
      );
      retainedCount += 1;
    } else {
      const result = await Comment.deleteOne({
        _id: comment._id,
        seedTag: DEMO_COMMUNITY_SEED_TAG,
      });
      deletedCount += result.deletedCount || 0;
    }
  }
  return { deletedCount, retainedCount };
}

async function cleanupTaggedPosts() {
  const posts = await Post.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
    .select("+seedTag +demoSeededLikes +demoSeededSaves likes saved reactions")
    .lean();
  const retainedPostIds = new Set();
  let deletedCount = 0;

  for (const post of posts) {
    const unseededComments = await Comment.exists({
      post: post._id,
      seedTag: { $ne: DEMO_COMMUNITY_SEED_TAG },
    });
    const seededLikes = new Set((post.demoSeededLikes || []).map(idString));
    const seededSaves = new Set((post.demoSeededSaves || []).map(idString));
    const hasUnseededEngagement =
      (post.likes || []).some((userId) => !seededLikes.has(idString(userId))) ||
      (post.saved || []).some((userId) => !seededSaves.has(idString(userId))) ||
      (post.reactions?.insightful || []).length > 0 ||
      (post.reactions?.helpful || []).length > 0 ||
      (post.reactions?.inspiring || []).length > 0;

    if (unseededComments || hasUnseededEngagement) {
      retainedPostIds.add(idString(post._id));
      const update = {
        $unset: {
          seedTag: 1,
          demoSeededLikes: 1,
          demoSeededSaves: 1,
        },
      };
      if (post.demoSeededLikes?.length || post.demoSeededSaves?.length) {
        update.$pullAll = {
          likes: post.demoSeededLikes || [],
          saved: post.demoSeededSaves || [],
        };
      }
      await Post.updateOne(
        { _id: post._id, seedTag: DEMO_COMMUNITY_SEED_TAG },
        update,
      );
      const commentsCount = await Comment.countDocuments({
        post: post._id,
        status: "active",
      });
      await Post.updateOne({ _id: post._id }, { $set: { commentsCount } });
    } else {
      const result = await Post.deleteOne({
        _id: post._id,
        seedTag: DEMO_COMMUNITY_SEED_TAG,
      });
      deletedCount += result.deletedCount || 0;
    }
  }
  return { deletedCount, retainedPostIds };
}

async function cleanupTaggedCircles() {
  const circles = await Circle.find({ seedTag: DEMO_COMMUNITY_SEED_TAG }).select(
    "+seedTag +members.seedTag +discussions.seedTag +discussions.replies.seedTag",
  );
  let deletedCount = 0;
  let retainedCount = 0;
  let deletedDiscussions = 0;
  let deletedReplies = 0;

  for (const circle of circles) {
    const remainingDiscussions = [];
    for (const discussion of circle.discussions) {
      const unseededReplies = discussion.replies.filter(
        (reply) => reply.seedTag !== DEMO_COMMUNITY_SEED_TAG,
      );
      deletedReplies += discussion.replies.length - unseededReplies.length;
      if (
        discussion.seedTag === DEMO_COMMUNITY_SEED_TAG &&
        unseededReplies.length === 0
      ) {
        deletedDiscussions += 1;
        continue;
      }
      discussion.replies = unseededReplies;
      if (discussion.seedTag === DEMO_COMMUNITY_SEED_TAG) {
        discussion.seedTag = undefined;
      }
      remainingDiscussions.push(discussion);
    }
    circle.discussions = remainingDiscussions;

    const hasUnseededMembers = circle.members.some(
      (member) => member.seedTag !== DEMO_COMMUNITY_SEED_TAG,
    );
    const hasUnseededContent =
      hasUnseededMembers || circle.discussions.length > 0 || circle.projects.length > 0;

    if (hasUnseededContent) {
      for (const member of circle.members) member.seedTag = undefined;
      circle.seedTag = undefined;
      await circle.save();
      retainedCount += 1;
    } else {
      const result = await Circle.deleteOne({
        _id: circle._id,
        seedTag: DEMO_COMMUNITY_SEED_TAG,
      });
      deletedCount += result.deletedCount || 0;
    }
  }
  return { deletedCount, retainedCount, deletedDiscussions, deletedReplies };
}

async function cleanupTaggedCompetitions() {
  const competitions = await Competition.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
    .select("+seedTag participants creator")
    .lean();
  let deletedCount = 0;
  let retainedCount = 0;
  for (const competition of competitions) {
    const hasAttempts = await CompetitionAttempt.exists({
      competition: competition._id,
    });
    const hasOtherParticipants = (competition.participants || []).some(
      (participant) => idString(participant) !== idString(competition.creator),
    );
    if (hasAttempts || hasOtherParticipants) {
      await Competition.updateOne(
        { _id: competition._id, seedTag: DEMO_COMMUNITY_SEED_TAG },
        { $unset: { seedTag: 1 } },
      );
      retainedCount += 1;
      continue;
    }
    const result = await Competition.deleteOne({
      _id: competition._id,
      seedTag: DEMO_COMMUNITY_SEED_TAG,
    });
    deletedCount += result.deletedCount || 0;
  }
  return { deletedCount, retainedCount };
}

async function cleanupTaggedUploads(retainedPostIds, uploadDir) {
  const uploads = await Upload.find({ seedTag: DEMO_COMMUNITY_SEED_TAG })
    .select("+seedTag storedName postId")
    .lean();
  const unsafe = uploads.find(
    (upload) =>
      path.basename(upload.storedName) !== upload.storedName ||
      !upload.storedName.startsWith(UPLOAD_PREFIX),
  );
  if (unsafe) {
    throw new Error("Refusing to remove a tagged upload with an unexpected stored filename.");
  }

  let deletedCount = 0;
  let retainedCount = 0;
  for (const upload of uploads) {
    if (upload.postId && retainedPostIds.has(idString(upload.postId))) {
      await Upload.updateOne(
        { _id: upload._id, seedTag: DEMO_COMMUNITY_SEED_TAG },
        { $unset: { seedTag: 1 } },
      );
      retainedCount += 1;
      continue;
    }
    await fs.rm(path.join(uploadDir, upload.storedName), { force: true });
    const result = await Upload.deleteOne({
      _id: upload._id,
      seedTag: DEMO_COMMUNITY_SEED_TAG,
    });
    deletedCount += result.deletedCount || 0;
  }
  return { deletedCount, retainedCount };
}

export async function cleanupDemoCommunity({ uploadDir = UPLOAD_DIR } = {}) {
  const comments = await cleanupTaggedComments();
  const followResult = await Follow.deleteMany({ seedTag: DEMO_COMMUNITY_SEED_TAG });
  const posts = await cleanupTaggedPosts();
  const circles = await cleanupTaggedCircles();
  const competitions = await cleanupTaggedCompetitions();
  const uploads = await cleanupTaggedUploads(posts.retainedPostIds, uploadDir);

  return {
    commentsDeleted: comments.deletedCount,
    commentsRetainedForReplies: comments.retainedCount,
    followsDeleted: followResult.deletedCount || 0,
    postsDeleted: posts.deletedCount,
    postsRetainedForUserActivity: posts.retainedPostIds.size,
    circlesDeleted: circles.deletedCount,
    circlesRetainedForUserActivity: circles.retainedCount,
    circleDiscussionsDeleted: circles.deletedDiscussions,
    circleRepliesDeleted: circles.deletedReplies,
    competitionsDeleted: competitions.deletedCount,
    competitionsRetainedForParticipants: competitions.retainedCount,
    uploadsDeleted: uploads.deletedCount,
    uploadsRetainedWithPosts: uploads.retainedCount,
  };
}
