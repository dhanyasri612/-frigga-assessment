import crypto from "crypto";
import mongoose from "mongoose";
import Competition from "../models/Competition.js";
import CompetitionAttempt from "../models/CompetitionAttempt.js";
import ApiError from "../utils/ApiError.js";

function computePhase(comp) {
  const now = Date.now();
  const start = new Date(comp.startsAt).getTime();
  const end = new Date(comp.endsAt).getTime();
  if (comp.status === "draft") return "draft";
  if (comp.status === "cancelled") return "cancelled";
  if (comp.status === "ended" || now >= end) return "ended";
  if (now < start) return "upcoming";
  return "live";
}

function sanitizeQuestionsForParticipant(questions = [], revealAnswers = false) {
  return questions.map((q) => {
    const base = {
      _id: q._id,
      prompt: q.prompt,
      type: q.type,
      options: q.options,
      points: q.points,
      language: q.language,
      codeStarter: q.codeStarter,
      sampleInput: q.sampleInput,
      sampleOutput: q.sampleOutput,
    };
    if (revealAnswers) {
      base.correctOptionIndex = q.correctOptionIndex;
      base.explanation = q.explanation;
    }
    return base;
  });
}

function getParticipantCount(comp) {
  const creatorId = String(comp.creator?._id || comp.creator);
  return (comp.participants || []).filter((id) => String(id) !== creatorId).length;
}

function hasPrivateAccess(comp, userId, inviteCode = "") {
  const user = String(userId);
  const isCreator = String(comp.creator?._id || comp.creator) === user;
  const isParticipant = (comp.participants || []).some((id) => String(id) === user);
  const isInvited = (comp.invitedUsers || []).some((id) => String(id) === user);
  const hasValidCode =
    Boolean(inviteCode) &&
    String(inviteCode).trim().toUpperCase() === String(comp.inviteCode || "").toUpperCase();

  return isCreator || isParticipant || isInvited || hasValidCode;
}

function registrationStatus(comp, phase, userId) {
  const user = String(userId);
  const creatorId = String(comp.creator?._id || comp.creator);
  if (creatorId === user) return "hosted";
  if ((comp.participants || []).some((id) => String(id) === user)) return "registered";
  if (phase !== "upcoming") return "closed";
  if (comp.maxParticipants != null && getParticipantCount(comp) >= comp.maxParticipants) {
    return "full";
  }
  return "open";
}

function normalizeAnswers(questions, answers = []) {
  const submitted = new Map(answers.map((answer) => [String(answer.questionId), answer]));
  return questions.map((question) => {
    const answer = submitted.get(String(question._id));
    const selectedOptionIndex =
      question.type === "mcq" &&
      Number.isInteger(answer?.selectedOptionIndex) &&
      answer.selectedOptionIndex >= 0 &&
      answer.selectedOptionIndex < question.options.length
        ? answer.selectedOptionIndex
        : null;

    return {
      questionId: question._id,
      selectedOptionIndex,
      codeAnswer:
        question.type === "coding" && typeof answer?.codeAnswer === "string"
          ? answer.codeAnswer
          : "",
      isCorrect: false,
      pointsEarned: 0,
    };
  });
}

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

