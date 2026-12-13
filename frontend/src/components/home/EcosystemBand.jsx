import { Link } from "react-router-dom";
import { Trophy, Orbit, ArrowRight } from "lucide-react";

/**
 * One band at the end of the stream. Competitions and Circles live here instead
 * of in a sidebar that competes with reading.
 */
export default function EcosystemBand({ competitions = [], circles = [] }) {
  if (!competitions.length && !circles.length) return null;

  return (
    <section className="mt-4 grid gap-8 border-t border-line pt-8 sm:grid-cols-2 sm:gap-10">
      {competitions.length > 0 && (
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              <Trophy size={14} aria-hidden="true" />
              Competitions
            </h2>
            <Link
              to="/competitions"
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand transition-opacity hover:opacity-80"
            >
              All <ArrowRight size={12} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-2 divide-y divide-line">
            {competitions.slice(0, 3).map((competition) => (
              <Link
                key={competition._id}
                to={`/competitions/${competition._id}`}
                className="group block py-3"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
                    {competition.title}
                  </p>
                  <span className="shrink-0 text-[11.5px] font-medium capitalize text-ink-muted">
                    {competition.phase}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-ink-faint">
                  {[
                    `${competition.questionCount ?? 0} questions`,
                    competition.durationMinutes ? `${competition.durationMinutes}m` : null,
                    `${competition.participantCount ?? 0} joined`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {circles.length > 0 && (
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              <Orbit size={14} aria-hidden="true" />
              Circles
            </h2>
            <Link
              to="/circles"
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand transition-opacity hover:opacity-80"
            >
              All <ArrowRight size={12} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-2 divide-y divide-line">
            {circles.slice(0, 3).map((circle) => (
              <Link key={circle._id} to={`/circles/${circle._id}`} className="group block py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
                    {circle.name}
                  </p>
                  <span className="shrink-0 text-[11.5px] text-ink-muted">
                    {circle.memberCount} {circle.memberCount === 1 ? "member" : "members"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[12px] text-ink-faint">
                  {circle.matchReason || circle.description || circle.category}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
