import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Allow rendering iframes for open-access PDFs and research portals
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" }
    ],
  },
  // Ensure node:sqlite is treated as server external module
  serverExternalPackages: ["node:sqlite", "bcryptjs"],
};

export default nextConfig;
