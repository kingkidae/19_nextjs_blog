import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./lib/site";

// cacheComponents는 끈다: 켜면 처음 요청된 slug의 notFound()/리다이렉트가 스트리밍 중에 실행돼
// HTTP 상태가 200으로 나간다. SEO에는 진짜 404/308이 필요하므로 revalidate 기반 ISR을 쓴다.
const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  images: {
    remotePatterns: IMAGE_HOSTS.map((hostname) => ({ protocol: "https", hostname })),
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

export default nextConfig;
