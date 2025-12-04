import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ensure Turbopack uses the repository root when Next infers the wrong workspace
  turbopack: {
    root: ".",
  },
};

export default nextConfig;
