import { cn } from "cn";
import { formatDate, toLocalParts } from "@/lib/datetime";

/** Calendar-style day marker for lists of services. The full date is always written beside it. */
export function DateTile({ iso, className }: { iso: string; className?: string }) {
  return (
    <span aria-hidden className={cn("flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 text-center", className)}>
      <span className="text-[0.6875rem] leading-none font-bold text-brand">{formatDate(iso).split(",")[0]}</span>
      <span className="tabular mt-1 font-heading text-xl leading-none font-extrabold text-brand-navy">{Number(toLocalParts(iso).date.slice(8))}</span>
    </span>
  );
}
