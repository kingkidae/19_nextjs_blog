"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { CategorySummary } from "@/lib/posts";
import { categoryPath } from "@/lib/site";

// 왼쪽 카테고리 목록. PC: 세로 목록(따라 내려옴) / 모바일: 본문 위 가로 스크롤.
// 현재 보고 있는 카테고리는 강조한다. 제목 태그(h2)를 쓰지 않는 이유: 글 페이지의 h1 보다 앞에 오지 않게.
export default function CategoryNav({ categories }: { categories: CategorySummary[] }) {
  const pathname = usePathname();
  const listRef = useRef<HTMLUListElement>(null);

  // 모바일 가로 목록에서 현재 카테고리가 화면 밖이면 목록만 가로로 스크롤해 가운데로 (페이지는 움직이지 않음)
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (list && active && list.scrollWidth > list.clientWidth) {
      list.scrollLeft = active.parentElement!.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
    }
  }, [pathname]);
  const items = [
    { label: "전체 글", href: "/", count: categories.reduce((n, c) => n + c.count, 0) },
    ...categories.map((c) => ({ label: c.name, href: categoryPath(c.name), count: c.count })),
  ];

  return (
    <nav aria-label="카테고리" className="md:sticky md:top-6">
      <p className="mb-3 hidden text-xs font-bold tracking-wider text-muted md:block">카테고리</p>
      <ul ref={listRef} className="relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:px-0 md:pb-0">
        {items.map((item) => {
          const active = item.href === pathname;
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-3 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm md:rounded-md md:border-transparent ${
                  active
                    ? "border-accent bg-accent/10 font-semibold text-accent"
                    : "border-border hover:bg-foreground/5"
                }`}
              >
                {item.label}
                <span className={`text-xs ${active ? "text-accent" : "text-muted"}`}>{item.count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
