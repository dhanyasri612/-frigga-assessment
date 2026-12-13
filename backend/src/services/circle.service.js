import crypto from "crypto";
import mongoose from "mongoose";
import Circle from "../models/Circle.js";
import User from "../models/User.js";
import Post from "../models/Post.js";
import ApiError from "../utils/ApiError.js";
import { getPostAccessFilter } from "../utils/postAccess.js";

function normalizeList(arr = []) {
  return [...new Set(arr.map((s) => String(s || "").trim()).filter(Boolean))];
}

function slugify(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = crypto.randomBytes(2).toString("hex");
  return `${base || "circle"}-${suffix}`;
}

function findCircleForMutation(circleId) {
  return Circle.findById(circleId).select(
    "+seedTag +members.seedTag +discussions.seedTag +discussions.replies.seedTag",
  );
}

export function computeCircleMatch(circle, userProfile = {}) {
  const userSkills = (userProfile.skills || []).map((s) => s.toLowerCase());
  const userInterests = (userProfile.interests || []).map((s) => s.toLowerCase());
  const userGoals = (userProfile.learningGoals || []).map((s) => s.toLowerCase());

  const matchedSkills = (circle.skills || []).filter((s) =>
    userSkills.some((us) => us === s.toLowerCase() || us.includes(s.toLowerCase()) || s.toLowerCase().includes(us)),
  );
  const matchedInterests = (circle.interests || []).filter((i) =>
    userInterests.some((ui) => ui === i.toLowerCase() || ui.includes(i.toLowerCase()) || i.toLowerCase().includes(ui)),
  );
  const matchedGoals = (circle.goals || []).filter((g) =>
    userGoals.some((ug) => ug.includes(g.toLowerCase()) || g.toLowerCase().includes(ug)),
  );

  const totalCircleSignals =
    (circle.skills?.length || 0) + (circle.interests?.length || 0) + (circle.goals?.length || 0);
  const totalMatches = matchedSkills.length + matchedInterests.length + matchedGoals.length;

  const matchScore =
    totalCircleSignals > 0
      ? Math.min(100, Math.round((totalMatches / Math.min(totalCircleSignals, 6)) * 100))
      : 0;

  const parts = [];
  if (matchedSkills.length > 0) parts.push(`${matchedSkills.length} skill${matchedSkills.length > 1 ? "s" : ""} (${matchedSkills.slice(0, 3).join(", ")})`);
  if (matchedInterests.length > 0) parts.push(`${matchedInterests.length} interest${matchedInterests.length > 1 ? "s" : ""}`);
  if (matchedGoals.length > 0) parts.push(`${matchedGoals.length} learning goal${matchedGoals.length > 1 ? "s" : ""}`);

  return {
    matchScore,
    matchedSkills,
    matchedInterests,
    matchedGoals,
    matchReason: parts.length > 0 ? `Matches your ${parts.join(" & ")}` : "Explore new skills",
  };
}

export async function createCircle(userId, payload, seedOptions = {}) {
  const name = payload.name.trim();
  const circle = await Circle.create({
    ...(seedOptions._id ? { _id: seedOptions._id } : {}),
    ...(seedOptions.seedTag ? { seedTag: seedOptions.seedTag } : {}),
    creator: userId,
    name,
    slug: seedOptions.slug || slugify(name),
    description: (payload.description || "").trim(),
    category: (payload.category || "General").trim(),
    skills: normalizeList(payload.skills).slice(0, 12),
    interests: normalizeList(payload.interests).slice(0, 12),
    goals: normalizeList(payload.goals).slice(0, 8),
    visibility: payload.visibility === "private" ? "private" : "public",
    members: [
      {
        user: userId,
        role: "owner",
        joinedAt: new Date(),
        ...(seedOptions.seedTag ? { seedTag: seedOptions.seedTag } : {}),
      },
    ],
  });

  await circle.populate("creator", "name profile.avatar");
  return circle;
}

