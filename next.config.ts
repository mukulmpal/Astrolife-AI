import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: false,
  serverExternalPackages: ["pdfkit", "@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: {
    "/api/generate-pdf": ["./src/assets/fonts/**/*"],
    "/api/reports/generate-pdf": [
      "./src/assets/fonts/**/*",
      "./node_modules/@sparticuz/chromium/**/*",
      "./node_modules/puppeteer-core/**/*",
    ],
    "/api/reports/send-email": ["./src/assets/fonts/**/*"],
    "/api/astro/rectify/pdf": ["./src/assets/fonts/**/*"],
  },
  outputFileTracingExcludes: {
    "/api/generate-pdf": [
      "./node_modules/@sparticuz/**",
      "./node_modules/puppeteer-core/**",
    ],
    "/api/reports/send-email": [
      "./node_modules/@sparticuz/**",
      "./node_modules/puppeteer-core/**",
    ],
    "/api/astro/**": [
      "./node_modules/@sparticuz/**",
      "./node_modules/puppeteer-core/**",
    ],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  async redirects() {
    return [
      {
        source: "/dashboard/transit-ripple",
        destination: "/dashboard/transits/ripple",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/dashboard/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate, max-age=0" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
      {
        source: "/dashboard",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate, max-age=0" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
      {
        source: "/dashboard/report/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate, max-age=0" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
    ];
  },
};

export default nextConfig;
