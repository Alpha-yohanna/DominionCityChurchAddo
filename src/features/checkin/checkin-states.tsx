import Link from "next/link";
import { CircleCheckBig, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatTime } from "@/lib/datetime";

export function CheckInSuccess({
  checkedInAt,
  firstVisit,
  alreadyCheckedIn,
  firstName,
}: {
  checkedInAt: string;
  firstVisit?: boolean;
  alreadyCheckedIn?: boolean;
  firstName?: string;
}) {
  return (
    <div className="text-center" role="status">
      <span className="mx-auto mb-5 inline-flex size-20 items-center justify-center rounded-full bg-success-soft text-success animate-in fade-in-0 zoom-in-75 duration-500 ease-out">
        <CircleCheckBig className="size-10" aria-hidden />
      </span>
      <h2 className="display-type text-[1.75rem] text-brand-navy">
        {firstVisit ? `Welcome to the family${firstName ? `, ${firstName}` : ""}!` : alreadyCheckedIn ? "You're already checked in" : "You're checked in"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {alreadyCheckedIn ? "We recorded your attendance at " : "Attendance recorded at "}
        <strong className="font-semibold text-brand-navy">{formatTime(checkedInAt)}</strong>.
      </p>
      <p className="mt-3 text-sm text-brand-navy">
        {firstVisit
          ? "We're so glad you joined us today. Someone from our welcome team will be in touch."
          : "Thank you for worshipping with us today. God bless you!"}
      </p>
      <p className="sr-only">Checked in {formatDateTime(checkedInAt)}</p>
      <Button asChild variant="outline" size="lg" className="mt-6 w-full">
        <Link href="/home">Go to my home page</Link>
      </Button>
    </div>
  );
}

export function CheckInNotice({
  icon: Icon,
  tone,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  tone: "info" | "warning" | "danger";
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const toneCls = {
    info: "bg-brand-50 text-brand",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-destructive",
  }[tone];
  return (
    <div className="text-center">
      <span className={`mx-auto mb-4 inline-flex size-12 items-center justify-center rounded-full ${toneCls}`}>
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="font-heading text-xl font-bold text-brand-navy">{title}</h2>
      {children && <div className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
