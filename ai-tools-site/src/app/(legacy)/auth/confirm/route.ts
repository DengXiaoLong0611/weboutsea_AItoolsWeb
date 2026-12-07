import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { authDestination, confirmationDestination } from "@/lib/supabase/policy";
import { accountLanguage, accountRoute } from "@/lib/account-language";
export async function GET(request: NextRequest) {
  const token_hash = request.nextUrl.searchParams.get("token_hash");
  const code = request.nextUrl.searchParams.get("code");
  const type = request.nextUrl.searchParams.get("type");
  const destination = confirmationDestination(type);
  const next = authDestination(request.nextUrl.searchParams.get("next"));
  const language = accountLanguage(request.nextUrl.searchParams.get("lang"), next);
  const reset = accountRoute("/auth/update-password", language, next);
  const supabase = await supabaseServer();
  if (supabase && code) {
    try {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const recovery = "redirectType" in data && data.redirectType === "recovery";
        return confirmationRedirect(request, recovery || type === "recovery" ? reset : next);
      }
    } catch { /* Invalid codes and network errors use the same safe destination. */ }
  }
  if (supabase && destination && token_hash && (type === "signup" || type === "recovery")) {
    try {
      const { error } = await supabase.auth.verifyOtp({ token_hash, type });
      if (!error) return confirmationRedirect(request, type === "recovery" ? reset : next);
    } catch { /* Invalid links and network errors use the same safe destination. */ }
  }
  const oauth = !type && request.nextUrl.searchParams.has("next");
  const fallback = new URLSearchParams({ error: oauth ? "google" : "confirmation" });
  fallback.set("lang", language);
  fallback.set("next", next);
  return confirmationRedirect(request, `/auth/login?${fallback}`);
}

function confirmationRedirect(request: NextRequest, destination: string) {
  const response = NextResponse.redirect(new URL(destination, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
