import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  // The engine is a workspace package that exports raw TypeScript source.
  transpilePackages: ["@greyfall/engine"],
  serverExternalPackages: ["pg", "better-auth"],
  // Dev bundles each async chunk with the whole unminified Phaser inside it,
  // a 24MB download per scene and the reason the first scene takes ages to
  // show. Sharing the one copy fixes dev; prod already splits this way.
  // Phaser ships a preminified ESM build; point dev at it so the shared
  // chunk is 1.2MB instead of a 24MB source bundle (served no-store, so
  // without this every reload re-pays the full download).
  webpack: (config, { dev }) => {
    if (dev) {
      config.resolve.alias.phaser = "phaser/dist/phaser.esm.min.js";
      // Only Phaser is shared: with webpack's default groups on, game modules (boot.ts) landed in shared chunks that an
      // incremental rebuild then left out of a scene's import, so the scene threw "reading 'call'" until a restart.
      config.optimization.splitChunks = {
        chunks: "all",
        cacheGroups: { default: false, defaultVendors: false, phaser: { test: /[\\/]node_modules[\\/]phaser[\\/]/, name: "phaser", priority: 10 } },
      };
    }
    return config;
  },
  async redirects() {
    return [
      { source: "/duel", destination: "/versus", permanent: true },
      { source: "/duel/:code", destination: "/versus/:code", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
          { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
        ],
      },
      // The pack is content-stable per version, and the intro alone pulls
      // ~68 files: without this every reload re-validates all of them
      // before the scene can paint. Not in dev, where sprites are edited.
      ...(process.env.NODE_ENV === "production" ? [{ source: "/tiny-swords/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] }] : []),
    ];
  },
};

export default config;
