import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";
import {
  getMyProfile,
  updateMyProfile,
  getPublicProfileController,
  searchUsersController,
  getSuggestionsUserController,
} from "../controllers/user.controller.js";
import { updateProfileSchema } from "../validators/user.validator.js";
import {
  followUserController,
  unfollowUserController,
  getFollowersController,
  getFollowingController,
} from "../controllers/follow.controller.js";

const router = Router();

router.use(authenticate);

router.get("/me", getMyProfile);
router.patch("/me", validate(updateProfileSchema), updateMyProfile);

// Static paths before /:userId to avoid param capture
router.get("/suggestions", getSuggestionsUserController);
router.get("/search", searchUsersController);

// Per-user follow actions
router.post("/:userId/follow", followUserController);
router.delete("/:userId/follow", unfollowUserController);
router.get("/:userId/followers", getFollowersController);
router.get("/:userId/following", getFollowingController);

// Public profile — last so the above routes match first
router.get("/:userId", getPublicProfileController);

export default router;
