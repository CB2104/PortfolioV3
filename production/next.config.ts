import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  deprecated: {
    looseRouteMatching: true,
  },
  experimental: {
    globalNotFound: true,
  },
  allowedDevOrigins: ["192.168.0.14"],
};

export default nextConfig;
