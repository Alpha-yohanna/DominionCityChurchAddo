import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  featured = false,
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  tone?: "default" | "success" | "warning" | "brand";
  /** The one figure on the page that matters most: solid brand blue. */
  featured?: boolean;
  /** Makes the whole card a link to the matching list. */
  href?: string;
}) {
  const toneClass = {
    default: "bg-muted text-muted-foreground",
    brand: "bg-brand-50 text-brand",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
  }[tone];
  const cls = cn("surface flex flex-col p-4 sm:p-6", featured && "border-brand bg-brand text-white");
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("min-w-0 text-[0.8125rem] leading-snug font-medium", featured ? "text-white/85" : "text-muted-foreground")}>{label}</p>
        {Icon && (
          <span className={cn("inline-flex size-8 shrink-0 max-[359px]:hidden items-center justify-center rounded-lg", featured ? "bg-white/15 text-white" : toneClass)}>
            <Icon className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <p className={cn("tabular mt-3 font-heading text-[1.75rem] leading-none font-extrabold break-words sm:text-4xl", featured ? "text-white" : "text-brand-navy")}>{value}</p>
      {hint && <p className={cn("mt-auto pt-3 text-xs leading-relaxed", featured ? "text-white/85" : "text-muted-foreground")}>{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className={cn(cls, "surface-link", featured && "hover:border-brand")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
