import { Router } from "express";

import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";

import {
  createCommentController,
  getPostCommentsController,
  deleteCommentController,
  updateCommentController,
  replyToCommentController,
  getRepliesController,
  toggleCommentLikeController,
} from "../controllers/comment.controller.js";

import { createCommentSchema, updateCommentSchema } from "../validators/comment.validator.js";

const router = Router();

router.use(authenticate);

router.post("/:postId", validate(createCommentSchema), createCommentController);

router.get("/:postId", getPostCommentsController);

router.post("/:postId/reply/:commentId", validate(createCommentSchema), replyToCommentController);

router.get("/:commentId/replies", getRepliesController);

router.patch("/:commentId/like", toggleCommentLikeController);

router.delete("/:commentId", deleteCommentController);

router.patch("/:commentId", validate(updateCommentSchema), updateCommentController);

export default router;
