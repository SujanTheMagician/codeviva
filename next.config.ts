import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite loads its own WebAssembly file, so Next.js must not bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
