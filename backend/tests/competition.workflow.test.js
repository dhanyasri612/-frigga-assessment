import "../tests/setup.js";
import { beforeAll, describe, expect, it } from "vitest";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import Competition from "../src/models/Competition.js";
import CompetitionAttempt from "../src/models/CompetitionAttempt.js";
import User from "../src/models/User.js";
import { hashPassword } from "../src/utils/password.js";

beforeAll(async () => {
  await Promise.all([Competition.init(), CompetitionAttempt.init()]);
});

const createUser = async (label) =>
  User.create({
    name: `Competition ${label}`,
    email: `${label}-${crypto.randomUUID()}@example.test`,
    password: await hashPassword("CompetitionPassword123!"),
    isEmailVerified: true,
    accountStatus: "active",
  });

const authHeader = (user) => ({
  Authorization: `Bearer ${jwt.sign(
    { sub: user._id.toString(), role: "user" },
    env.JWT_ACCESS_SECRET,
    { expiresIn: "15m", algorithm: "HS256" },
  )}`,
});

const api = (method, url, user) =>
  request(app)[method](url).set(authHeader(user));

const createCompetition = async (
  creator,
  {
    startsAt = new Date(Date.now() + 60_000),
    endsAt = new Date(Date.now() + 3_600_000),
    visibility = "public",
    type = "quiz",
    maxAttempts = 2,
    maxParticipants = null,
    inviteCode = "",
    questions,
  } = {},
) =>
  Competition.create({
    creator: creator._id,
    title: `Workflow ${crypto.randomUUID()}`,
    description: "Competition workflow integration test.",
    type,
    difficulty: "beginner",
    topics: ["testing"],
    visibility,
    inviteCode,
    participants: [creator._id],
    durationMinutes: 10,
    maxAttempts,
    maxParticipants,
    startsAt,
    endsAt,
    questions:
      questions ||
      [
        {
          prompt: "Choose the correct answer.",
          type: "mcq",
          options: ["Correct", "Incorrect"],
          correctOptionIndex: 0,
          points: 10,
        },
      ],
    status: "published",
  });

