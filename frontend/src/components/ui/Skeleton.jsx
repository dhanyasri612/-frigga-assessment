export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded-md bg-surface-sunken ${className}`} />;
}

export function SkeletonText({ lines = 2, widths = ["100%", "72%"] }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, index) => (
        <div
          key={index}
          className={`h-3 animate-pulse rounded-md bg-surface-sunken ${
            index === 0 ? "w-full" : index === 1 ? "w-11/12" : "w-2/3"
          }`}
          style={widths[index] ? { width: widths[index] } : undefined}
        />
      ))}
    </div>
  );
}

export function RowSkeleton({ rows = 4 }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 py-4">
          <Skeleton className="h-9 w-9 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className={`h-3 ${index % 2 ? "w-2/5" : "w-3/5"}`} />
            <Skeleton className="h-3 w-4/5" />
          </div>
          <Skeleton className="h-8 w-16" />
        </div>
      ))}
    </div>
  );
}

export function ContributionSkeleton({ lead = false }) {
  return (
    <div className="py-8">
      <Skeleton className={`${lead ? "h-8" : "h-6"} w-3/5`} />
      <div className="mt-3 space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-11/12" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Skeleton className="h-9 w-9 rounded-full" />
        <Skeleton className="h-3 w-32" />
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="py-5">
          <Skeleton className={`mb-2 h-4 ${index % 2 ? "w-1/2" : "w-2/3"}`} />
          <Skeleton className="h-3 w-5/6" />
          <div className="mt-3 flex gap-2">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
