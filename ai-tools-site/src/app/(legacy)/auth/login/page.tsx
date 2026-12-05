import AuthPage from "@/components/auth-screen";
export const metadata = { title: "登录 · Pet With Me" };
export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <AuthPage mode="login" searchParams={searchParams} />;
}