describe("Competition registration workflow", () => {
  it("allows creator edits only before registration and safe cancellation before participation", async () => {
    const host = await createUser("manage-host");
    const outsider = await createUser("manage-outsider");
    const participant = await createUser("manage-participant");
    const competition = await createCompetition(host);

    const unauthorizedEdit = await api(
      "patch",
      `/api/competitions/${competition._id}`,
      outsider,
    ).send({ title: "Not the host" });
    expect(unauthorizedEdit.status).toBe(403);

    const edited = await api(
      "patch",
      `/api/competitions/${competition._id}`,
      host,
    ).send({ title: "Updated upcoming competition" });
    expect(edited.status).toBe(200);
    expect(
      (await Competition.findById(competition._id)).title,
    ).toBe("Updated upcoming competition");

    expect(
      (
        await api("post", `/api/competitions/${competition._id}/join`, participant)
      ).status,
    ).toBe(200);
    const lateEdit = await api(
      "patch",
      `/api/competitions/${competition._id}`,
      host,
    ).send({ description: "Registration already happened." });
    const lateCancel = await api(
      "post",
      `/api/competitions/${competition._id}/cancel`,
      host,
    );
    expect(lateEdit.status).toBe(409);
    expect(lateCancel.status).toBe(409);

    const cancellable = await createCompetition(host);
    const cancelled = await api(
      "post",
      `/api/competitions/${cancellable._id}/cancel`,
      host,
    );
    expect(cancelled.status).toBe(200);
    expect((await Competition.findById(cancellable._id)).status).toBe("cancelled");
    expect(
      (
        await api(
          "post",
          `/api/competitions/${cancellable._id}/join`,
          participant,
        )
      ).status,
    ).toBe(409);
    expect(
      (await api("get", "/api/competitions?phase=upcoming", participant)).body.data
        .competitions.some((entry) => entry._id === cancellable._id.toString()),
    ).toBe(false);

    const privateCompetition = await createCompetition(host, {
      visibility: "private",
      inviteCode: "KEEP-ME",
    });
    expect(
      (
        await api("patch", `/api/competitions/${privateCompetition._id}`, host).send({
          inviteCode: "",
        })
      ).status,
    ).toBe(200);
    expect(
      (await Competition.findById(privateCompetition._id)).inviteCode,
    ).toBe("KEEP-ME");
    expect(
      (
        await api("post", `/api/competitions/${privateCompetition._id}/join`, outsider)
          .send({ inviteCode: "KEEP-ME" })
      ).status,
    ).toBe(200);
  });

  it("creates a competition with validated rules and participant limits", async () => {
    const host = await createUser("create-host");
    const startsAt = new Date(Date.now() + 60_000);
    const endsAt = new Date(Date.now() + 3_600_000);

    const response = await api("post", "/api/competitions", host).send({
      title: "Validated registration workflow",
      description: "A short competition brief.",
      instructions: "Use only the supplied questions.",
      type: "quiz",
      difficulty: "beginner",
      topics: ["MongoDB"],
      visibility: "public",
      durationMinutes: 12,
      maxAttempts: 1,
      maxParticipants: 4,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      questions: [
        {
          prompt: "Which database is used?",
          type: "mcq",
          options: ["MongoDB", "PostgreSQL"],
          correctOptionIndex: 0,
          points: 10,
        },
      ],
    });

    expect(response.status).toBe(201);
    const saved = await Competition.findById(
      response.body.data.competition._id,
    ).lean();
    expect(saved).toMatchObject({
      instructions: "Use only the supplied questions.",
      maxParticipants: 4,
      maxAttempts: 1,
    });
  });

  it("persists registration, reports it after a fresh authenticated request, and rejects duplicates", async () => {
    const host = await createUser("registration-host");
    const participant = await createUser("registration-participant");
    const competition = await createCompetition(host);

    const registration = await api(
      "post",
      `/api/competitions/${competition._id}/join`,
      participant,
    ).send({});
    expect(registration.status).toBe(200);
    expect(registration.body.data).toMatchObject({
      joined: true,
      participantCount: 1,
      registrationStatus: "registered",
    });

    const persisted = await Competition.findById(competition._id).lean();
    expect(
      persisted.participants.some(
        (id) => id.toString() === participant._id.toString(),
      ),
    ).toBe(true);

    const afterLogin = await api(
      "get",
      `/api/competitions/${competition._id}`,
      participant,
    );
    expect(afterLogin.status).toBe(200);
    expect(afterLogin.body.data.competition.isParticipant).toBe(true);
    expect(afterLogin.body.data.competition.registrationStatus).toBe("registered");

    const history = await api("get", "/api/competitions/my/history", participant);
    expect(
      history.body.data.registered.some(
        (entry) => entry._id === competition._id.toString(),
      ),
    ).toBe(true);

    const duplicate = await api(
      "post",
      `/api/competitions/${competition._id}/join`,
      participant,
    ).send({});
    expect(duplicate.status).toBe(409);
  });

  it("closes registration at the start time and enforces the participant limit atomically", async () => {
    const host = await createUser("capacity-host");
    const first = await createUser("capacity-first");
    const second = await createUser("capacity-second");
    const limited = await createCompetition(host, { maxParticipants: 1 });

    const firstJoin = await api(
      "post",
      `/api/competitions/${limited._id}/join`,
      first,
    ).send({});
    expect(firstJoin.status).toBe(200);

    const fullJoin = await api(
      "post",
      `/api/competitions/${limited._id}/join`,
      second,
    ).send({});
    expect(fullJoin.status).toBe(409);

    const fullListing = await api("get", "/api/competitions", second);
    const listedCompetition = fullListing.body.data.competitions.find(
      (entry) => entry._id === limited._id.toString(),
    );
    expect(listedCompetition.registrationStatus).toBe("full");
    expect(listedCompetition.participantCount).toBe(1);

    const started = await createCompetition(host, {
      startsAt: new Date(Date.now() - 60_000),
      endsAt: new Date(Date.now() + 3_600_000),
    });
    const closedJoin = await api(
      "post",
      `/api/competitions/${started._id}/join`,
      second,
    ).send({});
    expect(closedJoin.status).toBe(409);
    expect(closedJoin.body.message).toMatch(/registration is closed/i);
  });

  it("requires private access, and accepts a valid invite code only before registration closes", async () => {
    const host = await createUser("private-host");
    const outsider = await createUser("private-outsider");
    const competition = await createCompetition(host, {
      visibility: "private",
      inviteCode: "JOIN-ME",
    });

    const privatePreview = await api(
      "get",
      `/api/competitions/${competition._id}`,
      outsider,
    );
    expect(privatePreview.status).toBe(200);
    expect(privatePreview.body.data.competition.requiresInviteCode).toBe(true);
    expect(privatePreview.body.data.competition.questions).toEqual([]);

    const denied = await api(
      "post",
      `/api/competitions/${competition._id}/join`,
      outsider,
    ).send({ inviteCode: "WRONG" });
    expect(denied.status).toBe(403);

    const allowed = await api(
      "post",
      `/api/competitions/${competition._id}/join`,
      outsider,
    ).send({ inviteCode: "join-me" });
    expect(allowed.status).toBe(200);

    const livePrivate = await createCompetition(host, {
      visibility: "private",
      inviteCode: "JOIN-ME",
      startsAt: new Date(Date.now() - 60_000),
    });
    const closedWithValidCode = await api(
      "post",
      `/api/competitions/${livePrivate._id}/join`,
      outsider,
    ).send({ inviteCode: "JOIN-ME" });
    expect(closedWithValidCode.status).toBe(409);
  });
});

