import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  createCircleSchema,
  discussionSchema,
  projectSchema,
  replySchema,
  circleInvitationSchema,
} from "../validators/circle.validator.js";
import {
  createCircle,
  listCircles,
  getCircleById,
  joinCircle,
  leaveCircle,
  addCircleDiscussion,
  addDiscussionReply,
  addCircleProject,
  listCircleInvitations,
  inviteCircleMember,
  respondToCircleInvitation,
} from "../services/circle.service.js";

const router = Router();
router.use(authenticate);

router.get(
  "/invitations",
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const result = await listCircleInvitations(req.user.id, page, 20);
    res.status(200).json({ success: true, data: result });
  }),
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const data = await listCircles(req.user.id, {
      search: req.query.search,
      category: req.query.category,
      mine: req.query.mine,
      page,
      limit: 16,
    });
    res.status(200).json({ success: true, data });
  }),
);

router.post(
  "/:id/invitations",
  validate(circleInvitationSchema),
  asyncHandler(async (req, res) => {
    const result = await inviteCircleMember(
      req.params.id,
      req.user.id,
      req.body.email,
    );
    res.status(201).json({
      success: true,
      message: "Circle invitation sent.",
      data: result,
    });
  }),
);

router.post(
  "/:id/invitations/:decision",
  asyncHandler(async (req, res) => {
    const result = await respondToCircleInvitation(
      req.params.id,
      req.user.id,
      req.params.decision,
    );
    res.status(200).json({
      success: true,
      message: result.accepted ? "Invitation accepted." : "Invitation declined.",
      data: result,
    });
  }),
);

router.post(
  "/",
  validate(createCircleSchema),
  asyncHandler(async (req, res) => {
    const circle = await createCircle(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: "Circle created successfully.",
      data: { circle },
    });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const circle = await getCircleById(req.params.id, req.user.id);
    res.status(200).json({ success: true, data: { circle } });
  }),
);

router.post(
  "/:id/join",
  asyncHandler(async (req, res) => {
    const result = await joinCircle(req.params.id, req.user.id);
    res.status(200).json({ success: true, message: "Joined circle.", data: result });
  }),
);

router.post(
  "/:id/leave",
  asyncHandler(async (req, res) => {
    const result = await leaveCircle(req.params.id, req.user.id);
    res.status(200).json({ success: true, message: "Left circle.", data: result });
  }),
);

router.post(
  "/:id/discussions",
  validate(discussionSchema),
  asyncHandler(async (req, res) => {
    const discussion = await addCircleDiscussion(req.params.id, req.user.id, req.body);
    res.status(201).json({ success: true, message: "Discussion posted.", data: { discussion } });
  }),
);

router.post(
  "/:id/discussions/:discussionId/replies",
  validate(replySchema),
  asyncHandler(async (req, res) => {
    const replies = await addDiscussionReply(
      req.params.id,
      req.params.discussionId,
      req.user.id,
      req.body.content,
    );
    res.status(201).json({ success: true, message: "Reply added.", data: { replies } });
  }),
);

router.post(
  "/:id/projects",
  validate(projectSchema),
  asyncHandler(async (req, res) => {
    const project = await addCircleProject(req.params.id, req.user.id, req.body);
    res.status(201).json({ success: true, message: "Project added.", data: { project } });
  }),
);

export default router;
