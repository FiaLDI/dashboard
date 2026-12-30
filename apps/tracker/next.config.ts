import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  distDir: process.env["NEXT_DIST_DIR"] || ".next",
  allowedDevOrigins: ['127.0.0.1', '192.168.1.182', '0.0.0.0'],
  experimental: {
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
};

export default nextConfig;
