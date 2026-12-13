import { Link, useLocation } from "react-router-dom";
import useAuthStore from "../../store/authStore";
import { NAV_ITEMS, isPathActive, resolveNavPath } from "./navItems";

/**
 * Second header row: the seven destinations as quiet text links.
 * Active item is navy with a 2px brand underline that sits on the header rule.
 */
export default function PrimaryNav() {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const userId = user?._id || user?.id;

  return (
    <nav aria-label="Primary" className="hidden border-b border-line bg-surface lg:block">
      <div className="cm-shell flex h-10 items-stretch justify-center gap-7">
        {NAV_ITEMS.map((item) => {
          const path = resolveNavPath(item, userId);
          const active = isPathActive(location.pathname, path);
          return (
            <Link
              key={item.key}
              to={path}
              aria-current={active ? "page" : undefined}
              className={[
                "relative flex items-center border-b-2 text-[13px] font-semibold",
                "transition-colors duration-150",
                active
                  ? "border-brand text-ink"
                  : "border-transparent text-ink-muted hover:border-line-strong hover:text-ink",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
