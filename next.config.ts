import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/tarhdxf",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
