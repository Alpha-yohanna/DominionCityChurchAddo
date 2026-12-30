import type { Metadata, Viewport } from "next";
import { Manrope, Source_Serif_4 } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { PreviewBanner } from "@/components/shared/preview-banner";
import "./globals.css";

const body = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const display = Source_Serif_4({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Dominion City Addo Road",
    template: "%s · Dominion City Addo Road",
  },
  description: "Member app for Dominion City Addo Road — service check-in, church updates and member care.",
  applicationName: "Dominion City Church Attendance App",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#06183d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={`${body.variable} ${display.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <PreviewBanner />
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
