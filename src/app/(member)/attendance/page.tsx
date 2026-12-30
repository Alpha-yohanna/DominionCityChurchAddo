import type { Metadata } from "next";
import { CalendarCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DateTile } from "@/components/shared/date-tile";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { requireMember, toActor } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { formatDate, formatTime } from "@/lib/datetime";
import { SERVICE_TYPE_LABELS } from "@/lib/domain/labels";

export const metadata: Metadata = { title: "My attendance" };

export default async function AttendancePage() {
  const user = await requireMember("/attendance");
  const records = await getRepository().listOwnAttendance(toActor(user), 52);

  return (
    <div className="space-y-8">
      <PageHeader title="My attendance" description="Services you've checked in to. Only you and authorised church staff can see this." />
      {records.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No check-ins yet"
          description="When you scan the QR code at a service, your attendance will appear here."
        />
      ) : (
        <section className="overflow-hidden surface">
          <p className="border-b px-5 py-4 text-sm text-muted-foreground">
            <strong className="tabular font-semibold text-brand-navy">{records.length}</strong> service{records.length === 1 ? "" : "s"}{" "}
            recorded {records.length === 52 ? "(showing the most recent 52)" : ""}
          </p>
          <ul className="divide-y">
            {records.map((r) => (
              <li key={r.id} className="flex items-center gap-4 px-4 py-4 sm:px-5">
                <DateTile iso={r.service.startsAt} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-brand-navy sm:truncate">{r.service.title}</p>
                  <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
                    {formatDate(r.service.startsAt)} · checked in {formatTime(r.checkedInAt)}
                  </p>
                </div>
                <Badge variant="info" className="hidden shrink-0 sm:inline-flex">
                  {SERVICE_TYPE_LABELS[r.service.serviceType].replace(" Service", "")}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
