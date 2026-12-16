const PALETTE = [
  "from-sky-400 to-blue-600",
  "from-rose-400 to-red-500",
  "from-amber-300 to-orange-500",
  "from-violet-400 to-purple-600",
  "from-emerald-400 to-teal-600",
  "from-fuchsia-400 to-pink-600",
] as const;

const SIZES = {
  sm: "size-8 text-xs",
  md: "size-11 text-sm",
  lg: "size-14 text-base",
} as const;

interface AvatarProps {
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}

/** Цвет берём из имени, чтобы у одного человека он всегда был одинаковым. */
function pickColor(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Avatar({ name, size = "md", className = "" }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white ring-2 ring-white ${pickColor(name)} ${SIZES[size]} ${className}`}
    >
      {initials(name)}
    </span>
  );
}
