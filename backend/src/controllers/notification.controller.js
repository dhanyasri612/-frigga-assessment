import asyncHandler from "../utils/asyncHandler.js";
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notification.service.js";

const parsePage = (value) => Math.max(1, Number.parseInt(value, 10) || 1);
const parseLimit = (value) =>
  Math.min(50, Math.max(1, Number.parseInt(value, 10) || 20));

export const getNotificationsController = asyncHandler(async (req, res) => {
  const result = await listNotifications(
    req.user.id,
    parsePage(req.query.page),
    parseLimit(req.query.limit),
  );
  res.status(200).json({
    success: true,
    message: "Notifications retrieved successfully.",
    data: result,
  });
});

export const getUnreadNotificationCountController = asyncHandler(
  async (req, res) => {
    const count = await getUnreadNotificationCount(req.user.id);
    res.status(200).json({
      success: true,
      message: "Unread notification count retrieved successfully.",
      data: { count },
    });
  },
);

export const markNotificationReadController = asyncHandler(
  async (req, res) => {
    const notification = await markNotificationRead(
      req.params.notificationId,
      req.user.id,
    );
    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      data: { notification },
    });
  },
);

export const markAllNotificationsReadController = asyncHandler(
  async (req, res) => {
    const result = await markAllNotificationsRead(req.user.id);
    res.status(200).json({
      success: true,
      message: "Notifications marked as read.",
      data: result,
    });
  },
);
