import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import {
  getNotificationsController,
  getUnreadNotificationCountController,
  markAllNotificationsReadController,
  markNotificationReadController,
} from "../controllers/notification.controller.js";

const router = Router();

router.use(authenticate);
router.get("/", getNotificationsController);
router.get("/unread-count", getUnreadNotificationCountController);
router.patch("/read-all", markAllNotificationsReadController);
router.patch("/:notificationId/read", markNotificationReadController);

export default router;