export async function createCompetition(userId, payload, seedOptions = {}) {
  const startsAt = payload.startsAt ? new Date(payload.startsAt) : new Date();
  const endsAt = payload.endsAt
    ? new Date(payload.endsAt)
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    throw new ApiError(400, "Invalid start or end date.");
  }
  if (endsAt <= startsAt) {
    throw new ApiError(400, "End date must be after start date.");
  }

  const visibility = payload.visibility === "private" ? "private" : "public";
  const inviteCode =
    visibility === "private"
      ? (payload.inviteCode?.trim() || crypto.randomBytes(4).toString("hex").toUpperCase())
      : "";

  const invitedUsers = Array.isArray(payload.invitedUsers)
    ? payload.invitedUsers.filter((id) => mongoose.Types.ObjectId.isValid(id))
    : [];

  const competition = await Competition.create({
    ...(seedOptions._id ? { _id: seedOptions._id } : {}),
    ...(seedOptions.seedTag ? { seedTag: seedOptions.seedTag } : {}),
    creator: userId,
    title: payload.title.trim(),
    description: (payload.description || "").trim(),
    instructions: (payload.instructions || "").trim(),
    type: payload.type === "coding" ? "coding" : "quiz",
    difficulty: ["beginner", "intermediate", "advanced"].includes(payload.difficulty)
      ? payload.difficulty
      : "intermediate",
    topics: [...new Set((payload.topics || []).map((t) => t.trim()).filter(Boolean))].slice(0, 8),
    visibility,
    inviteCode,
    invitedUsers,
    participants: [userId],
    durationMinutes: Math.min(300, Math.max(1, Number(payload.durationMinutes) || 20)),
    maxAttempts: Math.min(10, Math.max(1, Number(payload.maxAttempts) || 1)),
    maxParticipants:
      payload.maxParticipants == null || payload.maxParticipants === ""
        ? null
        : Number(payload.maxParticipants),
    startsAt,
    endsAt,
    questions: payload.questions,
    status: payload.status === "draft" ? "draft" : "published",
  });

  await competition.populate("creator", "name profile.avatar profile.bio");
  return competition;
}

export async function updateCompetition(competitionId, userId, payload) {
  if (!mongoose.Types.ObjectId.isValid(competitionId)) {
    throw new ApiError(400, "Invalid competition ID.");
  }
  const competition = await Competition.findById(competitionId);
  if (!competition) throw new ApiError(404, "Competition not found.");
  if (String(competition.creator) !== String(userId)) {
    throw new ApiError(403, "Only the competition creator can edit it.");
  }
  if (competition.status !== "published" || competition.startsAt <= new Date()) {
    throw new ApiError(409, "Only upcoming competitions can be edited.");
  }
  if ((await CompetitionAttempt.countDocuments({ competition: competitionId })) > 0) {
    throw new ApiError(409, "A competition with attempts cannot be edited.");
  }

  const startsAt = payload.startsAt
    ? new Date(payload.startsAt)
    : competition.startsAt;
  const endsAt = payload.endsAt ? new Date(payload.endsAt) : competition.endsAt;
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    throw new ApiError(400, "Invalid start or end date.");
  }
  if (startsAt <= new Date() || endsAt <= startsAt) {
    throw new ApiError(400, "An edited competition must start in the future and end after it starts.");
  }
  const maxParticipants =
    payload.maxParticipants === undefined
      ? competition.maxParticipants
      : payload.maxParticipants;
  if (
    maxParticipants != null &&
    maxParticipants < getParticipantCount(competition)
  ) {
    throw new ApiError(400, "Participant limit cannot be below current registrations.");
  }

  const set = { startsAt, endsAt };
  for (const field of [
    "title",
    "description",
    "instructions",
    "type",
    "difficulty",
    "topics",
    "durationMinutes",
    "maxAttempts",
    "maxParticipants",
    "questions",
  ]) {
    if (payload[field] !== undefined) set[field] = payload[field];
  }
  if (payload.visibility !== undefined) {
    set.visibility = payload.visibility;
    set.inviteCode =
      payload.visibility === "private"
        ? payload.inviteCode?.trim() ||
          competition.inviteCode ||
          crypto.randomBytes(4).toString("hex").toUpperCase()
        : "";
  } else if (payload.inviteCode !== undefined) {
    set.inviteCode =
      competition.visibility === "private"
        ? payload.inviteCode.trim() ||
          competition.inviteCode ||
          crypto.randomBytes(4).toString("hex").toUpperCase()
        : "";
  }

  const updated = await Competition.findOneAndUpdate(
    {
      _id: competitionId,
      creator: userId,
      status: "published",
      startsAt: { $gt: new Date() },
      $expr: {
        $lte: [{ $size: { $ifNull: ["$participants", []] } }, 1],
      },
    },
    { $set: set },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated) {
    throw new ApiError(
      409,
      "Competition is no longer editable after registration or start.",
    );
  }
  await updated.populate("creator", "name profile.avatar profile.bio");
  return updated;
}

