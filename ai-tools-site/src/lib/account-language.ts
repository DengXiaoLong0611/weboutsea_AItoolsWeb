export type AccountLanguage = 'en' | 'zh' | 'es' | 'fr';

export function accountLanguage(value: unknown, destination = '/'): AccountLanguage {
  if (value === 'zh' || value === 'es' || value === 'fr' || value === 'en') return value;
  const query = new URLSearchParams(destination.split('?')[1]);
  const lang = query.get('lang');
  if (lang === 'zh' || lang === 'es' || lang === 'fr' || lang === 'en') return lang;
  return destination.startsWith('/zh/') ? 'zh' : 'en';
}

export function accountRoute(path: string, language: AccountLanguage, next?: string) {
  const query = new URLSearchParams({ lang: language });
  if (next) query.set('next', next);
  return `${path}?${query}`;
}

export function accountText(language: AccountLanguage) {
  return (en: string, zh: string, es: string, fr: string) => ({ en, zh, es, fr })[language];
}
