import Image from "next/image";
import ReactMarkdown from "react-markdown";
import { mustHotlink } from "@/lib/site";
import remarkGfm from "remark-gfm";

// 서버에서 Markdown 을 HTML 로 렌더. 원시 HTML 은 렌더하지 않는다(XSS 방지, react-markdown 기본값).
// remark-gfm: 표, 취소선, 자동 링크 지원.
// h1 은 글 제목 하나만 있어야 하므로 본문의 # 은 h2 로 내린다.
export default function Markdown({ children }: { children: string }) {
  return (
    <div className="post-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h2>{children}</h2>,
          // 모바일에서 넓은 표는 표만 가로 스크롤
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table>{children}</table>
            </div>
          ),
          img: ({ src, alt }) =>
            typeof src === "string" ? (
              // 휴대폰에서 도해 글씨가 작으므로 누르면 원본을 새 탭에서 연다
              <a href={src} target="_blank" rel="noopener" className="block">
                {/* shortcut: 본문 이미지는 실제 크기를 몰라 16:9 로 예약 후 h-auto. 레이아웃 흔들림이 문제면 크기 필드 추가. */}
                <Image src={src} alt={alt ?? ""} unoptimized={mustHotlink(src)} width={1200} height={675} sizes="(min-width: 896px) 832px, 100vw" className="h-auto w-full" />
              </a>
            ) : null,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
