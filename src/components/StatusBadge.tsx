import type { OrderStatus } from "../shared/types";

export const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  completed: {
    label: "Аяқталды",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
  in_progress: {
    label: "Жөндеуде",
    className: "bg-blue-50 text-blue-700 border border-blue-200",
  },
  pending: {
    label: "Қабылданды",
    className: "bg-amber-50 text-amber-800 border border-amber-200",
  },
  diagnostics: {
    label: "Диагностикада",
    className: "bg-sky-50 text-sky-700 border border-sky-200",
  },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
