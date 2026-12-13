import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  createCompetitionSchema,
  joinCompetitionSchema,
  saveAttemptAnswersSchema,
  submitCompetitionAttemptSchema,
  updateCompetitionSchema,
} from "../validators/competition.validator.js";
import {
  createCompetition,
  listCompetitions,
  getCompetitionById,
  joinCompetition,
  startCompetitionAttempt,
  saveCompetitionAttemptAnswers,
  submitCompetitionAttempt,
  getCompetitionLeaderboard,
  getUserCompetitionHistory,
  updateCompetition,
  cancelCompetition,
} from "../services/competition.service.js";

const router = Router();
router.use(authenticate);

router.get(
  "/my/history",
  asyncHandler(async (req, res) => {
    const data = await getUserCompetitionHistory(req.user.id);
    res.status(200).json({ success: true, data });
  }),
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const data = await listCompetitions(req.user.id, {
      type: req.query.type,
      phase: req.query.phase,
      search: req.query.search,
      page,
      limit: 12,
    });
    res.status(200).json({ success: true, data });
  }),
);

router.post(
  "/",
  validate(createCompetitionSchema),
  asyncHandler(async (req, res) => {
    const competition = await createCompetition(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: "Competition created successfully.",
      data: { competition },
    });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const competition = await getCompetitionById(req.params.id, req.user.id);
    res.status(200).json({ success: true, data: { competition } });
  }),
);

router.patch(
  "/:id",
  validate(updateCompetitionSchema),
  asyncHandler(async (req, res) => {
    const competition = await updateCompetition(
      req.params.id,
      req.user.id,
      req.body,
    );
    res.status(200).json({
      success: true,
      message: "Competition updated successfully.",
      data: { competition },
    });
  }),
);

router.post(
  "/:id/cancel",
  asyncHandler(async (req, res) => {
    const result = await cancelCompetition(req.params.id, req.user.id);
    res.status(200).json({
      success: true,
      message: "Competition cancelled.",
      data: result,
    });
  }),
);

router.post(
  "/:id/join",
  validate(joinCompetitionSchema),
  asyncHandler(async (req, res) => {
    const result = await joinCompetition(req.params.id, req.user.id, req.body?.inviteCode);
    res.status(200).json({
      success: true,
      message: "Joined competition.",
      data: result,
    });
  }),
);

router.post(
  "/:id/start",
  asyncHandler(async (req, res) => {
    const result = await startCompetitionAttempt(req.params.id, req.user.id);
    res.status(200).json({
      success: true,
      message: result.resumed ? "Resumed your active attempt." : "Competition started.",
      data: result,
    });
  }),
);

router.put(
  "/:id/attempts/:attemptId/answers",
  validate(saveAttemptAnswersSchema),
  asyncHandler(async (req, res) => {
    const result = await saveCompetitionAttemptAnswers(
      req.params.id,
      req.params.attemptId,
      req.user.id,
      req.body,
    );
    res.status(200).json({
      success: true,
      message: "Answers saved.",
      data: result,
    });
  }),
);

router.post(
  "/:id/submit",
  validate(submitCompetitionAttemptSchema),
  asyncHandler(async (req, res) => {
    const result = await submitCompetitionAttempt(req.params.id, req.user.id, req.body || {});
    res.status(201).json({
      success: true,
      message:
        result.attempt.evaluationStatus === "pending_evaluation"
          ? "Attempt submitted. Coding answers are pending evaluation."
          : "Attempt submitted and graded.",
      data: result,
    });
  }),
);

router.get(
  "/:id/leaderboard",
  asyncHandler(async (req, res) => {
    const leaderboard = await getCompetitionLeaderboard(req.params.id, req.user.id);
    res.status(200).json({ success: true, data: { leaderboard } });
  }),
);

export default router;
