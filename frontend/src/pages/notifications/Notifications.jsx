import { useState } from 'react';
import { Heart, MessageCircle, UserPlus, Bell } from 'lucide-react';

const MOCK_NOTIFICATIONS = [
  {
    id: '1',
    type: 'like',
    actor: 'Priya Sharma',
    message: 'liked your post about React performance.',
    time: '2 minutes ago',
    read: false,
  },
  {
    id: '2',
    type: 'comment',
    actor: 'Arjun Mehta',
    message: 'commented on your tutorial: "Great explanation, really helped me!"',
    time: '15 minutes ago',
    read: false,
  },
  {
    id: '3',
    type: 'follow',
    actor: 'Sneha Reddy',
    message: 'started following you.',
    time: '1 hour ago',
    read: true,
  },
  {
    id: '4',
    type: 'like',
    actor: 'Karthik Iyer',
    message: 'liked your note on data structures.',
    time: '3 hours ago',
    read: true,
  },
  {
    id: '5',
    type: 'comment',
    actor: 'Deepika Nair',
    message: 'replied to your comment: "Totally agree with you on this!"',
    time: '5 hours ago',
    read: true,
  },
  {
    id: '6',
    type: 'follow',
    actor: 'Rahul Verma',
    message: 'started following you.',
    time: '1 day ago',
    read: true,
  },
];

function NotificationIcon({ type }) {
  if (type === 'like') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100">
        <Heart size={16} className="text-rose-600" fill="currentColor" />
      </div>
    );
  }
  if (type === 'comment') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100">
        <MessageCircle size={16} className="text-blue-600" />
      </div>
    );
  }
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-100">
      <UserPlus size={16} className="text-cyan-700" />
    </div>
  );
}

export default function Notifications() {
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          {unreadCount > 0 && (
            <p className="text-sm text-slate-500 mt-0.5">
              {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 transition"
          >
            Mark all as read
          </button>
        )}
      </div>

      {/* List */}
      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Bell size={36} className="mx-auto text-slate-300" />
          <h3 className="mt-4 font-semibold text-slate-800">No notifications yet</h3>
          <p className="mt-2 text-sm text-slate-500">
            When someone likes, comments on, or follows you, it will appear here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {notifications.map((notification, idx) => (
            <button
              key={notification.id}
              onClick={() => markRead(notification.id)}
              className={`flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-slate-50 ${
                idx !== notifications.length - 1 ? 'border-b border-slate-100' : ''
              } ${!notification.read ? 'bg-blue-50/40' : ''}`}
            >
              <NotificationIcon type={notification.type} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">{notification.actor}</span>{' '}
                  {notification.message}
                </p>
                <p className="mt-1 text-xs text-slate-400">{notification.time}</p>
              </div>
              {!notification.read && (
                <div className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