export async function listCircles(userId, { search, category, mine, page = 1, limit = 16 } = {}) {
  const skip = (page - 1) * limit;
  const user = await User.findById(userId).select("profile").lean();

  const filter = {};
  if (mine === "true") {
    filter["members.user"] = userId;
  } else {
    filter.$or = [{ visibility: "public" }, { "members.user": userId }];
  }

  if (category && category !== "All") {
    filter.category = category;
  }

  if (search) {
    const regex = { $regex: search, $options: "i" };
    filter.$and = [
      {
        $or: [
          { name: regex },
          { description: regex },
          { skills: regex },
          { interests: regex },
          { category: regex },
        ],
      },
    ];
  }

  const [circles, total] = await Promise.all([
    Circle.find(filter)
      .populate("creator", "name profile.avatar")
      .select("-discussions -projects")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Circle.countDocuments(filter),
  ]);

  const enriched = circles.map((c) => {
    const match = computeCircleMatch(c, user?.profile || {});
    const isMember = (c.members || []).some((m) => String(m.user) === String(userId));
    return {
      ...c,
      memberCount: c.members?.length || 0,
      isMember,
      ...match,
      members: undefined,
    };
  });

  // Sort recommended / non-member circles higher when not filtering by mine
  if (mine !== "true") {
    enriched.sort((a, b) => b.matchScore - a.matchScore || b.memberCount - a.memberCount);
  }

  return {
    circles: enriched,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      total,
    },
  };
}

export async function getCircleById(circleId, userId) {
  if (!mongoose.Types.ObjectId.isValid(circleId)) {
    throw new ApiError(400, "Invalid circle ID.");
  }

  const [circle, user] = await Promise.all([
    Circle.findById(circleId)
      .populate("creator", "name profile.avatar profile.bio")
      .populate("members.user", "name profile.avatar profile.bio profile.skills")
      .populate("discussions.author", "name profile.avatar")
      .populate("discussions.replies.author", "name profile.avatar")
      .populate("projects.owner", "name profile.avatar")
      .lean(),
    User.findById(userId).select("profile").lean(),
  ]);

  if (!circle) {
    throw new ApiError(404, "Circle not found.");
  }

  const memberEntry = (circle.members || []).find(
    (m) => String(m.user?._id || m.user) === String(userId),
  );
  const isMember = Boolean(memberEntry);

  if (circle.visibility === "private" && !isMember) {
    throw new ApiError(403, "You must be a member to view this private circle.");
  }

  const accessFilter = await getPostAccessFilter(userId);
  const circlePosts = await Post.find({
    $and: [{ circle: circleId, status: "active" }, accessFilter],
  })
    .populate("author", "name profile.avatar profile.bio profile.skills")
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  const match = computeCircleMatch(circle, user?.profile || {});

  return {
    ...circle,
    memberCount: circle.members?.length || 0,
    isMember,
    myRole: memberEntry?.role || null,
    ...match,
    posts: circlePosts,
  };
}

