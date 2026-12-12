import { Router } from "express";

import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";

import {
  createCommentController,
  getPostCommentsController,
  deleteCommentController,
  updateCommentController,
} from "../controllers/comment.controller.js";

import { createCommentSchema, updateCommentSchema } from "../validators/comment.validator.js";

const router = Router();

router.use(authenticate);

router.post("/:postId", validate(createCommentSchema), createCommentController);

router.get("/:postId", getPostCommentsController);

router.delete("/:commentId", deleteCommentController);

router.patch("/:commentId", validate(updateCommentSchema), updateCommentController);

export default router;
