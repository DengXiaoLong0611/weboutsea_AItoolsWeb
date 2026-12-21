"use server";
import { redirect, unstable_rethrow } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { authDestination, validSiteUrl } from "@/lib/supabase/policy";
export type AuthState = { error?: string; message?: string };
export async function signInWithGoogle(data: FormData) {
  const destination = authDestination(data.get("next"));
  const fallback = new URLSearchParams({ error: "google", next: destination });
  const lang = data.get("lang");
  if (typeof lang === "string" && /^(en|zh|es|fr)$/.test(lang)) fallback.set("lang", lang);
  const origin = validSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (process.env.SUPABASE_GOOGLE_LOGIN_ENABLED !== "true" || !origin) redirect(`/auth/login?${fallback}`);
  const callback = new URL("/auth/confirm", origin);
  callback.searchParams.set("next", destination);
  if (fallback.has("lang")) callback.searchParams.set("lang", fallback.get("lang")!);
  let authorizationUrl: string | null | undefined;
  try {
    const supabase = await supabaseServer();
    const result = await supabase?.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.href, skipBrowserRedirect: true },
    });
    if (result && !result.error) authorizationUrl = result.data.url;
  } catch {
    redirect(`/auth/login?${fallback}`);
  }
  redirect(authorizationUrl || `/auth/login?${fallback}`);
}