export async function cancelCompetition(competitionId, userId) {
  if (!mongoose.Types.ObjectId.isValid(competitionId)) {
    throw new ApiError(400, "Invalid competition ID.");
  }
  const competition = await Competition.findById(competitionId).select(
    "creator status startsAt",
  );
  if (!competition) throw new ApiError(404, "Competition not found.");
  if (String(competition.creator) !== String(userId)) {
    throw new ApiError(403, "Only the competition creator can cancel it.");
  }
  if (competition.status !== "published" || competition.startsAt <= new Date()) {
    throw new ApiError(409, "Only upcoming competitions can be cancelled.");
  }
  if ((await CompetitionAttempt.countDocuments({ competition: competitionId })) > 0) {
    throw new ApiError(409, "A competition with attempts cannot be cancelled.");
  }

  const result = await Competition.updateOne(
    {
      _id: competitionId,
      creator: userId,
      status: "published",
      startsAt: { $gt: new Date() },
      $expr: {
        $lte: [{ $size: { $ifNull: ["$participants", []] } }, 1],
      },
    },
    { $set: { status: "cancelled" } },
  );
  if (result.modifiedCount !== 1) {
    throw new ApiError(
      409,
      "Competition cannot be cancelled after registration or start.",
    );
  }
  return { cancelled: true };
}

export async function listCompetitions(userId, { type, phase, search, page = 1, limit = 12 } = {}) {
  const skip = (page - 1) * limit;
  const userObjId = new mongoose.Types.ObjectId(userId);

  const filter = {
    status: { $ne: "draft" },
    $or: [
      { visibility: "public" },
      { creator: userObjId },
      { invitedUsers: userObjId },
      { participants: userObjId },
    ],
  };

  if (type && ["quiz", "coding"].includes(type)) {
    filter.type = type;
  }

  const now = new Date();
  if (phase === "upcoming") {
    filter.startsAt = { $gt: now };
    filter.status = "published";
  } else if (phase === "live") {
    filter.startsAt = { $lte: now };
    filter.endsAt = { $gt: now };
    filter.status = "published";
  } else if (phase === "ended") {
    filter.$and = [
      {
        $or: [
          { endsAt: { $lte: now } },
          { status: { $in: ["ended", "cancelled"] } },
        ],
      },
    ];
  }

  if (search) {
    const regex = { $regex: search, $options: "i" };
    filter.$and = [
      ...(filter.$and || []),
      { $or: [{ title: regex }, { description: regex }, { topics: regex }] },
    ];
  }

  const [competitions, total] = await Promise.all([
    Competition.find(filter)
      .populate("creator", "name profile.avatar")
      .select("-questions.correctOptionIndex -questions.explanation -inviteCode")
      .sort({ startsAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Competition.countDocuments(filter),
  ]);

  const competitionIds = competitions.map((competition) => competition._id);
  const attemptStats = competitionIds.length
    ? await CompetitionAttempt.aggregate([
        {
          $match: {
            competition: { $in: competitionIds },
            user: userObjId,
          },
        },
        {
          $group: {
            _id: "$competition",
            attemptsUsed: { $sum: 1 },
            activeAttempts: {
              $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] },
            },
          },
        },
      ])
    : [];
  const statsByCompetition = new Map(
    attemptStats.map((stats) => [String(stats._id), stats]),
  );

  const enriched = competitions.map((c) => {
    const currentPhase = computePhase(c);
    const isCreator = String(c.creator?._id || c.creator) === String(userId);
    const isParticipant = (c.participants || []).some(
      (id) => String(id) === String(userId),
    );
    const stats = statsByCompetition.get(String(c._id));
    const attemptsUsed = stats?.attemptsUsed || 0;
    const canStart =
      currentPhase === "live" &&
      isParticipant &&
      (Boolean(stats?.activeAttempts) || attemptsUsed < c.maxAttempts);

    return {
    ...c,
    phase: currentPhase,
    questionCount: c.questions?.length || 0,
    totalPoints: (c.questions || []).reduce((acc, q) => acc + (q.points || 10), 0),
    participantCount: getParticipantCount(c),
    isParticipant,
    isCreator,
    attemptsUsed,
    registrationStatus: registrationStatus(c, currentPhase, userId),
    canRegister: !isCreator && registrationStatus(c, currentPhase, userId) === "open",
    canStart,
    questions: undefined,
    };
  });

  return {
    competitions: enriched,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      total,
      hasNextPage: page * limit < total,
    },
  };
}