describe("Competition participation workflow", () => {
  it("requires registration to start, resumes one active attempt, and persists server-graded submission", async () => {
    const host = await createUser("attempt-host");
    const participant = await createUser("attempt-participant");
    const competition = await createCompetition(host, { maxAttempts: 1 });

    const unauthorizedStart = await api(
      "post",
      `/api/competitions/${competition._id}/start`,
      participant,
    );
    expect(unauthorizedStart.status).toBe(403);

    const prematureSubmission = await api(
      "post",
      `/api/competitions/${competition._id}/submit`,
      participant,
    ).send({ answers: [] });
    expect(prematureSubmission.status).toBe(400);

    await api(
      "post",
      `/api/competitions/${competition._id}/join`,
      participant,
    ).send({});
    await Competition.updateOne(
      { _id: competition._id },
      { $set: { startsAt: new Date(Date.now() - 60_000) } },
    );

    const [started, concurrentStart] = await Promise.all([
      api("post", `/api/competitions/${competition._id}/start`, participant),
      api("post", `/api/competitions/${competition._id}/start`, participant),
    ]);
    expect(started.status).toBe(200);
    expect(concurrentStart.status).toBe(200);
    expect(started.body.data.questions[0]).not.toHaveProperty("correctOptionIndex");
    expect(started.body.data.attempt.status).toBe("in_progress");
    expect(concurrentStart.body.data.attempt._id).toBe(
      started.body.data.attempt._id,
    );
    expect(await CompetitionAttempt.countDocuments()).toBe(1);

    const hostCannotSubmitAnotherUserAttempt = await api(
      "post",
      `/api/competitions/${competition._id}/submit`,
      host,
    ).send({
      attemptId: started.body.data.attempt._id,
      answers: [
        {
          questionId: started.body.data.questions[0]._id,
          selectedOptionIndex: 0,
        },
      ],
    });
    expect(hostCannotSubmitAnotherUserAttempt.status).toBe(409);
    expect(
      (await CompetitionAttempt.findById(started.body.data.attempt._id)).status,
    ).toBe("in_progress");

    const submitted = await api(
      "post",
      `/api/competitions/${competition._id}/submit`,
      participant,
    ).send({
      attemptId: started.body.data.attempt._id,
      answers: [
        {
          questionId: started.body.data.questions[0]._id,
          selectedOptionIndex: 0,
        },
      ],
    });
    expect(submitted.status).toBe(201);
    expect(submitted.body.data.attempt).toMatchObject({
      status: "submitted",
      score: 10,
      maxScore: 10,
      percentage: 100,
      evaluationStatus: "evaluated",
    });

    const persistedAttempt = await CompetitionAttempt.findById(
      started.body.data.attempt._id,
    ).lean();
    expect(persistedAttempt.user.toString()).toBe(participant._id.toString());
    expect(persistedAttempt.score).toBe(10);

    const refreshedDetail = await api(
      "get",
      `/api/competitions/${competition._id}`,
      participant,
    );
    expect(
      refreshedDetail.body.data.competition.lastResult.attempt._id,
    ).toBe(persistedAttempt._id.toString());
    expect(refreshedDetail.body.data.competition.lastResult.review[0].isCorrect).toBe(
      true,
    );

    const liveLeaderboard = await api(
      "get",
      `/api/competitions/${competition._id}/leaderboard`,
      participant,
    );
    expect(liveLeaderboard.status).toBe(200);
    expect(liveLeaderboard.body.data.leaderboard).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          userId: participant._id.toString(),
          bestScore: 10,
        }),
      ]),
    );

    const exceededAttempts = await api(
      "post",
      `/api/competitions/${competition._id}/start`,
      participant,
    );
    expect(exceededAttempts.status).toBe(409);

    const duplicateSubmit = await api(
      "post",
      `/api/competitions/${competition._id}/submit`,
      participant,
    ).send({ attemptId: started.body.data.attempt._id, answers: [] });
    expect(duplicateSubmit.status).toBe(409);
  });

  it("withholds answer review while a participant still has attempts remaining", async () => {
    const host = await createUser("review-host");
    const participant = await createUser("review-participant");
    const competition = await createCompetition(host, { maxAttempts: 2 });
    await api(
      "post",
      `/api/competitions/${competition._id}/join`,
      participant,
    ).send({});
    await Competition.updateOne(
      { _id: competition._id },
      { $set: { startsAt: new Date(Date.now() - 60_000) } },
    );

    const firstStart = await api(
      "post",
      `/api/competitions/${competition._id}/start`,
      participant,
    );
    const firstSubmit = await api(
      "post",
      `/api/competitions/${competition._id}/submit`,
      participant,
    ).send({
      attemptId: firstStart.body.data.attempt._id,
      answers: [
        {
          questionId: firstStart.body.data.questions[0]._id,
          selectedOptionIndex: 0,
        },
      ],
    });
    expect(firstSubmit.body.data.resultsAvailable).toBe(false);
    expect(firstSubmit.body.data.review).toEqual([]);

    const persistedResult = await api(
      "get",
      `/api/competitions/${competition._id}`,
      participant,
    );
    expect(persistedResult.body.data.competition.lastResult.resultsAvailable).toBe(
      false,
    );
    expect(persistedResult.body.data.competition.lastResult.review).toEqual([]);

    const secondStart = await api(
      "post",
      `/api/competitions/${competition._id}/start`,
      participant,
    );
    const secondSubmit = await api(
      "post",
      `/api/competitions/${competition._id}/submit`,
      participant,
    ).send({
      attemptId: secondStart.body.data.attempt._id,
      answers: [
        {
          questionId: secondStart.body.data.questions[0]._id,
          selectedOptionIndex: 0,
        },
      ],
    });
    expect(secondSubmit.body.data.resultsAvailable).toBe(true);
    expect(secondSubmit.body.data.review[0].isCorrect).toBe(true);
  });

  it("enforces the server deadline and never awards unverified coding marks", async () => {
    const host = await createUser("timer-host");
    const participant = await createUser("timer-participant");
    const competition = await createCompetition(host, {
      type: "coding",
      maxAttempts: 1,
      startsAt: new Date(Date.now() - 60_000),
      questions: [
        {
          prompt: "Write a solution.",
          type: "coding",
          options: [],
          points: 20,
          codeStarter: "function solve() {}",
        },
      ],
    });
    await Competition.updateOne(
      { _id: competition._id },
      { $addToSet: { participants: participant._id } },
    );

    const started = await api(
      "post",
      `/api/competitions/${competition._id}/start`,
      participant,
    );
    expect(started.status).toBe(200);
    const attemptId = started.body.data.attempt._id;
    const questionId = started.body.data.questions[0]._id;

    const saved = await api(
      "put",
      `/api/competitions/${competition._id}/attempts/${attemptId}/answers`,
      participant,
    ).send({
      version: 1,
      answers: [{ questionId, codeAnswer: "function solve(){ return 42; }" }],
    });
    expect(saved.status).toBe(200);

    await CompetitionAttempt.updateOne(
      { _id: attemptId },
      { $set: { expiresAt: new Date(Date.now() - 1_000) } },
    );
    const lateAnswer = await api(
      "post",
      `/api/competitions/${competition._id}/submit`,
      participant,
    ).send({
      attemptId,
      answers: [{ questionId, codeAnswer: "A forged late answer" }],
    });
    expect(lateAnswer.status).toBe(201);
    expect(lateAnswer.body.data.timedOut).toBe(true);
    expect(lateAnswer.body.data.attempt).toMatchObject({
      status: "submitted",
      score: 0,
      evaluationStatus: "pending_evaluation",
    });
    expect(lateAnswer.body.data.attempt.answers[0].codeAnswer).toBe(
      "function solve(){ return 42; }",
    );
    expect(lateAnswer.body.data.review[0].isCorrect).toBeNull();
    expect(lateAnswer.body.data.review[0].evaluationStatus).toBe(
      "pending_evaluation",
    );
    const codingLeaderboard = await api(
      "get",
      `/api/competitions/${competition._id}/leaderboard`,
      participant,
    );
    expect(codingLeaderboard.body.data.leaderboard).toEqual([]);
  });

  it("requires authentication for registration and attempt routes", async () => {
    const host = await createUser("auth-host");
    const competition = await createCompetition(host);
    expect(
      (await request(app).post(`/api/competitions/${competition._id}/join`).send({}))
        .status,
    ).toBe(401);
    expect(
      (await request(app).post(`/api/competitions/${competition._id}/start`)).status,
    ).toBe(401);
  });
});
