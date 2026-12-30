import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Only the official players used by the Media Centre (src/lib/media/providers.ts) may be framed.
  {
    key: "Content-Security-Policy",
    value: "frame-src https://www.youtube-nocookie.com https://www.tiktok.com https://www.instagram.com https://*.facebook.com",
  },
  // The camera is for this site's own QR scanner (/scan) only, never embedded pages.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

// Announcement flyers and video thumbnails are served from this project's public Storage bucket only.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      ...(supabaseUrl ? [new URL("/storage/v1/object/public/announcement-images/**", supabaseUrl)] : []),
      // YouTube covers in the Media Centre.
      new URL("https://i.ytimg.com/vi/**"),
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Flyer uploads are capped at 3 MB (validated server-side); allow multipart overhead.
      bodySizeLimit: "4mb",
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Recovery links carry a one-time token in the URL: never pass it on as a referrer.
      { source: "/reset-password", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
