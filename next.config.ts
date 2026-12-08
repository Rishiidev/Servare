import type { NextConfig } from "next";

// Fully static, local-first app: no server, no API routes.
// DEMO_BASE builds the embeddable website demo under a sub-path (see scripts/build-demo.sh).
const demoBase = process.env.DEMO_BASE;

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  ...(demoBase ? { basePath: demoBase, distDir: ".next-demo" } : {}),
};

export default nextConfig;
