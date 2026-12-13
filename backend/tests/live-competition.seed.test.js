import "../tests/setup.js";
import { beforeAll, describe, expect, it } from "vitest";
import Competition from "../src/models/Competition.js";
import CompetitionAttempt from "../src/models/CompetitionAttempt.js";
import User from "../src/models/User.js";
import {
  DEMO_LIVE_COMPETITION_SEED_TAG,
} from "../src/constants/demoSeed.js";
import {
  cleanupLiveCompetitionFixture,
  seedLiveCompetition,
} from "../scripts/live-competition-seed.js";
import { DEMO_USER_SEED_TAG } from "../scripts/demo-user-seed.js";
import { validateDemoTarget } from "../scripts/demo-seed-safety.js";

const PARTICIPANT_EMAILS = [2, 3, 4].map(
  (index) => `demo.user.${String(index).padStart(3, "0")}@example.test`,
);

beforeAll(async () => {
  await Promise.all([Competition.init(), CompetitionAttempt.init(), User.init()]);
});

async function createDemoAccounts() {
  await User.insertMany(
    Array.from({ length: 100 }, (_, index) => ({
      name: `Seeded Demo ${String(index + 1).padStart(3, "0")}`,
      email: `demo.user.${String(index + 1).padStart(3, "0")}@example.test`,
      password: "fixture-password-hash",
      seedTag: DEMO_USER_SEED_TAG,
      isEmailVerified: true,
      accountStatus: "active",
    })),
  );
  await User.create({
    name: "Unseeded Account",
    email: "genuine-account@example.test",
    password: "fixture-password-hash",
  });
}

describe("live competition fixture", () => {
  it("creates an ongoing scored leaderboard idempotently and cleans only fixture data", async () => {
    await createDemoAccounts();

    const firstSeed = await seedLiveCompetition();
    const competition = await Competition.findById(
      firstSeed.competitionId,
    ).lean();
    expect(competition.startsAt.getTime()).toBeLessThanOrEqual(Date.now());
    expect(competition.endsAt.getTime()).toBeGreaterThan(Date.now());
    expect(firstSeed).toMatchObject({
      phase: "live",
      participantCount: 3,
      leaderboard: [
        { rank: 1, bestScore: 100, maxScore: 100 },
        { rank: 2, bestScore: 80, maxScore: 100 },
        { rank: 3, bestScore: 60, maxScore: 100 },
      ],
    });

    const rerun = await seedLiveCompetition();
    expect(rerun.leaderboard.map((row) => row.bestScore)).toEqual([
      100, 80, 60,
    ]);
    expect(
      await Competition.countDocuments({
        seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
      }),
    ).toBe(1);
    expect(
      await CompetitionAttempt.countDocuments({
        competition: competition._id,
        seedTag: DEMO_LIVE_COMPETITION_SEED_TAG,
      }),
    ).toBe(3);

    await expect(cleanupLiveCompetitionFixture()).resolves.toEqual({
      deletedCompetitions: 1,
      deletedAttempts: 3,
      retainedCompetitions: 0,
    });
    expect(
      await User.countDocuments({ seedTag: DEMO_USER_SEED_TAG }),
    ).toBe(100);
    expect(
      await User.exists({ email: "genuine-account@example.test" }),
    ).toBeTruthy();
  });

  it("preserves the competition if an unmarked attempt exists", async () => {
    await createDemoAccounts();
    const seeded = await seedLiveCompetition();
    const participant = await User.findOne({
      email: PARTICIPANT_EMAILS[0],
    });
    const unmarkedAttempt = await CompetitionAttempt.create({
      competition: seeded.competitionId,
      user: participant._id,
      attemptNumber: 2,
      status: "submitted",
      evaluationStatus: "evaluated",
      score: 0,
      maxScore: 100,
      percentage: 0,
      timeSpentSeconds: 1,
      submittedAt: new Date(),
    });

    await expect(cleanupLiveCompetitionFixture()).resolves.toEqual({
      deletedCompetitions: 0,
      deletedAttempts: 3,
      retainedCompetitions: 1,
    });
    expect(await Competition.exists({ _id: seeded.competitionId })).toBeTruthy();
    expect(
      await CompetitionAttempt.exists({ _id: unmarkedAttempt._id }),
    ).toBeTruthy();
    const retained = await Competition.findById(seeded.competitionId)
      .select("+seedTag")
      .lean();
    expect(retained.seedTag).toBeUndefined();
  });
});

describe("live competition Atlas safety", () => {
  const seedFlag = "--confirm-live-competition-seed";
  const atlasFlag = "--confirm-atlas-live-competition-seed";
  const cleanupFlag = "--confirm-live-competition-cleanup";
  const atlasCleanupFlag = "--confirm-atlas-live-competition-cleanup";
  const atlasDev =
    "mongodb+srv://user:pass@cluster.example.mongodb.net/connectminds_dev";

  it("requires explicit Atlas confirmation and rejects unsafe database targets", () => {
    expect(() =>
      validateDemoTarget([seedFlag], seedFlag, atlasDev, "development"),
    ).toThrow("Explicit Atlas confirmation required");
    expect(
      validateDemoTarget(
        [seedFlag, atlasFlag],
        seedFlag,
        atlasDev,
        "development",
      ),
    ).toMatchObject({ targetType: "atlas", databaseName: "connectminds_dev" });
    expect(() =>
      validateDemoTarget(
        [
          seedFlag,
          atlasFlag,
        ],
        seedFlag,
        "mongodb+srv://user:pass@cluster.example.mongodb.net/connectminds_prod",
        "development",
      ),
    ).toThrow("only connectminds_dev or connectminds_test is allowed");
    expect(() =>
      validateDemoTarget(
        [seedFlag, atlasFlag],
        seedFlag,
        "mongodb+srv://user:pass@cluster.example.mongodb.net/",
        "development",
      ),
    ).toThrow("one explicit database name");
    expect(
      validateDemoTarget(
        [cleanupFlag, atlasCleanupFlag],
        cleanupFlag,
        atlasDev,
        "development",
      ),
    ).toMatchObject({ targetType: "atlas", databaseName: "connectminds_dev" });
  });
});
