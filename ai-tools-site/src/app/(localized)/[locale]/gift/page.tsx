import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import styles from './gift.module.css';

type Props = { params: Promise<{ locale: string }> };

const copy = {
  en: {
    title: 'Give them a portrait with their pet',
    description: 'Turn a photo of your parent and a photo of their pet into one portrait they can keep.',
    action: 'Make a portrait gift',
    detail: 'Preview it first. Once you have the finished JPEG, send it straight to their phone.',
    parent: 'A photo of your parent',
    pet: 'A photo of their pet',
    result: 'Example of a finished portrait',
  },
  zh: {
    title: '送爸妈一张和宠物的合照',
    description: '用一张爸妈的照片和一张宠物照，做成一份可以收藏的合照礼物。',
    action: '给爸妈做一张',
    detail: '先看预览。拿到成品 JPEG 后，直接发给爸妈就能看。',
    parent: '一张人物照',
    pet: '一张宠物照',
    result: '合照成品示例',
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = locale === 'zh' ? copy.zh : copy.en;
  return { title: t.title, description: t.description };
}

export default async function GiftPage({ params }: Props) {
  const { locale: routeLocale } = await params;
  const locale = routeLocale === 'zh' ? 'zh' : 'en';
  const t = copy[locale];
  const assets = '/tools/pet-portrait';

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href={`/${locale}`}>Pet With Me</Link>
        <Link href={locale === 'zh' ? '/en/gift' : '/zh/gift'} lang={locale === 'zh' ? 'en' : 'zh'}>
          {locale === 'zh' ? 'English' : '中文'}
        </Link>
      </header>
      <div className={styles.hero}>
        <section className={styles.intro}>
          <h1>{t.title}</h1>
          <p>{t.description}</p>
          <Link className={styles.action} href={`/${locale}/tools/pet-portrait/photos?look=studio&utm_content=portrait-gift`}>
            {t.action} <span aria-hidden="true">↗</span>
          </Link>
          <p className={styles.detail}>{t.detail}</p>
        </section>
        <figure className={styles.example}>
          <Image className={styles.result} src={`${assets}/guide-result.webp`} alt={t.result} width={1200} height={1200} sizes="(max-width: 760px) 92vw, 510px" preload />
          <figcaption>{t.result}</figcaption>
          <div className={styles.sources}>
            <div><Image src={`${assets}/guide-person.webp`} alt="" width={720} height={720} sizes="72px" />{t.parent}</div>
            <div><Image src={`${assets}/guide-pet.webp`} alt="" width={720} height={720} sizes="72px" />{t.pet}</div>
          </div>
        </figure>
      </div>
    </main>
  );
}
