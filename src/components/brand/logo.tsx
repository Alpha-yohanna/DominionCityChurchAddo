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
}: {
  className?: string;
  tone?: "dark" | "light";
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3 text-left", className)}>
      <LogoMark onDark={tone === "light"} />
      {!compact && (
        <span aria-hidden className="flex flex-col gap-1 font-heading text-[0.9rem] leading-none font-extrabold whitespace-nowrap uppercase">
          <span className={tone === "light" ? "text-white" : "text-brand-navy"}>Dominion City</span>
          <span className={tone === "light" ? "text-brand-200" : "text-brand"}>Addo Road</span>
        </span>
      )}
      <span className="sr-only">Dominion City Addo Road</span>
    </span>
  );
}
