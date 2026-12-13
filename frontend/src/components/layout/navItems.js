import {
  Home,
  Compass,
  PenSquare,
  Trophy,
  Orbit,
  Bookmark,
  UserCircle2,
  Settings,
  LogOut,
} from "lucide-react";

/**
 * The seven primary destinations. Order matters: it is the product's IA and the
 * same order is used in the header nav, the mobile bar and the mobile sheet.
 */
export const NAV_ITEMS = [
  { key: "home", label: "Home", path: "/feed", Icon: Home },
  { key: "explore", label: "Explore", path: "/discover", Icon: Compass },
  { key: "create", label: "Create", path: "/create", Icon: PenSquare },
  { key: "competitions", label: "Competitions", path: "/competitions", Icon: Trophy },
  { key: "circles", label: "Circles", path: "/circles", Icon: Orbit },
  { key: "library", label: "Library", path: "/saved", Icon: Bookmark },
  { key: "my-space", label: "My Space", path: "/profile", Icon: UserCircle2 },
];

export const MOBILE_PRIMARY_KEYS = ["home", "explore", "create", "circles"];

export const MOBILE_PRIMARY = NAV_ITEMS.filter((item) =>
  MOBILE_PRIMARY_KEYS.includes(item.key),
);

export const MOBILE_SHEET_ITEMS = NAV_ITEMS.filter(
  (item) => !MOBILE_PRIMARY_KEYS.includes(item.key),
);

export const ACCOUNT_ITEMS = [
  { key: "settings", label: "Settings", path: "/settings/profile", Icon: Settings },
  { key: "network", label: "Network", path: "/network", Icon: UserCircle2 },
  { key: "notifications", label: "Notifications", path: "/notifications", Icon: Home },
  { key: "logout", label: "Log out", Icon: LogOut },
];

/** My Space is the signed-in member's own profile. */
export function resolveNavPath(item, userId) {
  if (item.key === "my-space") return userId ? `/profile/${userId}` : "/login";
  return item.path;
}

export function isPathActive(pathname, path) {
  if (!path) return false;
  if (path === "/feed") return pathname === "/feed";
  if (path.startsWith("/profile/")) return pathname.startsWith("/profile/");
  return pathname === path || pathname.startsWith(`${path}/`);
}
