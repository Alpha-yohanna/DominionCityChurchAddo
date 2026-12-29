import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/shared/form-alert";
import { PrintButton } from "@/components/shared/print-button";
import { requireCapability, toActor } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { formatLongDate, formatTimeRange } from "@/lib/datetime";
import { getCheckInUrl, renderQrSvg } from "@/lib/qr/render";
import { isLocalOnlyUrl } from "@/lib/qr/scan";

export const metadata: Metadata = { title: "QR poster" };

export default async function QrPosterPage({ params }: PageProps<"/admin/services/[id]/qr">) {
  const { id } = await params;
  const user = await requireCapability("services:manage", `/admin/services/${id}/qr`);
  const actor = toActor(user);
  const repo = getRepository();
  const [service, token] = await Promise.all([repo.getService(actor, id), repo.getActiveQrToken(actor, id)]);
  if (!service) notFound();
  if (!token) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">This service has no active QR code.</p>
        <Button asChild variant="outline">
          <Link href={`/admin/services/${id}`}>Back to service</Link>
        </Button>
      </div>
    );
  }
  const url = await getCheckInUrl(token.id);
  const svg = await renderQrSvg(url);

  return (
    <div className="space-y-6">
      <div className="no-print flex items-center justify-between gap-3">
        <Link href={`/admin/services/${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> Back to service
        </Link>
        <PrintButton />
      </div>
      {isLocalOnlyUrl(url) && (
        <FormAlert className="no-print">
          <strong>Don&apos;t print this poster yet.</strong> Its code points to this computer, so phones can&apos;t open it. Set{" "}
          <code className="font-semibold">NEXT_PUBLIC_APP_URL</code> to the app&apos;s public address first.
        </FormAlert>
      )}
      <article className="mx-auto flex max-w-xl flex-col items-center rounded-xl border bg-white px-6 py-10 text-center sm:px-8 print:border-0">
        <Logo />
        <h1 className="mt-8 font-heading text-4xl leading-[1.05] font-extrabold text-brand-navy">{service.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {formatLongDate(service.startsAt)} · {formatTimeRange(service.startsAt, service.endsAt)}
        </p>
        <div
          className="mt-8 w-full max-w-sm [&>svg]:h-auto [&>svg]:w-full"
          role="img"
          aria-label={`QR code for ${service.title}`}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="mt-6 font-heading text-2xl font-bold text-brand-navy">Scan with your phone camera to check in</p>
        <p className="mt-1 text-sm text-muted-foreground">New here? Scan anyway — you can join in under a minute.</p>
      </article>
    </div>
  );
}
