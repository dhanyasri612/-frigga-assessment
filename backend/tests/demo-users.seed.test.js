import "../tests/setup.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import RefreshSession from "../src/models/RefreshSession.js";
import { hashPassword, comparePassword } from "../src/utils/password.js";
import {
  cleanupDemoUsers,
  DEMO_USER_COUNT,
  DEMO_USER_SEED_TAG,
  getDemoUserPassword,
  getDemoUserEmail,
  seedDemoUsers,
} from "../scripts/demo-user-seed.js";
import {
  assertSafeDemoTarget,
  inspectDemoMongoUri,
  isAllowedDemoDatabaseName,
  validateDemoTarget,
} from "../scripts/demo-seed-safety.js";

const demoPassword = randomBytes(32).toString("base64url");
let previousDemoPassword;

beforeEach(() => {
  previousDemoPassword = process.env.DEMO_USER_PASSWORD;
  process.env.DEMO_USER_PASSWORD = demoPassword;
});

afterEach(() => {
  if (previousDemoPassword === undefined) {
    delete process.env.DEMO_USER_PASSWORD;
  } else {
    process.env.DEMO_USER_PASSWORD = previousDemoPassword;
  }
});

describe("synthetic demo user seeding", () => {
  it("requires a unique configured password within bcrypt's byte limit", () => {
    expect(() => getDemoUserPassword("")).toThrow("DEMO_USER_PASSWORD");
    expect(() =>
      getDemoUserPassword(randomBytes(8).toString("base64url")),
    ).toThrow("DEMO_USER_PASSWORD");

    const candidate = randomBytes(32).toString("base64url");
    expect(getDemoUserPassword(candidate).length).toBe(candidate.length);
    expect(() =>
      getDemoUserPassword(randomBytes(55).toString("base64url")),
    ).toThrow("DEMO_USER_PASSWORD");
  });

  it("refuses to seed before database writes when no password is configured", async () => {
    const configuredPassword = process.env.DEMO_USER_PASSWORD;
    delete process.env.DEMO_USER_PASSWORD;
    try {
      await expect(seedDemoUsers()).rejects.toThrow("DEMO_USER_PASSWORD");
      expect(
        await User.countDocuments({ seedTag: DEMO_USER_SEED_TAG }),
      ).toBe(0);
    } finally {
      process.env.DEMO_USER_PASSWORD = configuredPassword;
    }
  });

  it("requires explicit non-production confirmation and a local development database", () => {
    const originalNodeEnvironment = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = "production";
      expect(() =>
        assertSafeDemoTarget(["--confirm-demo-seed"], "--confirm-demo-seed"),
      ).toThrow("Set NODE_ENV explicitly to development or test.");

      process.env.NODE_ENV = "development";
      expect(() =>
        assertSafeDemoTarget([], "--confirm-demo-seed"),
      ).toThrow("Explicit confirmation required");
      expect(() =>
        assertSafeDemoTarget(
          ["--confirm-demo-seed", "--memory"],
          "--confirm-demo-seed",
        ),
      ).toThrow("--memory is allowed only when NODE_ENV=test.");

      expect(
        inspectDemoMongoUri("mongodb://localhost:27017/connectminds_dev"),
      ).toEqual({
        scheme: "mongodb",
        databaseName: "connectminds_dev",
        targetType: "local",
      });
      expect(
        validateDemoTarget(
          ["--confirm-demo-seed"],
          "--confirm-demo-seed",
          "mongodb://localhost:27017/connectminds_dev",
          "development",
        ),
      ).toMatchObject({
        targetType: "local",
        databaseName: "connectminds_dev",
      });
    } finally {
      if (originalNodeEnvironment === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = originalNodeEnvironment;
      }
    }
  });

  it("recognizes only explicit Atlas development/test targets and requires Atlas confirmation", () => {
    const atlasDevUri =
      "mongodb+srv://demo-user:demo-pass@cluster0.example.mongodb.net/connectminds_dev?retryWrites=true";
    const atlasTestUri =
      "mongodb+srv://demo-user:demo-pass@cluster0.example.mongodb.net/connectminds_test?retryWrites=true";
    const atlasProductionUri =
      "mongodb+srv://demo-user:demo-pass@cluster0.example.mongodb.net/connectminds_prod?retryWrites=true";
    const atlasAmbiguousUri =
      "mongodb+srv://demo-user:demo-pass@cluster0.example.mongodb.net/?retryWrites=true";

    expect(inspectDemoMongoUri(atlasDevUri)).toEqual({
      scheme: "mongodb+srv",
      databaseName: "connectminds_dev",
      targetType: "atlas",
    });
    expect(inspectDemoMongoUri(atlasTestUri).databaseName).toBe(
      "connectminds_test",
    );
    expect(isAllowedDemoDatabaseName("connectminds_dev")).toBe(true);
    expect(isAllowedDemoDatabaseName("connectminds_test")).toBe(true);
    expect(isAllowedDemoDatabaseName("connectminds_prod")).toBe(false);
    expect(inspectDemoMongoUri(atlasProductionUri).databaseName).toBe(
      "connectminds_prod",
    );
    expect(inspectDemoMongoUri(atlasAmbiguousUri).databaseName).toBeNull();
    expect(
      inspectDemoMongoUri(
        "mongodb+srv://demo.mongodb.example.org/connectminds_dev",
      ).targetType,
    ).toBe("unsupported");
    expect(
      inspectDemoMongoUri(
        "mongodb://localhost:27017/connectminds_dev/other",
      ).databaseName,
    ).toBeNull();

    expect(() =>
      validateDemoTarget(
        ["--confirm-demo-seed"],
        "--confirm-demo-seed",
        atlasDevUri,
        "development",
      ),
    ).toThrow("Explicit Atlas confirmation required");
    expect(
      validateDemoTarget(
        ["--confirm-demo-seed", "--confirm-atlas-demo-seed"],
        "--confirm-demo-seed",
        atlasDevUri,
        "development",
      ),
    ).toMatchObject({
      targetType: "atlas",
      databaseName: "connectminds_dev",
    });
    expect(() =>
      validateDemoTarget(
        ["--confirm-demo-seed", "--confirm-atlas-demo-seed"],
        "--confirm-demo-seed",
        atlasProductionUri,
        "development",
      ),
    ).toThrow("only connectminds_dev or connectminds_test is allowed");
    expect(() =>
      validateDemoTarget(
        ["--confirm-demo-seed", "--confirm-atlas-demo-seed"],
        "--confirm-demo-seed",
        atlasAmbiguousUri,
        "development",
      ),
    ).toThrow("one explicit database name");

    expect(() =>
      validateDemoTarget(
        ["--confirm-demo-user-cleanup"],
        "--confirm-demo-user-cleanup",
        atlasDevUri,
        "development",
      ),
    ).toThrow("Explicit Atlas confirmation required");
    expect(
      validateDemoTarget(
        [
          "--confirm-demo-user-cleanup",
          "--confirm-atlas-demo-user-cleanup",
        ],
        "--confirm-demo-user-cleanup",
        atlasDevUri,
        "development",
      ),
    ).toMatchObject({ targetType: "atlas", databaseName: "connectminds_dev" });
  });

  it("creates exactly 100 unique schema-valid users idempotently and supports login", async () => {
    const firstSeed = await seedDemoUsers();
    expect(firstSeed).toEqual({ count: DEMO_USER_COUNT, uniqueEmailCount: 100 });

    const firstAccount = await User.findOne({
      email: getDemoUserEmail(1),
      seedTag: DEMO_USER_SEED_TAG,
    }).select("+password +seedTag");
    const originalId = firstAccount._id.toString();
    const originalPasswordHash = firstAccount.password;

    const repeatedSeed = await seedDemoUsers();
    expect(repeatedSeed).toEqual({ count: DEMO_USER_COUNT, uniqueEmailCount: 100 });

    const seededUsers = await User.find({ seedTag: DEMO_USER_SEED_TAG })
      .select("+password +seedTag")
      .lean();
    const seededFirstAccount = seededUsers.find(
      (user) => user.email === getDemoUserEmail(1),
    );
    expect(seededUsers).toHaveLength(DEMO_USER_COUNT);
    expect(new Set(seededUsers.map((user) => user.email)).size).toBe(100);
    expect(new Set(seededUsers.map((user) => user.name)).size).toBe(100);
    expect(seededFirstAccount._id.toString()).toBe(originalId);
    expect(seededFirstAccount.password).toBe(originalPasswordHash);

    for (const user of seededUsers) {
      expect(user.isEmailVerified).toBe(true);
      expect(user.accountStatus).toBe("active");
      expect(user.role).toBe("user");
      expect(user.profile.bio).toContain("Fictional demo contributor");
      expect(user.profile.skills.length).toBeGreaterThan(0);
      expect(user.profile.interests.length).toBeGreaterThan(0);
      expect(user.profile.learningGoals.length).toBeGreaterThan(0);
      expect(user.profile.teachingTopics.length).toBeGreaterThan(0);
      expect(user.profile.expertiseLevels.length).toBeGreaterThan(0);
      expect(
        user.profile.expertiseLevels.every((entry) =>
          ["beginner", "intermediate", "advanced", "expert"].includes(entry.level),
        ),
      ).toBe(true);
    }

    expect(
      await comparePassword(demoPassword, seededFirstAccount.password),
    ).toBe(true);
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: getDemoUserEmail(1), password: demoPassword });
    expect(login.status).toBe(200);
    expect(login.body.data.user.isEmailVerified).toBe(true);
    expect(login.body.data.accessToken).toBeTruthy();

    const rejectedLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: getDemoUserEmail(1),
        password: randomBytes(32).toString("base64url"),
      });
    expect(rejectedLogin.status).toBe(401);

    const persistedAccount = await User.findById(firstAccount._id);
    expect(persistedAccount.lastLoginAt).toBeInstanceOf(Date);
    expect(await RefreshSession.countDocuments({ user: firstAccount._id })).toBe(1);
  }, 15_000);

  it("refuses to overwrite a real account using a reserved demo email", async () => {
    const password = await hashPassword(randomBytes(32).toString("base64url"));
    const realAccount = await User.create({
      name: "Existing Account",
      email: getDemoUserEmail(1),
      password,
      isEmailVerified: true,
      accountStatus: "active",
    });

    await expect(seedDemoUsers()).rejects.toThrow(
      "A demo email is already owned by an unseeded account",
    );

    const unchanged = await User.findById(realAccount._id).select("+password");
    expect(unchanged.name).toBe("Existing Account");
    expect(unchanged.password).toBe(password);
    expect(unchanged.seedTag).toBeUndefined();
  });

  it("cleanup removes only tagged demo users", async () => {
    const realAccount = await User.create({
      name: "Keep This Account",
      email: "keep-this-account@example.test",
      password: await hashPassword(randomBytes(32).toString("base64url")),
      isEmailVerified: true,
      accountStatus: "active",
    });
    await seedDemoUsers();

    const cleanupResult = await cleanupDemoUsers();
    expect(cleanupResult.deletedCount).toBe(DEMO_USER_COUNT);
    expect(await User.countDocuments({ seedTag: DEMO_USER_SEED_TAG })).toBe(0);
    expect(await User.exists({ _id: realAccount._id })).toBeTruthy();
  });
});
