import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["@node-rs/argon2", "pg-boss", "pino", "embedded-postgres"],
};

export default nextConfig;
