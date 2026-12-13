import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { getAdminSummaryController } from "../controllers/admin.controller.js";

const router = Router();

router.use(authenticate, authorize("admin"));
router.get("/summary", getAdminSummaryController);

export default router;
