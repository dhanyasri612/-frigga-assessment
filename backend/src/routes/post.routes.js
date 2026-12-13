import { Router } from "express";

import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";

import {
  createPostSchema,
  updatePostSchema,
} from "../validators/post.validator.js";

import {
  createPostController,
  getFeedPostsController,
  getDraftPostsController,
  getUserPostsController,
  getExploreOverviewController,
  togglePostLikeController,
  togglePostReactionController,
  updatePostController,
  deletePostController,
  togglePostSaveController,
  getSavedPostsController,
} from "../controllers/post.controller.js";

const router = Router();

router.use(authenticate);

router.post("/", validate(createPostSchema), createPostController);
router.get("/", getFeedPostsController);

// Static routes before /:postId
router.get("/saved", getSavedPostsController);
router.get("/drafts", getDraftPostsController);
router.get("/explore", getExploreOverviewController);
router.get("/user/:userId", getUserPostsController);

router.patch("/:postId/like", togglePostLikeController);
router.patch("/:postId/react", togglePostReactionController);
router.patch("/:postId/save", togglePostSaveController);
router.patch("/:postId", validate(updatePostSchema), updatePostController);
router.delete("/:postId", deletePostController);

export default router;
