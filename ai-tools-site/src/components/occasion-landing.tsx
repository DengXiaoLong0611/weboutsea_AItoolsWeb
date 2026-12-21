import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { JsonLd } from '@/components/json-ld';
import { TrackedLink } from '@/components/tracked-link';
import { OCCASIONS, OCCASION_SLUGS, type OccasionSlug } from '@/lib/pet-portrait/occasions';
import { localizedAlternates } from '@/lib/seo';
import { buildLandingPageSchemas } from '@/lib/seo-schema';
import styles from './occasion-landing.module.css';

export function buildOccasionMetadata(slug: OccasionSlug, locale: 'en' | 'zh'): Metadata {
  const t = OCCASIONS[slug][locale];
  const alternates = localizedAlternates(`/${slug}`, locale);
  const images = [{ url: '/tools/pet-portrait/guide-result.webp', alt: t.resultLabel }];
  return {
    title: t.seoTitle,
    description: t.seoDescription,
    openGraph: {
      title: t.seoTitle,
      description: t.seoDescription,
      url: alternates.canonical,
      siteName: 'Pet With Me',
      images,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t.seoTitle,
      description: t.seoDescription,
      images,
    },
    alternates,
  };
}

export function OccasionLanding({ slug, locale }: { slug: OccasionSlug; locale: 'en' | 'zh' }) {
  const config = OCCASIONS[slug];
  const t = config[locale];
  const otherLocale = locale === 'zh' ? 'en' : 'zh';
  const assets = '/tools/pet-portrait';
  const schemas = buildLandingPageSchemas({
    locale,
    path: `/${locale}/${slug}`,
    name: t.h1,
    description: t.seoDescription,
    faqs: t.faqs,
    breadcrumbs: [
      { name: 'Pet With Me', path: `/${locale}` },
      { name: t.navLabel, path: `/${locale}/${slug}` },
    ],
  });

  return (
    <main className={styles.page}>
      <JsonLd data={schemas} />
      <header className={styles.header}>
        <Link href={`/${locale}`}>Pet With Me</Link>
        <div className={styles.headerLinks}>
          <Link href={`/${locale}/tools/pet-portrait/looks`}>
            {locale === 'zh' ? '全部风格' : 'All looks'}
          </Link>
          <Link href={`/${otherLocale}/${slug}`} lang={otherLocale}>
            {locale === 'zh' ? 'English' : '中文'}
          </Link>
        </div>
      </header>

      <div className={styles.hero}>
        <section className={styles.intro}>
          <h1>{t.h1}</h1>
          <p>{t.lead}</p>
          <TrackedLink
            className={styles.action}
            href={`/${locale}/tools/pet-portrait/photos?look=${config.defaultLook}&from=${slug}`}
            eventName="click_create"
            eventParams={{ locale, surface: slug, from: slug, scene: config.defaultLook }}
          >
            {t.cta} <span aria-hidden="true">↗</span>
          </TrackedLink>
          <p className={styles.detail}>{t.detail}</p>
        </section>

        <figure className={styles.example}>
          <Image
            className={styles.result}
            src={`${assets}/guide-result.webp`}
            alt={t.resultLabel}
            width={1200}
            height={1200}
            sizes="(max-width: 760px) 92vw, 510px"
            preload
          />
          <figcaption>{t.resultLabel}</figcaption>
          <div className={styles.sources}>
            <div>
              <Image src={`${assets}/guide-person.webp`} alt="" width={720} height={720} sizes="72px" />
              {t.personLabel}
            </div>
            <div>
              <Image src={`${assets}/guide-pet.webp`} alt="" width={720} height={720} sizes="72px" />
              {t.petLabel}
            </div>
          </div>
        </figure>
      </div>

      <section className={styles.section}>
        <h2>{t.highlightsTitle}</h2>
        <ul className={styles.highlights}>
          {t.highlights.map(item => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h2>{t.faqTitle}</h2>
        <div className={styles.faqList}>
          {t.faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <nav className={styles.footerNav} aria-label={locale === 'zh' ? '更多场景' : 'More portrait ideas'}>
        <Link href={`/${locale}`}>{locale === 'zh' ? '返回首页' : 'Home'}</Link>
        <Link href={`/${locale}/gift`}>{locale === 'zh' ? '送爸妈的礼物' : 'Gift for parents'}</Link>
        {OCCASION_SLUGS.filter(item => item !== slug).map(item => (
          <Link key={item} href={`/${locale}/${item}`}>
            {OCCASIONS[item][locale].navLabel}
          </Link>
        ))}
        <Link href={`/${locale}/tools/pet-portrait/looks`}>
          {locale === 'zh' ? '浏览 115 种风格' : 'Browse 115 styles'}
        </Link>
      </nav>
    </main>
  );
}
