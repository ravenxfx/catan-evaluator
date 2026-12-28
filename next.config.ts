import type { NextConfig } from "next";
import { missingOwnerFields } from "./src/lib/owner";

// Vercel sets this only when it builds the live site. Previews and local builds still work.
if (process.env.VERCEL_ENV === "production" && missingOwnerFields().length > 0) {
  throw new Error(`Legal notice is incomplete. Fill in src/lib/owner.ts: ${missingOwnerFields().join(", ")}`);
}

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/random", destination: "/generator", permanent: true }];
  },
};

export default nextConfig;