export async function authenticate(mode: string, _previous: AuthState, data: FormData): Promise<AuthState> {
  const language = data.get("lang");
  const t = (zh: string, en: string, es: string, fr: string) =>
    language === "en" ? en : language === "es" ? es : language === "fr" ? fr : zh;
  const unavailable = t("账户服务暂未开放，请稍后再试。", "Account service is unavailable. Try again later.", "El servicio no está disponible. Inténtalo más tarde.", "Le service est indisponible. Réessayez plus tard.");
  const tryAgain = t("暂时无法连接账户服务，请稍后重试。", "Could not connect to the account service. Please try again.", "No se pudo conectar. Inténtalo de nuevo.", "Connexion au service impossible. Réessayez.");
  const supabase = await supabaseServer();
  if (!supabase) return { error: unavailable };
  if (!["login", "signup", "forgot-password", "update-password"].includes(mode)) return { error: "请求无效。" };
  const email = String(data.get("email") ?? "").trim();
  const password = String(data.get("password") ?? "");
  const destination = authDestination(data.get("next"));
  if (mode !== "update-password" && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)) return { error: t("请输入有效的邮箱地址。", "Enter a valid email address.", "Introduce un correo válido.", "Saisissez une adresse e-mail valide.") };
  if (mode !== "forgot-password" && (!password || password.length > 128)) return { error: t("请输入密码，最多 128 个字符。", "Enter a password of up to 128 characters.", "Introduce una contraseña de hasta 128 caracteres.", "Saisissez un mot de passe de 128 caractères maximum.") };
  if (["signup", "update-password"].includes(mode)) {
    if (password.length < 6) return { error: t("密码至少需要 6 个字符。", "Use at least 6 characters.", "Usa al menos 6 caracteres.", "Utilisez au moins 6 caractères.") };
    const confirmPassword = data.get("confirmPassword");
    if (confirmPassword !== null && password !== confirmPassword) return { error: t("两次输入的密码不一致。", "The passwords do not match.", "Las contraseñas no coinciden.", "Les mots de passe ne correspondent pas.") };
  }
  try {
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: t("登录未成功。请检查邮箱和密码；如果项目仍要求邮箱验证，请先完成验证。", "Sign-in failed. Check your email and password, and verify your email if required.", "No se pudo iniciar sesión. Comprueba tus datos y verifica tu correo si es necesario.", "Connexion impossible. Vérifiez vos identifiants et confirmez votre e-mail si nécessaire.") };
    } else if (mode === "signup" || mode === "forgot-password") {
      const origin = validSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
      if (!origin) return { error: unavailable };
      const callback = new URL("/auth/confirm", origin);
      if (typeof language === "string" && /^(en|zh|es|fr)$/.test(language)) {
        callback.searchParams.set("lang", language);
        callback.searchParams.set("next", destination);
      }
      const result = mode === "signup"
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: callback.href } })
        : await supabase.auth.resetPasswordForEmail(email, { redirectTo: callback.href });
      if (result.error) {
        const { code, status, name } = result.error;
        console.warn("[auth] request failed", { mode, code, status, name });
        if (name === 'AuthRetryableFetchError') return { error: tryAgain };
        const hints: Record<string, string> = {
          user_already_exists: "此邮箱已注册。请返回登录，或通过「忘记密码」重置密码。",
          email_exists: "此邮箱已注册。请返回登录，或通过「忘记密码」重置密码。",
          over_email_send_rate_limit: "验证邮件发送过于频繁，请稍后重试；管理员可在 Supabase 检查邮件额度。",
          over_request_rate_limit: "请求过于频繁，请稍后重试。",
          weak_password: "密码不符合 Supabase 的密码策略，请管理员检查 Authentication 中的最小长度和复杂度设置。",
          signup_disabled: "Supabase 项目尚未允许注册，请管理员开启邮箱注册。",
          email_provider_disabled: "Supabase 项目未开启邮箱登录，请管理员检查邮箱登录设置。",
          email_address_invalid: "邮箱格式不被账户服务接受，请检查后重试。",
          email_address_not_authorized: "账户服务暂时无法向此邮箱发送邮件，请联系管理员。",
          unexpected_failure: "账户服务或验证邮件发送异常，请管理员查看 Supabase Auth 日志。",
        };
        const hint = code && Object.hasOwn(hints, code) ? hints[code] : undefined;
        const fallback = mode === "signup"
          ? "注册未完成，请稍后重试。如果问题持续，请联系管理员并提供提交时间。"
          : "暂时无法发送重置邮件，请稍后重试。";
        const localized = code === "user_already_exists" || code === "email_exists"
          ? t(hint ?? fallback, "This email is already registered. Sign in or reset your password.", "Este correo ya está registrado. Inicia sesión o restablece la contraseña.", "Cette adresse est déjà enregistrée. Connectez-vous ou réinitialisez le mot de passe.")
          : t(hint ?? fallback, "We could not complete the request. Please try again.", "No se pudo completar la solicitud. Inténtalo de nuevo.", "La demande n’a pas abouti. Réessayez.");
        return { error: localized };
      }
      // With Confirm email disabled, Supabase establishes the session during signup.
      if (mode === "signup" && result.data && "session" in result.data && result.data.session) redirect(destination);
      return { message: mode === "signup"
        ? t("如果该邮箱可以注册，你将收到验证邮件。请检查收件箱和垃圾邮件。已有账户可直接登录。", "Check your inbox and spam folder for a verification email. If you already have an account, sign in.", "Busca el correo de verificación en tu bandeja de entrada o en correo no deseado.", "Vérifiez votre boîte de réception et vos indésirables pour l’e-mail de confirmation.")
        : t("如果该邮箱已注册，你将收到密码重置邮件。请检查收件箱和垃圾邮件。", "If the email is registered, a reset link will arrive in your inbox. Check spam too.", "Si tienes una cuenta, recibirás un enlace. Revisa también el correo no deseado.", "Si le compte existe, vous recevrez un lien. Vérifiez aussi vos indésirables.") };
    } else {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) return { error: t("重置链接已失效，请重新申请密码重置。", "This reset link expired. Request a new one.", "El enlace caducó. Solicita otro.", "Ce lien a expiré. Demandez-en un autre.") };
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { error: t("修改未成功。请使用与旧密码不同的新密码，或重新申请重置链接。", "Choose a different password or request a new reset link.", "Elige otra contraseña o solicita un nuevo enlace.", "Choisissez un autre mot de passe ou demandez un nouveau lien.") };
      await supabase.auth.signOut({ scope: "global" });
    }
  } catch (error) {
    // Next.js redirects must propagate; never log credentials or service responses.
    unstable_rethrow(error);
    return { error: tryAgain };
  }
  const lang = typeof language === "string" && /^(en|zh|es|fr)$/.test(language) ? `&lang=${language}&next=${encodeURIComponent(destination)}` : "";
  redirect(mode === "update-password" ? `/auth/login?reset=success${lang}` : destination);
}
export async function signOut(data?: FormData) {
  const supabase = await supabaseServer();
  const result = await supabase?.auth.signOut();
  const lang = data?.get("lang");
  const locale = typeof lang === "string" && /^(en|zh|es|fr)$/.test(lang) ? lang : "en";
  if (result?.error) redirect(`/account?error=signout&lang=${locale}`);
  redirect(`/auth/login?lang=${locale}`);
}
