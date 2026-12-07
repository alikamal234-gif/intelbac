import type { NextConfig } from "next";

const BACKEND_PROXY_TARGET = (
  process.env.BACKEND_PROXY_TARGET || "http://localhost:8000"
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  reactStrictMode: true,
  async rewrites() {
    if (process.env.VERCEL) return [];
    return [
      {
        source: "/api/v1/:path*",
        destination: `${BACKEND_PROXY_TARGET}/api/v1/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/api/v1/images/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
        pathname: "/api/v1/images/**",
      },
    ],
  },
};

export default nextConfig;
