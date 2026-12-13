import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, BookOpen, Compass, Users } from "lucide-react";

const BRAND_POINTS = [
  { icon: Compass, label: "Connect", text: "Find people who share your curiosity." },
  { icon: BookOpen, label: "Share", text: "Turn what you learn into something useful." },
  { icon: Users, label: "Grow", text: "Build skills together, one idea at a time." },
];

export default function AuthShell({
  title,
  description,
  backTo,
  backLabel = "Back",
  children,
  footer,
  width = "max-w-(--container-auth)",
}) {
  return (
    <div className="min-h-screen bg-surface-muted lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(32rem,0.96fr)]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-ink px-10 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-36 -top-40 h-[28rem] w-[28rem] rounded-full border border-white/[0.08]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-[19rem] w-[19rem] rounded-full border border-accent/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 -left-40 h-[34rem] w-[34rem] rounded-full border border-white/[0.07]"
        />

        <Link
          to="/login"
          className="relative z-10 inline-flex w-fit items-center gap-3"
          aria-label="ConnectMinds sign in"
        >
          <img src="/ConnectMinds-logo.svg" alt="" className="h-10 w-10" />
          <span className="font-display text-xl font-extrabold tracking-tight">ConnectMinds</span>
        </Link>

        <div className="relative z-10 my-14 max-w-xl">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            Connect · Share · Grow
          </p>
          <h1 className="max-w-lg font-display text-4xl font-bold leading-[1.13] tracking-tight text-white xl:text-5xl">
            Knowledge grows
            <br />
            when it moves.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-slate-300">
            A home for the ideas, resources and people that help you keep learning.
          </p>

          <div className="mt-10 max-w-md divide-y divide-white/10 border-y border-white/10">
            {BRAND_POINTS.map(({ icon: Icon, label, text }) => (
              <div key={label} className="flex items-center gap-3 py-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-accent">
                  <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <p className="min-w-0 text-[13px] leading-5 text-slate-300">
                  <span className="mr-2 font-semibold text-white">{label}</span>
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-[12px] text-slate-400">
          A thoughtful space to learn in public and build together.
        </p>
      </aside>

      <section className="flex min-h-screen flex-col bg-surface-muted px-4 py-5 sm:px-8 sm:py-8 lg:bg-white lg:px-10 xl:px-16">
        <header className="flex h-10 shrink-0 items-center lg:hidden">
          <Link to="/login" className="inline-flex items-center gap-2.5" aria-label="ConnectMinds">
            <img src="/ConnectMinds-logo.svg" alt="" className="h-8 w-8" />
            <span className="font-display text-[15px] font-extrabold tracking-tight text-ink">
              ConnectMinds
            </span>
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center py-8 lg:py-12">
          <div className={`w-full ${width}`}>
            {backTo && (
              <Link
                to={backTo}
                className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted transition-colors hover:text-brand"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                {backLabel}
              </Link>
            )}

            <div className="rounded-2xl border border-line bg-white p-5 shadow-panel sm:p-7 lg:border-transparent lg:p-0 lg:shadow-none">
              <div className="mb-6">
                <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-brand">
                  Your learning community
                </p>
                <h2 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
                  {title}
                </h2>
                {description && (
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">
                    {description}
                  </p>
                )}
              </div>

              {children}

              {footer && (
                <div className="mt-6 border-t border-line pt-5 text-center text-[13px] text-ink-muted lg:border-0 lg:pt-0">
                  {footer}
                </div>
              )}
            </div>
          </div>
        </main>

        <footer className="flex shrink-0 items-center justify-center gap-1.5 py-2 text-[10.5px] font-medium tracking-wide text-ink-faint">
          <span>ConnectMinds</span>
          <span aria-hidden="true">·</span>
          <span>Connect · Share · Grow</span>
          <ArrowUpRight size={11} aria-hidden="true" />
        </footer>
      </section>
    </div>
  );
}
