import type { NextConfig } from "next";
import { version } from "./package.json";

const nextConfig: NextConfig = {
  serverExternalPackages: ["xlsx"],
  env: {
    NEXT_PUBLIC_APP_VERSION: version,
  },
};

export default nextConfig;
