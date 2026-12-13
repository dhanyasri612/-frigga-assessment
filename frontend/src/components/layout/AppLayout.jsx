import { useState } from "react";
import { Outlet } from "react-router-dom";

import TopBar from "./TopBar";
import PrimaryNav from "./PrimaryNav";
import MobileNav from "./MobileNav";

/**
 * Shared shell for every authenticated route:
 *  - row 1 (56px): wordmark, global search, notifications, account
 *  - row 2 (40px): the seven primary destinations
 *  - mobile: 56px header + four-item bottom bar + navigation sheet
 */
export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-surface-muted">
      <header className="sticky top-0 z-40 bg-surface">
        <TopBar onOpenMenu={() => setMenuOpen(true)} />
        <PrimaryNav />
      </header>

      <main className="cm-shell pb-24 pt-6 sm:pt-8 lg:pb-14">
        <Outlet />
      </main>

      <MobileNav menuOpen={menuOpen} onCloseMenu={() => setMenuOpen(false)} />
    </div>
  );
}
