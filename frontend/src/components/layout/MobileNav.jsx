import { Link, useLocation, useNavigate } from "react-router-dom";
import { Compass, Orbit, Home, PenSquare, LogOut, ArrowRight } from "lucide-react";

import useAuthStore from "../../store/authStore";
import Avatar from "../common/Avatar";
import Sheet from "../ui/Sheet";
import { ACCOUNT_ITEMS, MOBILE_PRIMARY, MOBILE_SHEET_ITEMS, isPathActive, resolveNavPath } from "./navItems";
import { logoutUser } from "../../services/authService";
import toast from "react-hot-toast";

const BAR_ICONS = {
  home: Home,
  explore: Compass,
  create: PenSquare,
  circles: Orbit,
};

export default function MobileNav({ menuOpen, onCloseMenu }) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const userId = user?._id || user?.id;
  const userName = user?.name || "Member";

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      toast.error("Unable to revoke the session. You have been logged out locally.");
    } finally {
      onCloseMenu?.();
      navigate("/login");
    }
  };

  return (
    <>
      <nav
        aria-label="Primary mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="flex">
          {MOBILE_PRIMARY.map((item) => {
            const path = resolveNavPath(item, userId);
            const active = isPathActive(location.pathname, path);
            const Icon = BAR_ICONS[item.key] || item.Icon;
            return (
              <Link
                key={item.key}
                to={path}
                aria-current={active ? "page" : undefined}
                className={[
                  "flex min-h-[52px] flex-1 flex-col items-center justify-center gap-1 py-2",
                  "text-[10.5px] font-semibold transition-colors",
                  active ? "text-brand" : "text-ink-muted",
                ].join(" ")}
              >
                <Icon size={19} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <Sheet
        open={menuOpen}
        onClose={onCloseMenu}
        side="right"
        title="Navigate"
        width="max-w-[20rem]"
      >
        <div className="flex items-center gap-3 border-b border-line pb-4">
          <Avatar src={user?.profile?.avatar} name={userName} size="md" />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-ink">{userName}</p>
            <p className="truncate text-[12.5px] text-ink-muted">{user?.email || "ConnectMinds member"}</p>
          </div>
        </div>

        <div className="divide-y divide-line">
          {MOBILE_SHEET_ITEMS.map((item) => {
            const path = resolveNavPath(item, userId);
            const Icon = item.Icon;
            return (
              <Link
                key={item.key}
                to={path}
                onClick={onCloseMenu}
                className="flex items-center gap-3 py-3 text-[14px] font-medium text-ink"
              >
                <Icon size={17} className="text-ink-muted" aria-hidden="true" />
                <span className="flex-1">{item.label}</span>
                <ArrowRight size={14} className="text-ink-faint" aria-hidden="true" />
              </Link>
            );
          })}
        </div>

        <div className="mt-4 border-t border-line pt-2">
          {ACCOUNT_ITEMS.filter((item) => item.key !== "logout").map((item) => {
            const Icon = item.Icon;
            return (
              <Link
                key={item.key}
                to={item.path}
                onClick={onCloseMenu}
                className="flex items-center gap-3 py-3 text-[13.5px] font-medium text-ink-muted"
              >
                <Icon size={16} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 py-3 text-left text-[13.5px] font-medium text-danger"
          >
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </div>
      </Sheet>
    </>
  );
}
