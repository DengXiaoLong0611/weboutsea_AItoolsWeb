export const ANALYTICS_EVENTS = [
  'page_view',
  'click_create',
  'upload_person',
  'upload_pet',
  'select_style',
  'generate_start',
  'generate_success',
  'generate_failed',
  'preview_view',
  'sign_up',
  'login',
  'view_pricing',
  'begin_checkout',
  'download_image',
  'share',
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];
export type AnalyticsParamValue = string | number | boolean;
export type AnalyticsParams = Record<string, AnalyticsParamValue | undefined>;

const ALLOWED_KEYS = new Set([
  'locale',
  'language',
  'surface',
  'scene',
  'subjects',
  'category',
  'plan',
  'value',
  'currency',
  'reason',
  'count',
  'from',
  'page_path',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
]);

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
const UTM_STORAGE_KEY = 'pwm_first_utm';
const SENSITIVE_PATTERN = /@|https?:\/\/|restore=|token=|\.(jpe?g|png|webp|heic|heif|gif|pdf)\b/i;

export function validGaMeasurementId(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return /^G-[A-Z0-9]{4,20}$/.test(trimmed) ? trimmed : null;
}

export function sanitizePagePath(pathname: string): string {
  const clean = pathname.split(/[?#]/)[0] || '/';
  return clean.startsWith('/') ? clean.slice(0, 120) : `/${clean.slice(0, 119)}`;
}

export function sanitizeAnalyticsParams(params?: Record<string, unknown>): Record<string, AnalyticsParamValue> {
  if (!params) return {};
  const clean: Record<string, AnalyticsParamValue> = {};
  for (const [key, raw] of Object.entries(params)) {
    if (!ALLOWED_KEYS.has(key) || raw === undefined || raw === null) continue;
    if (typeof raw === 'number') {
      if (Number.isFinite(raw)) clean[key] = raw;
      continue;
    }
    if (typeof raw === 'boolean') {
      clean[key] = raw;
      continue;
    }
    if (typeof raw === 'string') {
      const value = raw.trim();
      if (!value || SENSITIVE_PATTERN.test(value)) continue;
      clean[key] = key === 'page_path' ? sanitizePagePath(value) : value.slice(0, 64);
    }
  }
  return clean;
}

export function extractUtmParams(search: string): Record<string, string> {
  const query = new URLSearchParams(search);
  const result: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const raw = query.get(key)?.trim();
    if (raw && !SENSITIVE_PATTERN.test(raw)) {
      result[key] = raw.slice(0, 64);
    }
  }
  return result;
}

export function captureUtmAttribution(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const existing = readUtmAttribution();
    if (Object.keys(existing).length > 0) return existing;
    const incoming = extractUtmParams(window.location.search);
    if (Object.keys(incoming).length > 0) {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(incoming));
      return incoming;
    }
  } catch {
    // Ignore storage failures in restricted privacy modes.
  }
  return {};
}

export function readUtmAttribution(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, string> = {};
    for (const key of UTM_KEYS) {
      const value = parsed[key];
      if (typeof value === 'string' && value.trim() && !SENSITIVE_PATTERN.test(value)) {
        clean[key] = value.trim().slice(0, 64);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackEvent(name: AnalyticsEventName, params?: AnalyticsParams): void {
  if (typeof window === 'undefined') return;
  const gtag = window.gtag;
  if (typeof gtag !== 'function') return;
  const attribution = readUtmAttribution();
  const safeParams = sanitizeAnalyticsParams({ ...attribution, ...params });
  try {
    gtag('event', name, safeParams);
  } catch {
    // Never break user flows because of analytics.
  }
}
