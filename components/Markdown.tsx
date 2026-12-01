import Image from "next/image";
import ReactMarkdown from "react-markdown";

// 서버에서 Markdown 을 HTML 로 렌더. 원시 HTML 은 렌더하지 않는다(XSS 방지, react-markdown 기본값).
// h1 은 글 제목 하나만 있어야 하므로 본문의 # 은 h2 로 내린다.
export default function Markdown({ children }: { children: string }) {
  return (
    <div className="post-body">
      <ReactMarkdown
        components={{
          h1: ({ children }) => <h2>{children}</h2>,
          img: ({ src, alt }) =>
            typeof src === "string" ? (
              // shortcut: 본문 이미지는 실제 크기를 몰라 16:9 로 예약 후 h-auto. 레이아웃 흔들림이 문제면 크기 필드 추가.
              <Image src={src} alt={alt ?? ""} width={1200} height={675} sizes="(min-width: 896px) 832px, 100vw" className="h-auto w-full" />
            ) : null,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
