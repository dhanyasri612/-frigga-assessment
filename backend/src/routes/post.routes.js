import { Router } from "express";

import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";

//import { createPostController } from "../controllers/post.controller.js";
import {
  createPostSchema,
  updatePostSchema,
} from "../validators/post.validator.js";


import {
  createPostController,
  getFeedPostsController,
  togglePostLikeController,
  updatePostController,
  deletePostController,
  togglePostSaveController,
  getSavedPostsController,
} from "../controllers/post.controller.js";

const router = Router();

// All post routes require authentication.
router.use(authenticate);

// Create a new post.
router.post("/", validate(createPostSchema), createPostController);
router.get("/", getFeedPostsController);

// Saved posts — must be before /:postId to avoid param capture
router.get("/saved", getSavedPostsController);

router.patch("/:postId/like", togglePostLikeController);
router.patch("/:postId/save", togglePostSaveController);
router.patch("/:postId", validate(updatePostSchema), updatePostController);
router.delete("/:postId", deletePostController);

export default router;
