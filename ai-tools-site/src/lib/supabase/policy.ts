export function confirmationDestination(type: string | null): string | null {
  return type === "signup" ? "/" : type === "recovery" ? "/auth/update-password" : null;
}
export function authDestination(value: unknown) {
  if (typeof value === "string" &&
      /^\/(?:zh|en)\/tools\/pet-portrait(?:\?lang=(?:es|fr))?#(?:portrait-results|package-(?:single|favorite|keepsake))$/.test(value)) return value;
  if (typeof value === "string" && /^\/account\?lang=(en|zh|es|fr)$/.test(value)) return value;
  if (typeof value === "string" && /^\/en\/tools\/pet-portrait(?:\/photos)?\?lang=(es|fr)$/.test(value)) return value;
  switch (value) {
    case "/tools/hand-drawn-photo/":
    case "/en/tools/hand-drawn-photo/":
    case "/zh/tools/hand-drawn-photo/":
    case "/en/tools/pet-portrait":
    case "/zh/tools/pet-portrait":
    case "/en/tools/pet-portrait/photos":
    case "/zh/tools/pet-portrait/photos":
    case "/admin/api-library":
      return value;
    default:
      return "/";
  }
}
export function validSiteUrl(value: string | undefined): string | null {
  try {
    const url = new URL(value ?? "");
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) return null;
    return url.origin;
  } catch { return null; }
}
