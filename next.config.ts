import type { NextConfig } from "next";

// Fully static, local-first app: no server, no API routes.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
