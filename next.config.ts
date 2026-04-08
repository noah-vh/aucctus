import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow pi-ai and pi-agent-core ESM packages to be transpiled
  serverExternalPackages: ["@mariozechner/pi-ai", "@mariozechner/pi-agent-core"],

  // Convex files are compiled separately - exclude from Next.js type checking
  typescript: {
    ignoreBuildErrors: false,
  },

  // Headers for SSE streaming
  async headers() {
    return [
      {
        source: "/api/research-stream",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-transform" },
          { key: "Connection", value: "keep-alive" },
          { key: "Content-Type", value: "text/event-stream" },
        ],
      },
      {
        source: "/api/monitor/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;
