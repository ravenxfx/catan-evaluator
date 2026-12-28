import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/random", destination: "/generator", permanent: true }];
  },
};

export default nextConfig;
