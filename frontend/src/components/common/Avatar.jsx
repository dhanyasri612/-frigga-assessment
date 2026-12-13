const AVATAR_PALETTE = [
  "bg-blue-100 text-blue-700",
  "bg-cyan-100 text-cyan-800",
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
];

function getInitials(name = "U") {
  return (name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function Avatar({ src, name = "User", size = "md", className = "" }) {
  const sizeClass =
    size === "xs"
      ? "h-7 w-7 text-[10px]"
      : size === "sm"
      ? "h-9 w-9 text-xs"
      : size === "lg"
      ? "h-14 w-14 text-base"
      : size === "xl"
      ? "h-20 w-20 text-xl"
      : "h-10 w-10 text-sm";

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} rounded-full object-cover shrink-0 ring-2 ring-white ${className}`}
      />
    );
  }

  const palette = AVATAR_PALETTE[(name?.charCodeAt(0) || 0) % AVATAR_PALETTE.length];

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center font-bold shrink-0 ${palette} ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
