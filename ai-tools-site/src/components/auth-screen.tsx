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
import { accountLanguage, accountRoute, accountText } from "@/lib/account-language";
import "./auth-screen.css";


async function AuthPageContent({ mode, searchParams }: { mode: string; searchParams: Promise<Record<string, string | undefined>> }) {
  await connection();
  const query = await searchParams;
  const returnTo = authDestination(query.next);
  const language = accountLanguage(query.lang, returnTo);
  const t = accountText(language);
  const home = language === "zh" ? "/zh" : language === "en" ? "/en" : `/en?lang=${language}`;
  const titles: Record<string, string> = {
    login: t("Sign in to Pet With Me", "登录 Pet With Me", "Inicia sesión en Pet With Me", "Connectez-vous à Pet With Me"),
    signup: t("Create your account", "创建你的账户", "Crea tu cuenta", "Créez votre compte"),
    "forgot-password": t("Reset your password", "找回密码", "Restablece tu contraseña", "Réinitialisez votre mot de passe"),
    "update-password": t("Set a new password", "设置新密码", "Crea una contraseña nueva", "Définissez un nouveau mot de passe"),
  };
  const configured = authConfig();
  const google = (mode === "login" || mode === "signup") && configured &&
    process.env.SUPABASE_GOOGLE_LOGIN_ENABLED === "true" && validSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (mode === "update-password") {
    const client = await supabaseServer();
    if (!client) redirect(accountRoute("/auth/login", language, returnTo));
    if (client) {
      const { data: { user } } = await client.auth.getUser();
      if (!user) redirect(accountRoute("/auth/forgot-password", language, returnTo) + "&error=expired");
    }
  }
  return <main className="account-screen" lang={language}>
    <div className="account-panel"><Link href={returnTo === "/" ? home : returnTo} className="account-back">← Pet With Me</Link>
    <section className="account-card" aria-labelledby="account-heading">
    <h1 id="account-heading">{titles[mode]}</h1>
    <p className="account-description">{mode === "forgot-password" ? t("Enter your email to get a reset link.", "输入邮箱获取重置链接。", "Indica tu correo para recibir el enlace.", "Saisissez votre e-mail pour recevoir un lien.") : mode === "login" ? t("Continue to your account.", "登录后继续使用。", "Continúa a tu cuenta.", "Accédez à votre compte.") : null}</p>
    {query.error && <p role="alert">{query.error === "google" ? t("Google sign-in was not completed. Please try again or use email.", "Google 登录未完成，请重试或使用邮箱。", "No se completó el acceso con Google. Inténtalo de nuevo o usa el correo.", "La connexion Google a échoué. Réessayez ou utilisez votre e-mail.") : t("This link expired or could not be verified.", "链接已失效或验证未完成。", "El enlace caducó o no se pudo verificar.", "Ce lien a expiré ou n’a pas pu être vérifié.")}</p>}
    {query.reset === "success" && <p role="status">{t("Password updated. Sign in with your new password.", "密码已更新，请使用新密码登录。", "Contraseña actualizada. Inicia sesión con la nueva.", "Mot de passe mis à jour. Connectez-vous avec le nouveau.")}</p>}
    {google && <>
      <form action={signInWithGoogle} className="account-google">
        <input type="hidden" name="next" value={returnTo} />
        <input type="hidden" name="lang" value={language} />
        <button type="submit">
          <Image src="/google-g.svg" alt="" width={20} height={20} unoptimized />
          {mode === "signup"
            ? t("Continue with Google", "使用 Google 注册", "Continuar con Google", "Continuer avec Google")
            : t("Continue with Google", "使用 Google 登录", "Continuar con Google", "Continuer avec Google")}
        </button>
      </form>
      <p className="account-login-divider">{mode === "signup"
        ? t("or sign up with email", "或用邮箱注册", "o regístrate con tu correo", "ou inscrivez-vous par e-mail")
        : t("or use email", "或用邮箱登录", "o usa tu correo", "ou utilisez votre e-mail")}</p>
    </>}
    {configured ? <AuthForm mode={mode} returnTo={returnTo} language={language} /> : <p role="status">{t("Account service is unavailable.", "账户服务暂不可用。", "El servicio de cuenta no está disponible.", "Le service de compte est indisponible.")}</p>}
    </section></div></main>;
}

export default function AuthPage(props: Parameters<typeof AuthPageContent>[0]) {
  return <Suspense fallback={<main className="account-screen" aria-busy="true" />}><AuthPageContent {...props} /></Suspense>;
}
