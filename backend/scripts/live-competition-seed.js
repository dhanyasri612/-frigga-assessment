import { createHash } from "node:crypto";
import mongoose from "mongoose";
import Competition from "../src/models/Competition.js";
import CompetitionAttempt from "../src/models/CompetitionAttempt.js";
import User from "../src/models/User.js";
import {
  DEMO_LIVE_COMPETITION_SEED_TAG,
} from "../src/constants/demoSeed.js";
import {
  createCompetition,
  getCompetitionLeaderboard,
  joinCompetition,
  startCompetitionAttempt,
  submitCompetitionAttempt,
} from "../src/services/competition.service.js";
import { createCompetitionSchema } from "../src/validators/competition.validator.js";
import { DEMO_USER_SEED_TAG } from "./demo-user-seed.js";

const DEMO_USER_COUNT = 100;
const TITLE = "DEMO: Live Quiz - Practical Platform Foundations";
const PARTICIPANT_EMAILS = [2, 3, 4].map(
  (index) => `demo.user.${String(index).padStart(3, "0")}@example.test`,
);

const stableCompetitionId = () =>
  new mongoose.Types.ObjectId(
    createHash("sha256")
      .update(`connectminds:${DEMO_LIVE_COMPETITION_SEED_TAG}:${TITLE}`)
      .digest("hex")
      .slice(0, 24),
  );

const question = (prompt, options, correctOptionIndex, explanation) => ({
  prompt,
  type: "mcq",
  options,
  correctOptionIndex,
  explanation,
  points: 20,
});

const questions = [
  question(
    "Which HTTP status commonly indicates that a resource was created successfully?",
    ["200 OK", "201 Created", "204 No Content", "304 Not Modified"],
    1,
    "201 Created indicates that the request created a resource.",
  ),
  question(
    "What does a unique database index enforce?",
    [
      "Every record has the same value",
      "Records are always returned alphabetically",
      "No two indexed records share the indexed value",
      "The collection cannot be updated",
    ],
    2,
    "A unique index rejects duplicate values for the indexed key.",
  ),
  question(
    "Where should authorization for a protected API action be enforced?",
    [
      "On the server for each protected operation",
      "Only in a hidden frontend field",
      "Only when the account is created",
      "In client-side navigation alone",
    ],
    0,
    "The server must verify authorization on every protected request.",
  ),
  question(
    "What does an idempotent upsert help prevent in a seeder?",
    [
      "Schema validation",
      "Missing timestamps",
      "Expired sessions",
      "Duplicate records when the same seed is run again",
    ],
    3,
    "A deterministic upsert can safely reuse the same record identity.",
  ),
  question(
    "Which submissions should not appear as scored leaderboard entries?",
    [
      "Completed and evaluated quiz attempts",
      "Submissions that have not been evaluated",
      "Attempts with a recorded score",
      "Attempts belonging to registered users",
    ],
    1,
    "The leaderboard excludes submissions whose evaluation is still pending.",
  ),
];

async function getDemoAccounts() {
  const count = await User.countDocuments({ seedTag: DEMO_USER_SEED_TAG });
  if (count !== DEMO_USER_COUNT) {
    throw new Error(
      `The fixture requires exactly ${DEMO_USER_COUNT} seeded demo users; found ${count}.`,
    );
  }

  const users = await User.find({
    email: { $in: PARTICIPANT_EMAILS },
    seedTag: DEMO_USER_SEED_TAG,
    isEmailVerified: true,
    accountStatus: "active",
  })
    .select("+seedTag")
    .lean();
  if (users.length !== PARTICIPANT_EMAILS.length) {
    throw new Error("The required active seeded demo accounts are unavailable.");
  }

  const creator = await User.findOne({
    email: "demo.user.001@example.test",
    seedTag: DEMO_USER_SEED_TAG,
    isEmailVerified: true,
    accountStatus: "active",
  })
    .select("+seedTag")
    .lean();
  if (!creator) {
    throw new Error("The seeded demo host account is unavailable.");
  }

  const usersByEmail = new Map(users.map((user) => [user.email, user]));
  return {
    creator,
    participants: PARTICIPANT_EMAILS.map((email) => usersByEmail.get(email)),
  };
}

async function getOrCreateCompetition(creator) {
  const _id = stableCompetitionId();
  const existing = await Competition.findById(_id).select("+seedTag").lean();
  if (existing) {
    if (
      existing.seedTag !== DEMO_LIVE_COMPETITION_SEED_TAG ||
      String(existing.creator) !== String(creator._id) ||
      existing.title !== TITLE ||
      existing.type !== "quiz"
    ) {
      throw new Error("The deterministic live-competition identity is already in use.");
    }
    return existing;
  }

  const startsAt = new Date(Date.now() + 5 * 60 * 1000);
  const endsAt = new Date(startsAt.getTime() + 24 * 60 * 60 * 1000);
  const payload = createCompetitionSchema.parse({
    title: TITLE,
    description:
      "Synthetic leaderboard fixture for testing. Quiz scores are calculated by the server.",
    instructions:
      "Choose one answer per question. Scores are calculated by the competition service.",
    type: "quiz",
    difficulty: "beginner",
    topics: ["Web Development", "APIs", "Databases", "Authorization"],
    visibility: "public",
    durationMinutes: 30,
    maxAttempts: 1,
    maxParticipants: PARTICIPANT_EMAILS.length,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    questions,
    status: "published",
  });
  return createCompetition(creator._id, payload, {
    _id,
    seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
  });
}

