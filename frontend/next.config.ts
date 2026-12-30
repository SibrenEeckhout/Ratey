import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";

const storagePublicUrl = process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL;
const storageHost = storagePublicUrl ? new URL(storagePublicUrl) : null;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  output: "standalone",
  images: {
    // Needed when object storage lives on localhost (dev) or a LAN IP (home cluster).
    // Only enable NEXT_IMAGE_ALLOW_LOCAL_IP for deployments that are not reachable from the internet.
    dangerouslyAllowLocalIP:
      process.env.NODE_ENV === "development" || process.env.NEXT_IMAGE_ALLOW_LOCAL_IP === "true",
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
