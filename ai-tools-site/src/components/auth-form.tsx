"use client";
import { useActionState } from "react";
import Link from "next/link";
import { authenticate, type AuthState } from "@/app/auth/actions";
export default function AuthForm({ mode, returnTo = '/account' }: { mode: string; returnTo?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(authenticate.bind(null, mode), {});
  const titles: Record<string, string> = { login: "登录", signup: "创建账户", "forgot-password": "找回密码", "update-password": "设置新密码" };
  const newPassword = mode === "signup" || mode === "update-password";
  return <form action={action} className="account-form">
    <input type="hidden" name="next" value={returnTo} />
    {mode !== "update-password" && <label>邮箱地址<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>}
    {mode !== "forgot-password" && <label>{newPassword ? "密码（至少 6 个字符）" : "密码"}<input name="password" type="password" autoComplete={newPassword ? "new-password" : "current-password"} minLength={newPassword ? 6 : 1} maxLength={128} required /></label>}
    {newPassword && <label>确认密码<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={6} maxLength={128} /></label>}
    {state.error && <p role="alert">{state.error}</p>}
    {state.message && <p role="status">{state.message}</p>}
    <button disabled={pending}>{pending ? "正在处理…" : mode === "forgot-password" ? "发送重置邮件" : titles[mode]}</button>
    <div className="account-links">{mode !== "login" && <Link href={`/auth/login?next=${encodeURIComponent(returnTo)}`}>返回登录</Link>}{mode === "login" && <><Link href={`/auth/signup?next=${encodeURIComponent(returnTo)}`}>创建账户</Link><Link href="/auth/forgot-password">忘记密码？</Link></>}</div>
  </form>;
}