function isRegistered(competition, userId) {
  return (competition.participants || []).some(
    (participant) => String(participant) === String(userId),
  );
}

async function ensureScoredAttempt(competition, participant, participantIndex) {
  const existingAttempts = await CompetitionAttempt.find({
    competition: competition._id,
    user: participant._id,
  })
    .select("+seedTag")
    .lean();

  if (
    existingAttempts.some(
      (attempt) => attempt.seedTag !== DEMO_LIVE_COMPETITION_SEED_TAG,
    )
  ) {
    throw new Error(
      "An unmarked attempt exists for the demo fixture; refusing to alter it.",
    );
  }

  const completed = existingAttempts.find(
    (attempt) =>
      attempt.status === "submitted" &&
      attempt.evaluationStatus === "evaluated",
  );
  if (completed) return;

  const expiredIds = existingAttempts
    .filter((attempt) => attempt.status === "expired")
    .map((attempt) => attempt._id);
  if (expiredIds.length) {
    await CompetitionAttempt.deleteMany({
      _id: { $in: expiredIds },
      competition: competition._id,
      user: participant._id,
      seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
    });
  }

  const started = await startCompetitionAttempt(
    competition._id,
    participant._id,
  );
  await CompetitionAttempt.updateOne(
    {
      _id: started.attempt._id,
      competition: competition._id,
      user: participant._id,
    },
    { $set: { seedTag: DEMO_LIVE_COMPETITION_SEED_TAG } },
    { runValidators: true },
  );

  const answers = competition.questions.map((item, questionIndex) => {
    const shouldBeCorrect =
      questionIndex < Math.max(0, questions.length - participantIndex);
    return {
      questionId: String(item._id),
      selectedOptionIndex: shouldBeCorrect
        ? item.correctOptionIndex
        : (item.correctOptionIndex + 1) % item.options.length,
    };
  });
  await submitCompetitionAttempt(competition._id, participant._id, {
    attemptId: String(started.attempt._id),
    answers,
  });
}

export async function seedLiveCompetition() {
  const { creator, participants } = await getDemoAccounts();
  let competition = await getOrCreateCompetition(creator);

  const registrationStartsAt = new Date(Date.now() + 5 * 60 * 1000);
  const endsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await Competition.updateOne(
    {
      _id: competition._id,
      seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
    },
    {
      $set: {
        startsAt: registrationStartsAt,
        endsAt,
        status: "published",
      },
    },
  );

  for (const participant of participants) {
    competition = await Competition.findById(competition._id).lean();
    if (!isRegistered(competition, participant._id)) {
      await joinCompetition(competition._id, participant._id);
    }
  }

  const startsAt = new Date(Date.now() - 60 * 1000);
  const liveEndsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await Competition.updateOne(
    {
      _id: competition._id,
      seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
    },
    { $set: { startsAt, endsAt: liveEndsAt, status: "published" } },
  );
  competition = await Competition.findById(competition._id).lean();

  for (const [index, participant] of participants.entries()) {
    await ensureScoredAttempt(competition, participant, index);
  }

  const leaderboard = await getCompetitionLeaderboard(
    competition._id,
    creator._id,
  );
  const taggedAttemptCount = await CompetitionAttempt.countDocuments({
    competition: competition._id,
    seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
    status: "submitted",
    evaluationStatus: "evaluated",
  });
  if (taggedAttemptCount !== participants.length) {
    throw new Error("Live competition fixture verification failed.");
  }

  return {
    competitionId: String(competition._id),
    title: competition.title,
    phase: "live",
    participantCount: participants.length,
    leaderboard: leaderboard.map(({ rank, name, bestScore, maxScore }) => ({
      rank,
      name,
      bestScore,
      maxScore,
    })),
  };
}

export async function cleanupLiveCompetitionFixture() {
  const competitions = await Competition.find({
    seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
  })
    .select("+seedTag")
    .lean();
  let deletedCompetitions = 0;
  let deletedAttempts = 0;
  let retainedCompetitions = 0;

  for (const competition of competitions) {
    const deleted = await CompetitionAttempt.deleteMany({
      competition: competition._id,
      seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
    });
    deletedAttempts += deleted.deletedCount || 0;

    const unmarkedAttempt = await CompetitionAttempt.exists({
      competition: competition._id,
      seedTag: { $ne: DEMO_LIVE_COMPETITION_SEED_TAG },
    });
    if (unmarkedAttempt) {
      await Competition.updateOne(
        {
          _id: competition._id,
          seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
        },
        { $unset: { seedTag: 1 } },
      );
      retainedCompetitions += 1;
      continue;
    }

    const deletedCompetition = await Competition.deleteOne({
      _id: competition._id,
      seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
    });
    deletedCompetitions += deletedCompetition.deletedCount || 0;
  }

  return { deletedCompetitions, deletedAttempts, retainedCompetitions };
}
