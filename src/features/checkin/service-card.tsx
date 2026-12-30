import { CalendarDays, Clock } from "lucide-react";
import type { ReactNode } from "react";
import { Skyline } from "@/components/brand/skyline";
import { WindowStateBadge } from "@/components/shared/status-badges";
import { formatLongDate, formatTimeRange } from "@/lib/datetime";
import { CHURCH_FULL_NAME, SERVICE_TYPE_LABELS } from "@/lib/domain/labels";
import type { CheckInWindowState, Service } from "@/lib/domain/types";

export function ServiceCard({
  service,
  windowState,
  children,
}: {
  service: Pick<Service, "title" | "serviceType" | "startsAt" | "endsAt">;
  windowState?: CheckInWindowState;
  children?: ReactNode;
}) {
  return (
    <section className="overflow-hidden surface shadow-lift">
      <div className="relative isolate bg-brand-navy px-6 py-7 text-white">
        <Skyline className="-z-10" />
        <p className="text-sm font-semibold text-brand-200">{CHURCH_FULL_NAME}</p>
        <h1 className="mt-3 display-type text-[1.875rem] break-words text-white">{service.title}</h1>
        <p className="mt-1.5 text-sm text-white/75">{SERVICE_TYPE_LABELS[service.serviceType]}</p>
      </div>
      <div className="space-y-3 px-6 py-6">
        <p className="flex items-center gap-2.5 text-sm text-brand-navy">
          <CalendarDays className="size-4 text-brand" aria-hidden />
          {formatLongDate(service.startsAt)}
        </p>
        <p className="flex items-center gap-2.5 text-sm text-brand-navy">
          <Clock className="size-4 text-brand" aria-hidden />
          {formatTimeRange(service.startsAt, service.endsAt)}
        </p>
        {windowState && (
          <div className="pt-1">
            <WindowStateBadge state={windowState} />
          </div>
        )}
      </div>
      {children && <div className="border-t px-6 py-6">{children}</div>}
    </section>
  );
}
