import "server-only";
import { headers } from "next/headers";
import { publicConfig } from "@/lib/config";

/**
 * Public origin used inside QR codes and password-recovery emails. In
 * production set NEXT_PUBLIC_APP_URL (e.g. https://app.example.org) so neither
 * depends on request headers; the header fallback is for local development.
 */
export async function appOrigin(): Promise<string> {
  if (publicConfig.appUrl) return publicConfig.appUrl.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
