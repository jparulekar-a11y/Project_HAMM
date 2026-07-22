import type { NextConfig } from "next";
import path from "path";

const FLASK_API = process.env.FLASK_API_URL ?? "http://127.0.0.1:5001";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${FLASK_API}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
