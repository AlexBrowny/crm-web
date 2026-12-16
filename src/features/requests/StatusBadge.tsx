import type { RequestStatus } from "./workflow";

const STYLES: Record<RequestStatus, string> = {
  new: "bg-slate-100 text-slate-600",
  assigned: "bg-violet-100 text-violet-700",
  in_progress: "bg-amber-100 text-amber-700",
  done: "bg-emerald-100 text-emerald-700",
};

interface StatusBadgeProps {
  status: RequestStatus;
  label: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${STYLES[status]}`}
    >
      {label}
    </span>
  );
}
