import Link from "next/link";

export default function NotFound() {
  return (
    <main className="py-16 text-center">
      <h1 className="text-2xl font-bold">페이지를 찾을 수 없습니다</h1>
      <p className="mt-3 text-muted">주소가 바뀌었거나 삭제된 글일 수 있습니다.</p>
      <Link href="/" className="mt-6 inline-block text-accent underline">
        홈으로 가기
      </Link>
    </main>
  );
}
