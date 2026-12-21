const SUPABASE_AUTH_COOKIE = /^sb-[a-z0-9-]+-auth-token(?:\.\d+)?$/i;

export function hasSupabaseAuthCookie(cookies: ReadonlyArray<{ name: string }>): boolean {
  return cookies.some(cookie => SUPABASE_AUTH_COOKIE.test(cookie.name));
}

export function isPublicLocalizedHome(pathname: string): boolean {
  return pathname === '/en' || pathname === '/zh';
}

export function shouldBypassAuthProxy(pathname: string, cookies: ReadonlyArray<{ name: string }>): boolean {
  return isPublicLocalizedHome(pathname) && !hasSupabaseAuthCookie(cookies);
}
