import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { QrScanner } from "@/features/checkin/qr-scanner";
import { requireMember } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Scan to check in" };

export default async function ScanPage() {
  await requireMember("/scan");
  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageHeader title="Scan to check in" description="Point your camera at the service QR code displayed at the entrance." />
      <QrScanner />
    </div>
  );
}
