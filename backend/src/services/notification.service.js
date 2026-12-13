import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";

export async function createNotification({
  recipient,
  actor,
  type,
  post = null,
  comment = null,
  dedupeKey,
}) {
  if (!recipient || !actor || String(recipient) === String(actor)) return null;

  try {
    return await Notification.findOneAndUpdate(
      { recipient, dedupeKey },
      {
        $setOnInsert: {
          recipient,
          actor,
          type,
          post,
          comment,
          dedupeKey,
        },
      },
      { upsert: true, returnDocument: "after", runValidators: true },
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    return Notification.findOne({ recipient, dedupeKey });
  }
}

export async function listNotifications(userId, page = 1, limit = 20) {
  const filter = { recipient: userId };
  const skip = (page - 1) * limit;
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate("actor", "name profile.avatar")
      .populate("post", "title status")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);

  return {
    notifications: notifications.map((notification) => ({
      ...notification,
      post:
        notification.post?.status === "active" ? notification.post : null,
    })),
    unreadCount,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      total,
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}

export async function getUnreadNotificationCount(userId) {
  return Notification.countDocuments({ recipient: userId, readAt: null });
}

export async function markNotificationRead(notificationId, userId) {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw new ApiError(400, "Invalid notification ID.");
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { $set: { readAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!notification) throw new ApiError(404, "Notification not found.");
  return notification;
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany(
    { recipient: userId, readAt: null },
    { $set: { readAt: new Date() } },
  );
  return { modifiedCount: result.modifiedCount };
}
