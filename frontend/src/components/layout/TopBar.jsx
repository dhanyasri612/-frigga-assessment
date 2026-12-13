import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  ChevronDown,
  Menu as MenuIcon,
  UserCircle2,
  Bookmark,
  Settings,
  LogOut,
} from "lucide-react";

import useAuthStore from "../../store/authStore";
import Avatar from "../common/Avatar";
import Menu from "../ui/Menu";
import { IconButton } from "../ui/Button";
import { logoutUser } from "../../services/authService";
import { getUnreadNotificationCount } from "../../services/notificationService";
import toast from "react-hot-toast";

export default function TopBar({ onOpenMenu }) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);

  const [query, setQuery] = useState("");
  const [unreadCount, setUnreadCount] = useState(null);
  const [unreadCountError, setUnreadCountError] = useState(false);

  const userId = user?._id || user?.id;
  const userName = user?.name || "Member";

  const handleSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    if (term) navigate(`/discover?q=${encodeURIComponent(term)}`);
  };

  useEffect(() => {
    let active = true;
    const loadUnreadCount = async () => {
      try {
        const response = await getUnreadNotificationCount();
        if (active) {
          setUnreadCount(response.data?.count ?? 0);
          setUnreadCountError(false);
        }
      } catch {
        if (active) {
          setUnreadCount(null);
          setUnreadCountError(true);
        }
      }
    };
    const handleNotificationChange = () => loadUnreadCount();
    loadUnreadCount();
    window.addEventListener("connectminds:notifications-changed", handleNotificationChange);
    const intervalId = window.setInterval(loadUnreadCount, 60_000);
    return () => {
      active = false;
      window.removeEventListener(
        "connectminds:notifications-changed",
        handleNotificationChange,
      );
      window.clearInterval(intervalId);
    };
  }, [location.pathname, userId]);

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      toast.error("Unable to revoke the session. You have been logged out locally.");
    } finally {
      navigate("/login");
    }
  };

  const onNotifications = location.pathname === "/notifications";

  const profileMenu = (
    <Menu
      align="end"
      width="min-w-[14rem]"
      label="Account menu"
      items={[
        { id: "name", heading: userName },
        { id: "space", label: "My Space", icon: UserCircle2, onSelect: () => navigate(userId ? `/profile/${userId}` : "/login") },
        { id: "library", label: "Library", icon: Bookmark, onSelect: () => navigate("/saved") },
        { id: "settings", label: "Settings", icon: Settings, onSelect: () => navigate("/settings/profile") },
        { id: "sep", separator: true },
        { id: "logout", label: "Log out", icon: LogOut, destructive: true, onSelect: handleLogout },
      ]}
      trigger={
        <button
          type="button"
          aria-label="Account menu"
          className="flex items-center gap-1.5 rounded-md py-1 pl-1 pr-1.5 transition-colors hover:bg-surface-muted"
        >
          <Avatar src={user?.profile?.avatar} name={userName} size="xs" />
          <span className="hidden max-w-[7rem] truncate text-[13px] font-semibold text-ink lg:block">
            {userName.split(" ")[0]}
          </span>
          <ChevronDown size={14} className="hidden text-ink-muted lg:block" aria-hidden="true" />
        </button>
      }
    />
  );

  return (
    <div className="border-b border-line bg-surface">
      <div className="cm-shell grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Link
          to="/feed"
          className="flex shrink-0 items-center gap-2.5 justify-self-start"
          aria-label="ConnectMinds home"
        >
          <img src="/ConnectMinds-logo.svg" alt="" className="h-7 w-7" />
          <span className="hidden font-display text-[15px] font-extrabold tracking-tight text-ink md:block">
            ConnectMinds
          </span>
        </Link>

        <form
          onSubmit={handleSearch}
          role="search"
          className="hidden w-[26rem] justify-self-center md:block"
        >
          <div className="relative w-full">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search knowledge, people, circles"
              aria-label="Search ConnectMinds"
              className="h-9 w-full rounded-md border border-line bg-surface-muted pl-9 pr-3 text-[13px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15"
            />
          </div>
        </form>

        <div className="col-start-3 flex items-center gap-1 justify-self-end">
          <Link
            to="/discover"
            aria-label="Search"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink md:hidden"
          >
            <Search size={18} aria-hidden="true" />
          </Link>

          <Link
            to="/notifications"
            aria-label={
              unreadCountError
                ? "Notifications, unread count unavailable"
                : unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
            }
            title={unreadCountError ? "Unread count unavailable" : undefined}
            aria-current={onNotifications ? "page" : undefined}
            className={[
              "relative inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors",
              onNotifications
                ? "bg-brand-soft text-brand"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink",
            ].join(" ")}
          >
            <Bell size={18} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-danger px-1 text-center text-[9px] font-bold leading-4 text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          <div className="mx-0.5 hidden h-6 w-px bg-line sm:block" />

          {profileMenu}

          <IconButton
            label="Open navigation"
            icon={MenuIcon}
            onClick={onOpenMenu}
            className="lg:hidden"
          />
        </div>
      </div>
    </div>
  );
}
