import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "placehold.co" },
      { protocol: "https", hostname: "**.fbcdn.net" },
      { protocol: "https", hostname: "www.facebook.com" },
    ],
  },
};

export default nextConfig;