export async function listCircleInvitations(userId, page = 1, limit = 20) {
  const filter = {
    invitations: { $elemMatch: { user: userId, status: "pending" } },
  };
  const [circles, total] = await Promise.all([
    Circle.find(filter)
      .select("name slug description category invitations")
      .populate("invitations.invitedBy", "name profile.avatar")
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Circle.countDocuments(filter),
  ]);

  return {
    invitations: circles
      .map((circle) => {
        const invitation = circle.invitations.find(
          (item) =>
            String(item.user) === String(userId) && item.status === "pending",
        );
        if (!invitation) return null;
        return {
          _id: invitation._id,
          circle: {
            _id: circle._id,
            name: circle.name,
            slug: circle.slug,
            description: circle.description,
            category: circle.category,
          },
          invitedBy: invitation.invitedBy,
          invitedAt: invitation.invitedAt,
        };
      })
      .filter(Boolean),
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      total,
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}

export async function inviteCircleMember(circleId, actorId, email) {
  if (!mongoose.Types.ObjectId.isValid(circleId)) {
    throw new ApiError(400, "Invalid circle ID.");
  }
  const circle = await findCircleForMutation(circleId);
  if (!circle) throw new ApiError(404, "Circle not found.");
  if (circle.visibility !== "private") {
    throw new ApiError(400, "Invitations are only used for private Circles.");
  }
  const actor = circle.members.find(
    (member) => String(member.user) === String(actorId),
  );
  if (!actor || !["owner", "moderator"].includes(actor.role)) {
    throw new ApiError(403, "Only Circle owners and moderators can invite members.");
  }

  const invitee = await User.findOne({
    email: email.trim().toLowerCase(),
    isEmailVerified: true,
    accountStatus: "active",
  }).select("_id");
  if (!invitee) throw new ApiError(404, "No active verified account uses that email.");
  if (String(invitee._id) === String(actorId)) {
    throw new ApiError(400, "You cannot invite yourself.");
  }
  if (circle.members.some((member) => String(member.user) === String(invitee._id))) {
    throw new ApiError(409, "This user is already a Circle member.");
  }

  const previousInvitation = circle.invitations.find(
    (invitation) => String(invitation.user) === String(invitee._id),
  );
  if (previousInvitation && previousInvitation.status !== "declined") {
    throw new ApiError(409, "This user already has an invitation.");
  }

  const invitation = {
    user: invitee._id,
    invitedBy: actorId,
    status: "pending",
    invitedAt: new Date(),
    respondedAt: null,
  };

  const result = previousInvitation
    ? await Circle.updateOne(
        {
          _id: circleId,
          invitations: {
            $elemMatch: {
              _id: previousInvitation._id,
              user: invitee._id,
              status: "declined",
            },
          },
        },
        {
          $set: {
            "invitations.$.invitedBy": actorId,
            "invitations.$.status": "pending",
            "invitations.$.invitedAt": invitation.invitedAt,
            "invitations.$.respondedAt": null,
          },
        },
      )
    : await Circle.updateOne(
        { _id: circleId, "invitations.user": { $ne: invitee._id } },
        { $push: { invitations: invitation } },
      );

  if (result.matchedCount !== 1) {
    throw new ApiError(409, "This user already has an invitation.");
  }
  return { invited: true };
}

export async function respondToCircleInvitation(circleId, userId, decision) {
  if (!mongoose.Types.ObjectId.isValid(circleId)) {
    throw new ApiError(400, "Invalid circle ID.");
  }
  if (!["accept", "decline"].includes(decision)) {
    throw new ApiError(400, "Invitation response must be accept or decline.");
  }

  const invitationFilter = {
    _id: circleId,
    invitations: {
      $elemMatch: { user: userId, status: "pending" },
    },
  };
  const update =
    decision === "accept"
      ? {
          $set: {
            "invitations.$.status": "accepted",
            "invitations.$.respondedAt": new Date(),
          },
          $push: {
            members: { user: userId, role: "member", joinedAt: new Date() },
          },
        }
      : {
          $set: {
            "invitations.$.status": "declined",
            "invitations.$.respondedAt": new Date(),
          },
        };
  if (decision === "accept") {
    invitationFilter["members.user"] = { $ne: userId };
  }

  const result = await Circle.updateOne(invitationFilter, update);
  if (result.modifiedCount === 1) {
    return { accepted: decision === "accept" };
  }

  const circle = await Circle.findById(circleId).select("members invitations").lean();
  if (!circle) throw new ApiError(404, "Circle not found.");
  if (circle.members.some((member) => String(member.user) === String(userId))) {
    return { accepted: decision === "accept", alreadyMember: true };
  }
  throw new ApiError(404, "Pending invitation not found.");
}

export async function joinCircle(circleId, userId, seedOptions = {}) {
  if (!mongoose.Types.ObjectId.isValid(circleId)) {
    throw new ApiError(400, "Invalid circle ID.");
  }

  const circle = await findCircleForMutation(circleId);
  if (!circle) throw new ApiError(404, "Circle not found.");

  const already = circle.members.some((m) => String(m.user) === String(userId));
  if (circle.visibility === "private" && !already) {
    throw new ApiError(403, "Direct joining is disabled for private Circles.");
  }

  if (!already) {
    circle.members.push({
      user: userId,
      role: "member",
      joinedAt: new Date(),
      ...(seedOptions.seedTag ? { seedTag: seedOptions.seedTag } : {}),
    });
    await circle.save();
  }

  return { joined: true, memberCount: circle.members.length };
}

export async function leaveCircle(circleId, userId) {
  if (!mongoose.Types.ObjectId.isValid(circleId)) {
    throw new ApiError(400, "Invalid circle ID.");
  }

  const circle = await findCircleForMutation(circleId);
  if (!circle) throw new ApiError(404, "Circle not found.");

  const entry = circle.members.find((m) => String(m.user) === String(userId));
  if (!entry) throw new ApiError(400, "You are not a member of this circle.");
  if (entry.role === "owner" && circle.members.length > 1) {
    throw new ApiError(400, "Circle owner cannot leave while other members are present.");
  }

  circle.members = circle.members.filter((m) => String(m.user) !== String(userId));
  await circle.save();
  return { left: true, memberCount: circle.members.length };
}

export async function addCircleDiscussion(circleId, userId, payload, seedOptions = {}) {
  if (!mongoose.Types.ObjectId.isValid(circleId)) {
    throw new ApiError(400, "Invalid circle ID.");
  }

  const circle = await findCircleForMutation(circleId);
  if (!circle) throw new ApiError(404, "Circle not found.");

  const isMember = circle.members.some((m) => String(m.user) === String(userId));
  if (!isMember) {
    throw new ApiError(403, "Join this circle to start a discussion.");
  }

  circle.discussions.unshift({
    ...(seedOptions._id ? { _id: seedOptions._id } : {}),
    author: userId,
    title: payload.title.trim(),
    content: payload.content.trim(),
    tags: normalizeList(payload.tags).slice(0, 5),
    ...(seedOptions.seedTag ? { seedTag: seedOptions.seedTag } : {}),
  });
  await circle.save();

  const updated = await Circle.findById(circleId)
    .populate("discussions.author", "name profile.avatar")
    .lean();

  return updated.discussions[0];
}

export async function addDiscussionReply(
  circleId,
  discussionId,
  userId,
  content,
  seedOptions = {},
) {
  if (!mongoose.Types.ObjectId.isValid(circleId)) {
    throw new ApiError(400, "Invalid circle ID.");
  }

  const circle = await findCircleForMutation(circleId);
  if (!circle) throw new ApiError(404, "Circle not found.");

  const isMember = circle.members.some((m) => String(m.user) === String(userId));
  if (!isMember) {
    throw new ApiError(403, "Join this circle to reply.");
  }

  const discussion = circle.discussions.id(discussionId);
  if (!discussion) throw new ApiError(404, "Discussion not found.");

  discussion.replies.push({
    ...(seedOptions._id ? { _id: seedOptions._id } : {}),
    author: userId,
    content: content.trim(),
    ...(seedOptions.seedTag ? { seedTag: seedOptions.seedTag } : {}),
  });
  await circle.save();

  const updated = await Circle.findById(circleId)
    .populate("discussions.replies.author", "name profile.avatar")
    .lean();
  const updatedDisc = updated.discussions.find((d) => String(d._id) === String(discussionId));
  return updatedDisc?.replies || [];
}

export async function addCircleProject(circleId, userId, payload) {
  if (!mongoose.Types.ObjectId.isValid(circleId)) {
    throw new ApiError(400, "Invalid circle ID.");
  }

  const circle = await findCircleForMutation(circleId);
  if (!circle) throw new ApiError(404, "Circle not found.");

  const isMember = circle.members.some((m) => String(m.user) === String(userId));
  if (!isMember) {
    throw new ApiError(403, "Join this circle to propose a collaborative project.");
  }

  circle.projects.unshift({
    owner: userId,
    title: payload.title.trim(),
    description: (payload.description || "").trim(),
    repoUrl: (payload.repoUrl || "").trim(),
    neededSkills: normalizeList(payload.neededSkills).slice(0, 8),
    status: "open",
  });
  await circle.save();

  const updated = await Circle.findById(circleId)
    .populate("projects.owner", "name profile.avatar")
    .lean();
  return updated.projects[0];
}
