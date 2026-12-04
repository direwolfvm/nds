import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Content is read from disk at runtime (server only); make sure the
  // standalone bundle carries it.
  outputFileTracingIncludes: { "/**": ["./content/**/*", "./media/manifest.yaml"] },
  serverExternalPackages: ["@google-cloud/firestore", "@google-cloud/storage"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default config;
