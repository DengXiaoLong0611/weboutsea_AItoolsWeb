export const localeCookie = "site_locale_preference";
export type SiteLocale = "en" | "zh";

export function isLocale(value: unknown): value is SiteLocale {
  return value === "en" || value === "zh";
}

export function chooseLocale(saved?: string): SiteLocale {
  if (isLocale(saved)) return saved;
  return "en";
}
