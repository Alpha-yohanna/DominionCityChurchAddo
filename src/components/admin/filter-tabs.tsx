import Link from "next/link";
import { cn } from "cn";

export interface FilterTab {
  key: string;
  label: string;
  href: string;
  count?: number;
}

/** Link-based tabs, so each filtered view has its own address. */
export function FilterTabs({ label, tabs, active }: { label: string; tabs: FilterTab[]; active: string }) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1 [scrollbar-width:none]">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={active === t.key ? "page" : undefined}
          className={cn(
            "shrink-0 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-brand-navy",
            active === t.key && "bg-card font-semibold text-brand shadow-card",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="tabular ml-1.5 text-xs opacity-70">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
