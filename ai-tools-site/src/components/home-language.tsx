'use client';

import { useRouter } from 'next/navigation';

export function HomeLanguage({ language }: { language: 'en' | 'zh' | 'es' | 'fr' }) {
  const router = useRouter();
  const labels = { en: 'Language', zh: '语言', es: 'Idioma', fr: 'Langue' };
  return <select className="pet-language" aria-label={labels[language]} value={language} onChange={event => {
    const next = event.currentTarget.value;
    const query = new URLSearchParams(window.location.search);
    query.delete('lang');
    if (next === 'es' || next === 'fr') query.set('lang', next);
    const search = query.toString();
    router.push('/' + (next === 'zh' ? 'zh' : 'en') + (search ? '?' + search : '') + window.location.hash);
  }}>
    <option value="en">English</option>
    <option value="zh">简体中文</option>
    <option value="es">Español</option>
    <option value="fr">Français</option>
  </select>;
}
