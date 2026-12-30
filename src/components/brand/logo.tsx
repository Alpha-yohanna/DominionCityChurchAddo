import Image from "next/image";
import { cn } from "cn";

import logoSrc from "../../../public/brand/logo.png";

/**
 * Church logo mark (public/brand/logo.png, also used as the app icon in
 * src/app/icon.png and src/app/apple-icon.png). The artwork has a white
 * background, so on dark surfaces it sits on a white tile.
 */
export function LogoMark({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center overflow-hidden",
        onDark && "rounded-md bg-white p-1",
        className,
      )}
    >
      <Image src={logoSrc} alt="" className="size-full object-contain" sizes="80px" loading="eager" />
    </span>
  );
}

/** Logo and church name, set as two lines of equal height beside the mark. */
export function Logo({
  className,
  tone = "dark",
  compact = false,
  location,
}: {
  className?: string;
  tone?: "dark" | "light";
  compact?: boolean;
  /** Full place name, e.g. "Addo Road, Lagos". Default: "Addo Road". */
  location?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3 text-left", className)}>
      <LogoMark onDark={tone === "light"} className="size-11" />
      {!compact && (
        <span aria-hidden className="flex flex-col gap-1.5 leading-none whitespace-nowrap uppercase">
          <span className={cn("font-heading text-[0.95rem] font-extrabold", tone === "light" ? "text-white" : "text-brand-navy")}>Dominion City</span>
          <span className={cn("font-medium", location ? "text-[0.625rem] font-semibold tracking-[0.13em] sm:text-[0.6875rem]" : "text-[0.6875rem] tracking-[0.22em]", tone === "light" ? "text-white/85" : "text-brand")}>{location ?? "Addo Road"}</span>
        </span>
      )}
      <span className="sr-only">Dominion City {location ?? "Addo Road"}</span>
    </span>
  );
}
