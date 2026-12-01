import type { Metadata } from "next";

// robots.ts 의 Disallow 와 proxy.ts 의 X-Robots-Tag 에 더해 meta 로도 색인 제외
export const metadata: Metadata = {
  title: "관리자",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
