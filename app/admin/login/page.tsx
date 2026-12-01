import { LoginForm } from "@/components/AdminForms";

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-bold">관리자 로그인</h1>
      <LoginForm />
    </main>
  );
}
