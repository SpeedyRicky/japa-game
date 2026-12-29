import type { NextConfig } from "next";

// Security headers for every page. The content policy allows only this site, plus the analytics and leaderboard
// hosts when they are switched on (see .env.example). 'unsafe-inline' scripts: Next.js's own inline bootstrap.
const env = process.env;
const origin = (u?: string) => { try { return u ? new URL(u).origin : ""; } catch { return ""; } };
const plausible = env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ? "https://plausible.io" : "";
const posthog = env.NEXT_PUBLIC_POSTHOG_KEY ? origin(env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com") : "";
const supabase = origin(env.NEXT_PUBLIC_SUPABASE_URL);
const dev = env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${plausible} ${dev ? "'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:", // your own songs play from blob: URLs
  "font-src 'self' data:",
  `connect-src 'self' data: blob: ${plausible} ${posthog} ${supabase}`, // the 3D models unpack their textures as blob:
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // No upgrade-insecure-requests: HSTS already keeps the live site on https, and Safari applies the upgrade even to
  // http://localhost, which stops the game loading in local and CI runs.
].map((d) => d.replace(/\s+/g, " ").trim()).join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The recorded voice lines never change under the same name: let browsers keep them.
      { source: "/voice/:voice(m1|m2|f1|f2)/:file", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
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
