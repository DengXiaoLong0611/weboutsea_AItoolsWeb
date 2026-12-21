"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { accountRoute, accountText, type AccountLanguage } from "@/lib/account-language";
import { authenticate, type AuthState } from "@/app/auth/actions";
export default function AuthForm({ mode, returnTo = '/account', language }: { mode: string; returnTo?: string; language: AccountLanguage }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(authenticate.bind(null, mode), {});
  const [showPassword, setShowPassword] = useState(false);
  const t = accountText(language);
  const titles: Record<string, string> = { login: t("Sign in", "登录", "Iniciar sesión", "Se connecter"), signup: t("Create account", "创建账户", "Crear cuenta", "Créer un compte"), "forgot-password": t("Reset password", "找回密码", "Restablecer contraseña", "Réinitialiser le mot de passe"), "update-password": t("Set password", "设置新密码", "Crear contraseña", "Définir le mot de passe") };
  const newPassword = mode === "signup" || mode === "update-password";
  const toggleLabel = showPassword
    ? t("Hide password", "隐藏密码", "Ocultar contraseña", "Masquer le mot de passe")
    : t("Show password", "显示密码", "Mostrar contraseña", "Afficher le mot de passe");
  return <form action={action} className="account-form">
    <input type="hidden" name="next" value={returnTo} />
    <input type="hidden" name="lang" value={language} />
    {mode !== "update-password" && <label>{t("Email address", "邮箱地址", "Correo electrónico", "Adresse e-mail")}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>}
    {mode !== "forgot-password" && <label>{newPassword ? t("Password (at least 6 characters)", "密码（至少 6 个字符）", "Contraseña (al menos 6 caracteres)", "Mot de passe (6 caractères minimum)") : t("Password", "密码", "Contraseña", "Mot de passe")}<span className="account-password-field"><input name="password" type={showPassword ? "text" : "password"} autoComplete={newPassword ? "new-password" : "current-password"} minLength={newPassword ? 6 : 1} maxLength={128} required /><button type="button" className="account-password-toggle" aria-label={toggleLabel} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? t("Hide", "隐藏", "Ocultar", "Masquer") : t("Show", "显示", "Mostrar", "Afficher")}</button></span></label>}
    {state.error && <p role="alert">{state.error}</p>}
    {state.message && <p role="status">{state.message}</p>}
    <button disabled={pending}>{pending ? t("Please wait…", "正在处理…", "Espera…", "Veuillez patienter…") : mode === "forgot-password" ? t("Send reset email", "发送重置邮件", "Enviar correo de recuperación", "Envoyer le lien de réinitialisation") : titles[mode]}</button>
    <div className="account-links">{mode !== "login" && <Link href={accountRoute("/auth/login", language, returnTo)}>{t("Back to sign in", "返回登录", "Volver al inicio de sesión", "Retour à la connexion")}</Link>}{mode === "login" && <><Link href={accountRoute("/auth/signup", language, returnTo)}>{t("Create account", "创建账户", "Crear cuenta", "Créer un compte")}</Link><Link href={accountRoute("/auth/forgot-password", language, returnTo)}>{t("Forgot password?", "忘记密码？", "¿Olvidaste la contraseña?", "Mot de passe oublié ?")}</Link></>}</div>
  </form>;
}
