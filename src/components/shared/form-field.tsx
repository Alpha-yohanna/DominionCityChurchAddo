import type { ReactNode } from "react";
import { cn } from "cn";
import { Label } from "@/components/ui/label";

/**
 * Label + control + hint/error, wired for accessibility. Pass the control's
 * id as `htmlFor`; the control should set aria-describedby={`${id}-msg`} and
 * aria-invalid when `error` is present.
 */
export function FormField({
  htmlFor,
  label,
  error,
  hint,
  children,
  className,
  optional,
}: {
  htmlFor: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
  optional?: boolean;
}) {
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={htmlFor} className="text-sm font-semibold text-brand-navy">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </Label>
      {children}
      {(error || hint) && (
        <p
          id={`${htmlFor}-msg`}
          className={cn("text-[0.8125rem] leading-snug", error ? "text-destructive" : "text-muted-foreground")}
          role={error ? "alert" : undefined}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function fieldA11y(id: string, error?: string) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-msg` : undefined,
  } as const;
}
