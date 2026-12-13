import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Heart, MessageCircle, UserPlus } from "lucide-react";
import toast from "react-hot-toast";

import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../services/notificationService";
import PageIntro from "../../components/ui/PageIntro";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { ListSkeleton } from "../../components/ui/Skeleton";
import { formatRelativeTime } from "../../utils/format";

const ICONS = {
  like: Heart,
  comment: MessageCircle,
  reply: MessageCircle,
  follow: UserPlus,
};

const MESSAGES = {
  like: "liked your post.",
  comment: "commented on your post.",
  reply: "replied to your comment.",
  follow: "started following you.",
};

const notifyNavigation = () =>
  window.dispatchEvent(new Event("connectminds:notifications-changed"));

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async (page = 1, append = false) => {
    try {
      setError("");
      if (append) setLoadingMore(true);
      else setLoading(true);
      const response = await getNotifications(page);
      const result = response.data;
      setNotifications((previous) =>
        append
          ? [...previous, ...(result.notifications || [])]
          : result.notifications || [],
      );
      setUnreadCount(result.unreadCount || 0);
      setPagination(result.pagination || null);
    } catch {
      setError("Unable to load notifications. Please try again.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    const timerId = window.setTimeout(() => loadNotifications(), 0);
    return () => window.clearTimeout(timerId);
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    const notification = notifications.find((item) => item._id === id);
    if (!notification || notification.readAt) return;
    try {
      await markNotificationRead(id);
      setNotifications((previous) =>
        previous.map((item) =>
          item._id === id ? { ...item, readAt: new Date().toISOString() } : item,
        ),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      notifyNavigation();
    } catch {
      toast.error("Unable to mark notification as read.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      const readAt = new Date().toISOString();
      setNotifications((previous) =>
        previous.map((item) => ({ ...item, readAt: item.readAt || readAt })),
      );
      setUnreadCount(0);
      notifyNavigation();
      toast.success("Notifications marked as read.");
    } catch {
      toast.error("Unable to mark notifications as read.");
    }
  };

  return (
    <div>
      <PageIntro
        title="Notifications"
        description={
          unreadCount > 0
            ? `${unreadCount} unread ${unreadCount === 1 ? "notification" : "notifications"}.`
            : "Appreciations, comments and new followers on your contributions."
        }
        actions={
          unreadCount > 0 ? (
            <Button variant="secondary" onClick={handleMarkAllRead}>
              Mark all as read
            </Button>
          ) : null
        }
      />

      {loading ? (
        <ListSkeleton rows={5} />
      ) : error ? (
        <div className="flex flex-wrap items-center gap-3 border-y border-line py-4">
          <p role="alert" className="text-[13px] text-danger">{error}</p>
          <Button size="sm" variant="secondary" onClick={() => loadNotifications()}>
            Retry
          </Button>
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="When someone appreciates, comments on or follows you, it will appear here."
        />
      ) : (
        <>
          <div className="divide-y divide-line">
            {notifications.map((notification) => {
              const Icon = ICONS[notification.type] || Bell;
              const actorId = notification.actor?._id;
              const target = notification.post?._id
                ? `/feed#post-${notification.post._id}`
                : actorId
                  ? `/profile/${actorId}`
                  : "/notifications";

              return (
                <Link
                  key={notification._id}
                  to={target}
                  onClick={() => handleMarkRead(notification._id)}
                  className={[
                    "flex items-start gap-3 py-4 transition-colors hover:bg-surface-muted/60",
                    notification.readAt ? "" : "bg-brand-soft/30",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                      notification.readAt
                        ? "bg-surface-sunken text-ink-muted"
                        : "bg-brand-soft text-brand",
                    ].join(" ")}
                  >
                    <Icon size={15} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] leading-relaxed text-ink-soft">
                      <strong className="font-semibold text-ink">
                        {notification.actor?.name || "A ConnectMinds member"}
                      </strong>{" "}
                      {MESSAGES[notification.type] || "interacted with you."}
                      {notification.post?.title && (
                        <span className="font-medium text-ink">
                          {" "}{notification.post.title}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-ink-faint">
                      {formatRelativeTime(notification.createdAt)}
                    </span>
                  </span>
                  {!notification.readAt && (
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                      aria-label="Unread"
                    />
                  )}
                </Link>
              );
            })}
          </div>
          {pagination?.hasNextPage && (
            <div className="flex justify-center border-t border-line py-5">
              <Button
                variant="secondary"
                loading={loadingMore}
                onClick={() => loadNotifications(pagination.currentPage + 1, true)}
              >
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