export async function getCompetitionById(competitionId, userId) {
  if (!mongoose.Types.ObjectId.isValid(competitionId)) {
    throw new ApiError(400, "Invalid competition ID.");
  }

  const comp = await Competition.findById(competitionId)
    .populate("creator", "name profile.avatar profile.bio")
    .lean();

  if (!comp) {
    throw new ApiError(404, "Competition not found.");
  }

  const isCreator = String(comp.creator?._id || comp.creator) === String(userId);
  const isParticipant = (comp.participants || []).some(
    (id) => String(id) === String(userId),
  );
  const isInvited = (comp.invitedUsers || []).some(
    (id) => String(id) === String(userId),
  );
  const phase = computePhase(comp);

  if (comp.status === "draft" && !isCreator) {
    throw new ApiError(404, "Competition not found.");
  }

  if (comp.visibility === "private" && !isCreator && !isParticipant && !isInvited) {
    return {
      _id: comp._id,
      title: comp.title,
      description: comp.description,
      type: comp.type,
      difficulty: comp.difficulty,
      visibility: comp.visibility,
      creator: comp.creator,
      startsAt: comp.startsAt,
      endsAt: comp.endsAt,
      durationMinutes: comp.durationMinutes,
      maxAttempts: comp.maxAttempts,
      phase,
      requiresInviteCode: true,
      isParticipant: false,
      isCreator: false,
      questionCount: comp.questions?.length || 0,
      participantCount: 0,
      registrationStatus: "invite_required",
      canRegister: false,
      canStart: false,
      questions: [],
      myAttempts: [],
      currentAttempt: null,
    };
  }

  const now = new Date();
  await CompetitionAttempt.updateMany(
    {
      competition: competitionId,
      user: userId,
      status: "in_progress",
      expiresAt: { $lte: now },
    },
    { $set: { status: "expired", expiredAt: now } },
  );

  const myAttempts = await CompetitionAttempt.find({
    competition: competitionId,
    user: userId,
  })
    .sort({ attemptNumber: -1 })
    .lean();

  const currentAttempt = myAttempts.find(
    (attempt) => attempt.status === "in_progress",
  );
  const completedAttempt = myAttempts.find(
    (attempt) =>
      attempt.status !== "in_progress" &&
      attempt.status !== "expired" &&
      attempt.submittedAt,
  );
  const attemptsUsed = myAttempts.length;
  const currentRegistrationStatus = registrationStatus(comp, phase, userId);
  const revealAnswers = isCreator || (phase === "ended" && !currentAttempt);
  const canStart =
    phase === "live" &&
    isParticipant &&
    (Boolean(currentAttempt) || attemptsUsed < comp.maxAttempts);
  const resultsAvailable =
    Boolean(completedAttempt) &&
    (phase === "ended" || completedAttempt.attemptNumber >= comp.maxAttempts);
  const lastResult = completedAttempt
    ? {
        attempt: completedAttempt,
        review: resultsAvailable
          ? comp.questions.map((question) => {
          const answer = completedAttempt.answers?.find(
            (entry) => String(entry.questionId) === String(question._id),
          );
          const codingPending = question.type === "coding";
          return {
            questionId: question._id,
            prompt: question.prompt,
            type: question.type,
            options: question.options,
            correctOptionIndex: codingPending ? null : question.correctOptionIndex,
            explanation: codingPending ? "" : question.explanation,
            points: question.points || 10,
            selectedOptionIndex: answer?.selectedOptionIndex ?? null,
            codeAnswer: answer?.codeAnswer ?? "",
            isCorrect: codingPending ? null : answer?.isCorrect ?? false,
            pointsEarned: answer?.pointsEarned ?? 0,
            evaluationStatus: codingPending ? "pending_evaluation" : "evaluated",
          };
            })
          : [],
        resultsAvailable,
        timedOut: false,
      }
    : null;

  return {
    ...comp,
    inviteCode: isCreator ? comp.inviteCode : undefined,
    phase,
    isCreator,
    isParticipant,
    requiresInviteCode: false,
    questionCount: comp.questions?.length || 0,
    totalPoints: (comp.questions || []).reduce((acc, q) => acc + (q.points || 10), 0),
    participantCount: getParticipantCount(comp),
    registrationStatus: currentRegistrationStatus,
    canRegister: !isCreator && currentRegistrationStatus === "open",
    canStart,
    questions:
      revealAnswers || currentAttempt
        ? sanitizeQuestionsForParticipant(comp.questions, revealAnswers)
        : [],
    myAttempts: myAttempts.map((attempt) => ({
      ...attempt,
      status: attempt.status || "submitted",
    })),
    currentAttempt: currentAttempt
      ? {
          _id: currentAttempt._id,
          attemptNumber: currentAttempt.attemptNumber,
          answers: currentAttempt.answers,
          answerVersion: currentAttempt.answerVersion || 0,
          startedAt: currentAttempt.startedAt,
          expiresAt: currentAttempt.expiresAt,
          remainingSeconds: Math.max(
            0,
            comp.status === "ended"
              ? 0
              : Math.ceil(
                  (Math.min(
                    new Date(currentAttempt.expiresAt).getTime(),
                    new Date(comp.endsAt).getTime(),
                  ) -
                    now.getTime()) /
                    1000,
                ),
          ),
        }
      : null,
    lastResult,
  };
}

