import type { ReactNode } from "react";

export function AuthHeading({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="display-type text-[2.25rem] text-brand-navy sm:text-[2.625rem]">{title}</h1>
      {description && <p className="mt-3 text-[0.95rem] leading-relaxed text-muted-foreground">{description}</p>}
    </div>
  );
}
