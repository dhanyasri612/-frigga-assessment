import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";
import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/user.controller.js";
import { updateProfileSchema } from "../validators/user.validator.js";

const router = Router();

router.use(authenticate);

router.get("/me", getMyProfile);

router.patch("/me", validate(updateProfileSchema), updateMyProfile);

export default router;
