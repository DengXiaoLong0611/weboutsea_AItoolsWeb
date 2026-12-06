import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import AuthForm from "@/components/auth-form";
import { signInWithGoogle } from "@/app/auth/actions";
import { authConfig } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";
import { authDestination, validSiteUrl } from "@/lib/supabase/policy";
import "./auth-screen.css";

const titles: Record<string, string> = { login: "登录 Pet With Me", signup: "创建你的账户", "forgot-password": "找回密码", "update-password": "设置新密码" };
async function AuthPageContent({ mode, searchParams }: { mode: string; searchParams: Promise<Record<string, string | undefined>> }) {
  await connection();
  const query = await searchParams;
  const returnTo = authDestination(query.next);
  const configured = authConfig();
  const google = mode === "login" && configured &&
    process.env.SUPABASE_GOOGLE_LOGIN_ENABLED === "true" && validSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (mode === "update-password") {
    const client = await supabaseServer();
    if (!client) redirect("/auth/login");
    if (client) {
      const { data: { user } } = await client.auth.getUser();
      if (!user) redirect("/auth/forgot-password?error=expired");
    }
  }
  return <main className="account-screen">
    <div className="account-panel"><Link href={returnTo === "/" ? "/zh" : returnTo} className="account-back">← 返回 Pet With Me</Link>
    <section className="account-card" aria-labelledby="account-heading">
    <h1 id="account-heading">{titles[mode]}</h1>
    <p className="account-description">{mode === "signup" ? "用邮箱创建账户。注册后将返回工具站；如需验证邮箱，请先打开验证链接。" : mode === "forgot-password" ? "输入注册邮箱，我们会发送重置链接。" : mode === "update-password" ? "请为账户设置一个新的独立密码。" : "使用你的邮箱和密码登录。"}</p>
    {query.error && <p role="alert">{query.error === "google" ? "Google 登录未完成。请重试，或使用邮箱登录。" : "链接已失效或验证未完成，请重新注册或申请密码重置。"}</p>}
    {query.reset === "success" && <p role="status">密码已更新，请使用新密码登录。</p>}
    {google && <>
      <form action={signInWithGoogle} className="account-google">
        <input type="hidden" name="next" value={returnTo} />
        <button type="submit">
          <Image src="/google-g.svg" alt="" width={20} height={20} unoptimized />
          使用 Google 登录
        </button>
      </form>
      <p className="account-login-divider">或用邮箱登录</p>
    </>}
    {configured ? <AuthForm mode={mode} returnTo={returnTo} /> : <p role="status">账户服务暂未开放，请稍后再来。</p>}
    </section></div></main>;
}

export default function AuthPage(props: Parameters<typeof AuthPageContent>[0]) {
  return <Suspense fallback={<main className="account-screen">正在载入账户服务…</main>}><AuthPageContent {...props} /></Suspense>;
}
