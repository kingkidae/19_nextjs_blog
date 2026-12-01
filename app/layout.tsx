import type { Metadata } from "next";
import Link from "next/link";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const naver = process.env.NAVER_SITE_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, locale: "ko_KR", type: "website" },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: naver ? { "naver-site-verification": naver } : undefined,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b border-border">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
            <Link href="/" className="text-lg font-bold">
              {SITE_NAME}
            </Link>
            <a href="/rss.xml" className="text-sm text-muted hover:text-foreground">
              RSS
            </a>
          </div>
        </header>
        <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12">{children}</div>
        <footer className="border-t border-border py-6 text-center text-sm text-muted">
          © {SITE_NAME}
        </footer>
      </body>
    </html>
  );
}
