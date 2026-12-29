import type { ReactNode } from "react";

export function AuthHeading({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-heading text-4xl leading-[1.05] font-extrabold text-brand-navy">{title}</h1>
      {description && <p className="mt-3 text-[0.95rem] leading-relaxed text-muted-foreground">{description}</p>}
    </div>
  );
}
