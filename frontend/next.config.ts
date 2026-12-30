import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";

const storagePublicUrl = process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL;
const storageHost = storagePublicUrl ? new URL(storagePublicUrl) : null;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  output: "standalone",
  images: {
    // Local object storage lives on localhost; never enable this in production.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    remotePatterns: storageHost
      ? [
          {
            protocol: storageHost.protocol.replace(":", "") as "http" | "https",
            hostname: storageHost.hostname,
            port: storageHost.port || undefined,
            pathname: `${storageHost.pathname.replace(/\/$/, "")}/**`,
          },
        ]
      : [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSerwist(nextConfig);