export async function joinCompetition(competitionId, userId, inviteCode = "") {
  if (!mongoose.Types.ObjectId.isValid(competitionId)) {
    throw new ApiError(400, "Invalid competition ID.");
  }

  const comp = await Competition.findById(competitionId);
  if (!comp || comp.status === "draft") {
    throw new ApiError(404, "Competition not found.");
  }

  if (comp.visibility === "private" && !hasPrivateAccess(comp, userId, inviteCode)) {
    throw new ApiError(403, "A valid invitation or invite code is required.");
  }

  const now = new Date();
  if (comp.startsAt <= now || comp.endsAt <= now) {
    throw new ApiError(409, "Registration is closed for this competition.");
  }
  if ((comp.participants || []).some((id) => String(id) === String(userId))) {
    throw new ApiError(409, "You are already registered for this competition.");
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const updated = await Competition.findOneAndUpdate(
    {
      _id: competitionId,
      status: "published",
      startsAt: { $gt: now },
      endsAt: { $gt: now },
      participants: { $ne: userObjectId },
      $or: [
        { maxParticipants: null },
        {
          $expr: {
            $lt: [
              {
                $subtract: [
                  { $size: { $ifNull: ["$participants", []] } },
                  {
                    $cond: [
                      {
                        $in: [
                          "$creator",
                          { $ifNull: ["$participants", []] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                ],
              },
              "$maxParticipants",
            ],
          },
        },
      ],
    },
    { $addToSet: { participants: userObjectId } },
    { new: true },
  ).lean();

  if (!updated) {
    const latest = await Competition.findById(competitionId).lean();
    if (!latest || latest.status === "draft") {
      throw new ApiError(404, "Competition not found.");
    }
    if ((latest.participants || []).some((id) => String(id) === String(userId))) {
      throw new ApiError(409, "You are already registered for this competition.");
    }
    if (latest.startsAt <= new Date() || latest.endsAt <= new Date()) {
      throw new ApiError(409, "Registration is closed for this competition.");
    }
    throw new ApiError(409, "This competition has reached its participant limit.");
  }

  return {
    joined: true,
    participantCount: getParticipantCount(updated),
    registrationStatus: "registered",
  };
}

export async function startCompetitionAttempt(competitionId, userId) {
  if (!mongoose.Types.ObjectId.isValid(competitionId)) {
    throw new ApiError(400, "Invalid competition ID.");
  }

  const comp = await Competition.findById(competitionId).lean();
  if (!comp || comp.status === "draft") {
    throw new ApiError(404, "Competition not found.");
  }

  if (comp.visibility === "private" && !hasPrivateAccess(comp, userId)) {
    throw new ApiError(403, "You are not authorized to access this competition.");
  }
  if (!(comp.participants || []).some((id) => String(id) === String(userId))) {
    throw new ApiError(403, "Register for this competition before starting.");
  }

  const now = new Date();
  const phase = computePhase(comp);
  if (phase === "upcoming") {
    throw new ApiError(409, "This competition has not started yet.");
  }
  if (phase === "ended") {
    throw new ApiError(409, "This competition has ended.");
  }

  await CompetitionAttempt.updateMany(
    {
      competition: competitionId,
      user: userId,
      status: "in_progress",
      expiresAt: { $lte: now },
    },
    { $set: { status: "expired", expiredAt: now } },
  );

  const existingAttempt = await CompetitionAttempt.findOne({
    competition: competitionId,
    user: userId,
    status: "in_progress",
    expiresAt: { $gt: now },
  }).lean();
  if (existingAttempt) {
    return {
      attempt: existingAttempt,
      questions: sanitizeQuestionsForParticipant(comp.questions),
      remainingSeconds: Math.max(
        0,
        Math.ceil((new Date(existingAttempt.expiresAt).getTime() - now.getTime()) / 1000),
      ),
      serverTime: now,
      resumed: true,
    };
  }

  const attemptsUsed = await CompetitionAttempt.countDocuments({
    competition: competitionId,
    user: userId,
  });
  if (attemptsUsed >= comp.maxAttempts) {
    throw new ApiError(409, "You have used all allowed attempts for this competition.");
  }

  const attemptNumber = attemptsUsed + 1;
  const expiresAt = new Date(
    Math.min(
      now.getTime() + comp.durationMinutes * 60 * 1000,
      new Date(comp.endsAt).getTime(),
    ),
  );

  let attempt;
  try {
    attempt = await CompetitionAttempt.create({
      competition: competitionId,
      user: userId,
      attemptNumber,
      status: "in_progress",
      evaluationStatus: comp.questions.some((question) => question.type === "coding")
        ? "pending_evaluation"
        : "evaluated",
      startedAt: now,
      expiresAt,
      answers: [],
      score: 0,
      maxScore: comp.questions.reduce((sum, question) => sum + (question.points || 10), 0),
      percentage: 0,
      timeSpentSeconds: 0,
      submittedAt: null,
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const activeAttempt = await CompetitionAttempt.findOne({
      competition: competitionId,
      user: userId,
      status: "in_progress",
      expiresAt: { $gt: new Date() },
    }).lean();
    if (activeAttempt) {
      return {
        attempt: activeAttempt,
        questions: sanitizeQuestionsForParticipant(comp.questions),
        remainingSeconds: Math.max(
          0,
          Math.ceil(
            (new Date(activeAttempt.expiresAt).getTime() - Date.now()) / 1000,
          ),
        ),
        serverTime: new Date(),
        resumed: true,
      };
    }
    throw new ApiError(409, "Another attempt was started concurrently. Please retry.");
  }

  return {
    attempt: attempt.toObject(),
    questions: sanitizeQuestionsForParticipant(comp.questions),
    remainingSeconds: Math.max(
      0,
      Math.ceil((expiresAt.getTime() - now.getTime()) / 1000),
    ),
    serverTime: now,
    resumed: false,
  };
}

export async function saveCompetitionAttemptAnswers(
  competitionId,
  attemptId,
  userId,
  { answers, version },
) {
  if (
    !mongoose.Types.ObjectId.isValid(competitionId) ||
    !mongoose.Types.ObjectId.isValid(attemptId)
  ) {
    throw new ApiError(400, "Invalid competition or attempt ID.");
  }

  const comp = await Competition.findById(competitionId).lean();
  if (!comp || comp.status === "draft") {
    throw new ApiError(404, "Competition not found.");
  }
  if (comp.visibility === "private" && !hasPrivateAccess(comp, userId)) {
    throw new ApiError(403, "You are not authorized to access this competition.");
  }

  const now = new Date();
  const attempt = await CompetitionAttempt.findOne({
    _id: attemptId,
    competition: competitionId,
    user: userId,
    status: "in_progress",
  });
  if (!attempt) {
    throw new ApiError(409, "This attempt is no longer active.");
  }
  if (
    comp.status === "ended" ||
    now >= attempt.expiresAt ||
    now >= comp.endsAt
  ) {
    throw new ApiError(409, "The attempt timer has expired.");
  }

  const normalizedAnswers = normalizeAnswers(comp.questions, answers);
  const saved = await CompetitionAttempt.findOneAndUpdate(
    {
      _id: attemptId,
      user: userId,
      status: "in_progress",
      expiresAt: { $gt: now },
      answerVersion: { $lt: version },
    },
    {
      $set: {
        answers: normalizedAnswers,
        answerVersion: version,
      },
    },
    { new: true },
  ).lean();

  return {
    saved: Boolean(saved),
    answerVersion: saved?.answerVersion ?? attempt.answerVersion,
  };
}

export async function submitCompetitionAttempt(competitionId, userId, payload) {
  if (
    !mongoose.Types.ObjectId.isValid(competitionId) ||
    !mongoose.Types.ObjectId.isValid(payload.attemptId)
  ) {
    throw new ApiError(400, "Invalid competition or attempt ID.");
  }

  const comp = await Competition.findById(competitionId).lean();
  if (!comp || comp.status === "draft") {
    throw new ApiError(404, "Competition not found.");
  }
  if (comp.visibility === "private" && !hasPrivateAccess(comp, userId)) {
    throw new ApiError(403, "You are not authorized to access this competition.");
  }

  const attempt = await CompetitionAttempt.findOne({
    _id: payload.attemptId,
    competition: competitionId,
    user: userId,
    status: "in_progress",
  }).lean();
  if (!attempt) {
    throw new ApiError(409, "This attempt is no longer active or has already been submitted.");
  }

  const now = new Date();
  const deadline = Math.min(
    new Date(attempt.expiresAt).getTime(),
    new Date(comp.endsAt).getTime(),
  );
  const timedOut = comp.status === "ended" || now >= deadline;
  const submittedAnswers = timedOut
    ? attempt.answers
    : normalizeAnswers(comp.questions, payload.answers ?? attempt.answers);
  const submittedMap = new Map(
    submittedAnswers.map((answer) => [String(answer.questionId), answer]),
  );

  let score = 0;
  const maxScore = comp.questions.reduce(
    (sum, question) => sum + (question.points || 10),
    0,
  );
  const hasCodingQuestions = comp.questions.some(
    (question) => question.type === "coding",
  );
  const evaluationStatus = hasCodingQuestions ? "pending_evaluation" : "evaluated";
  const gradedAnswers = comp.questions.map((question) => {
    const points = question.points || 10;
    const answer = submittedMap.get(String(question._id));
    if (question.type === "coding") {
      return {
        questionId: question._id,
        selectedOptionIndex: null,
        codeAnswer: answer?.codeAnswer || "",
        isCorrect: false,
        pointsEarned: 0,
      };
    }

    const selected = answer?.selectedOptionIndex ?? null;
    const isCorrect =
      selected !== null && selected === question.correctOptionIndex;
    const pointsEarned = isCorrect ? points : 0;
    score += pointsEarned;
    return {
      questionId: question._id,
      selectedOptionIndex: selected,
      codeAnswer: "",
      isCorrect,
      pointsEarned,
    };
  });
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const timeSpentSeconds = Math.max(
    0,
    Math.min(
      Math.floor((now.getTime() - new Date(attempt.startedAt).getTime()) / 1000),
      Math.floor(
        ((comp.status === "ended" ? now.getTime() : deadline) -
          new Date(attempt.startedAt).getTime()) /
          1000,
      ),
    ),
  );

  const submittedAttempt = await CompetitionAttempt.findOneAndUpdate(
    { _id: attempt._id, user: userId, status: "in_progress" },
    {
      $set: {
        status: "submitted",
        evaluationStatus,
        answers: gradedAnswers,
        score,
        maxScore,
        percentage,
        timeSpentSeconds,
        submittedAt: now,
      },
    },
    { new: true, runValidators: true },
  ).lean();
  if (!submittedAttempt) {
    throw new ApiError(409, "This attempt has already been submitted.");
  }

  const resultsAvailable =
    computePhase(comp) === "ended" || attempt.attemptNumber >= comp.maxAttempts;
  const review = resultsAvailable
    ? comp.questions.map((question) => {
    const answer = gradedAnswers.find(
      (entry) => String(entry.questionId) === String(question._id),
    );
    const codingPending = question.type === "coding";
    return {
      questionId: question._id,
      prompt: question.prompt,
      type: question.type,
      options: question.options,
      correctOptionIndex: codingPending ? null : question.correctOptionIndex,
      explanation: codingPending ? "" : question.explanation,
      points: question.points || 10,
      selectedOptionIndex: answer?.selectedOptionIndex ?? null,
      codeAnswer: answer?.codeAnswer ?? "",
      isCorrect: codingPending ? null : answer?.isCorrect ?? false,
      pointsEarned: answer?.pointsEarned ?? 0,
      evaluationStatus: codingPending ? "pending_evaluation" : "evaluated",
    };
      })
    : [];

  return { attempt: submittedAttempt, review, resultsAvailable, timedOut };
}

export async function getCompetitionLeaderboard(competitionId, userId) {
  if (!mongoose.Types.ObjectId.isValid(competitionId)) {
    throw new ApiError(400, "Invalid competition ID.");
  }

  const comp = await Competition.findById(competitionId).lean();
  if (!comp || (comp.status === "draft" && String(comp.creator) !== String(userId))) {
    throw new ApiError(404, "Competition not found.");
  }
  if (comp.visibility === "private" && !hasPrivateAccess(comp, userId)) {
    throw new ApiError(403, "You are not authorized to view this leaderboard.");
  }

  const rows = await CompetitionAttempt.aggregate([
    {
      $match: {
        competition: new mongoose.Types.ObjectId(competitionId),
        status: { $in: ["submitted", null] },
        evaluationStatus: { $in: ["evaluated", null] },
      },
    },
    { $sort: { score: -1, timeSpentSeconds: 1, submittedAt: 1 } },
    {
      $group: {
        _id: "$user",
        bestScore: { $first: "$score" },
        maxScore: { $first: "$maxScore" },
        bestPercentage: { $first: "$percentage" },
        timeSpentSeconds: { $first: "$timeSpentSeconds" },
        attemptsCount: { $sum: 1 },
        lastSubmittedAt: { $first: "$submittedAt" },
      },
    },
    { $sort: { bestScore: -1, timeSpentSeconds: 1, lastSubmittedAt: 1 } },
    { $limit: 50 },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "userDoc",
      },
    },
    { $unwind: "$userDoc" },
    {
      $project: {
        userId: "$_id",
        name: "$userDoc.name",
        avatar: "$userDoc.profile.avatar",
        bestScore: 1,
        maxScore: 1,
        bestPercentage: 1,
        timeSpentSeconds: 1,
        attemptsCount: 1,
        lastSubmittedAt: 1,
      },
    },
  ]);

  return rows.map((row, idx) => ({ rank: idx + 1, ...row }));
}

export async function getUserCompetitionHistory(userId) {
  const [attempts, registered, created] = await Promise.all([
    CompetitionAttempt.find({ user: userId })
      .populate("competition", "title type difficulty startsAt endsAt status")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Competition.find({
      participants: userId,
      creator: { $ne: userId },
      status: { $ne: "draft" },
    })
      .populate("creator", "name profile.avatar")
      .select("title description type difficulty topics visibility startsAt endsAt durationMinutes maxAttempts maxParticipants participants creator")
      .sort({ startsAt: -1 })
      .limit(50)
      .lean(),
    Competition.find({ creator: userId })
      .select("title type difficulty visibility startsAt endsAt participants questions")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  return {
    attempts,
    registered: registered.map((c) => {
      const phase = computePhase(c);
      return {
        ...c,
        phase,
        participantCount: getParticipantCount(c),
        registrationStatus: registrationStatus(c, phase, userId),
        questionCount: c.questions?.length || 0,
      };
    }),
    created: created.map((c) => ({
      ...c,
      phase: computePhase(c),
      participantCount: getParticipantCount(c),
      questionCount: c.questions?.length || 0,
    })),
  };
}
