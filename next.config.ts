import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  env: {
    BACKEND_URL:
      process.env.BACKEND_URL ??
      process.env.Backend_Url ??
      process.env.NEXT_PUBLIC_BACKEND_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default nextConfig;