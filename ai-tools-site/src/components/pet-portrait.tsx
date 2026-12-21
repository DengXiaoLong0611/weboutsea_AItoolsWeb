import Image from 'next/image';
import Link from 'next/link';
import { copy } from '@/lib/pet-portrait/copy';
import './pet-portrait.css';
import portraitHelp from './portrait-help';
import { SupportContacts } from './support-contacts';
import { TrackedLink } from './tracked-link';
import { PortraitPrice } from './portrait-price';
import { PortraitNavTools, PortraitShareButton } from './pet-portrait-chrome';
import PetPortraitStudio from './pet-portrait-studio';

const HOW_STEPS = {
  zh: ['选择风格', '上传照片并生成肖像', '在私人相册查看作品'],
  en: ['Choose a look', 'Add photos and create a portrait', 'View it in your private gallery'],
} as const;

export default function PetPortrait({
  locale,
  mode = 'main',
  home = false,
}: {
  locale: 'en' | 'zh';
  mode?: 'main' | 'looks' | 'photos';
  home?: boolean;
}) {
  const t = copy[locale];
  const zh = locale === 'zh';
  const [, faqTitle, , , , ...questions] = portraitHelp[locale];

  return (
    <main className="portrait-tool" lang={locale}>
      <header className="portrait-nav">
        <Link className="portrait-brand" href={`/${locale}`}>Pet With Me</Link>
        <nav className="portrait-nav-links" aria-label={zh ? '主导航' : 'Main navigation'}>
          <Link href={`/${locale}/tools/pet-portrait/looks`}>{t.looksNav}</Link>
          <Link href={`/${locale}/gift`}>{t.giftNav}</Link>
          <Link href={home ? '#how' : `/${locale}/tools/pet-portrait#how`}>{t.how}</Link>
          <TrackedLink
            className="portrait-nav-cta"
            href={home ? '#studio' : `/${locale}/tools/pet-portrait#studio`}
            eventName="click_create"
            eventParams={{ locale, surface: 'nav' }}
          >
            {t.createNav}
          </TrackedLink>
        </nav>
        <PortraitNavTools locale={locale} home={home} />
      </header>

      {mode === 'main' && (
        <section className="portrait-hero">
          <div>
            <h1>{t.title}</h1>
            <p>{t.description}</p>
            <div className="portrait-hero-actions">
              <TrackedLink
                className="portrait-button"
                href="#studio"
                eventName="click_create"
                eventParams={{ locale, surface: 'hero' }}
              >
                {t.start}
              </TrackedLink>
              <PortraitShareButton locale={locale} home={home} />
            </div>
            <PortraitPrice language={locale} />
          </div>
          <div className="portrait-example" role="group" aria-label={t.exampleFlow}>
            <div className="portrait-example-inputs">
              <figure>
                <Image
                  src="/tools/pet-portrait/guide-person.webp"
                  alt=""
                  width={720}
                  height={720}
                  sizes="(max-width: 540px) 20vw, (max-width: 760px) 28vw, 180px"
                />
                <figcaption>{t.person}</figcaption>
              </figure>
              <span className="portrait-example-plus" aria-hidden="true">+</span>
              <figure>
                <Image
                  src="/tools/pet-portrait/guide-pet.webp"
                  alt=""
                  width={720}
                  height={720}
                  sizes="(max-width: 540px) 20vw, (max-width: 760px) 28vw, 180px"
                />
                <figcaption>{t.pet}</figcaption>
              </figure>
            </div>
            <div className="portrait-example-merge">
              <span className="portrait-example-arrow" aria-hidden="true">➜</span>
              <span>{t.merge}</span>
            </div>
            <figure className="portrait-example-result">
              <Image
                src="/tools/pet-portrait/guide-result.webp"
                alt=""
                width={1200}
                height={1200}
                sizes="(max-width: 540px) 63vw, (max-width: 760px) 60vw, 400px"
                preload
              />
              <figcaption>{t.sample}</figcaption>
            </figure>
          </div>
        </section>
      )}

      {home && (
        <p className="portrait-memorial">
          {zh
            ? '想纪念一只离开你身边的宠物？即使从未拍过合照，也可以用珍藏的单照做一张人宠纪念肖像。'
            : 'Remembering a pet you miss? Use a favorite photo of them to make a keepsake together, even if you never had a photo together.'}
        </p>
      )}

      {mode === 'main' && (
        <section className="portrait-how" id="how">
          <h2>{t.how}</h2>
          <ol>
            {HOW_STEPS[locale].map(step => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      <PetPortraitStudio locale={locale} />

      <section className="portrait-keepsakes">
        <h2>{zh ? '把陪伴继续珍藏' : 'Make a little more of the moment'}</h2>
        <p>
          {zh
            ? '购买的合照可以继续做手绘或相框；也可以按场景快速进入送礼、宠物纪念、人狗或人猫合照专题。'
            : 'Use your purchased portrait for artwork or frames, or explore dedicated pages for gifts, memorials, dogs, and cats.'}
        </p>
        <div className="portrait-order-buttons">
          <Link className="portrait-button secondary" href={`/${locale}/tools/hand-drawn-photo/`}>
            {zh ? '宠物 AI 手绘' : 'AI hand-drawn artwork'}
          </Link>
          <Link className="portrait-button secondary" href={`/${locale}/tools/pet-photo/`}>
            {zh ? '相框与相册 / PDF' : 'Frames & albums / PDF'}
          </Link>
          <Link className="portrait-button secondary" href={`/${locale}/gift`}>
            {zh ? '送爸妈的合照礼物' : 'Gift for parents'}
          </Link>
          <Link className="portrait-button secondary" href={`/${locale}/memorial`}>
            {zh ? '宠物纪念合照' : 'Pet memorial'}
          </Link>
          <Link className="portrait-button secondary" href={`/${locale}/dog-portrait`}>
            {zh ? '人狗合照' : 'Dog & owner'}
          </Link>
          <Link className="portrait-button secondary" href={`/${locale}/cat-portrait`}>
            {zh ? '人猫合照' : 'Cat & owner'}
          </Link>
        </div>
      </section>

      {mode === 'main' && (
        <section className="portrait-faq" id="faq" aria-labelledby="portrait-faq-title">
          <h2 id="portrait-faq-title">{faqTitle}</h2>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>
      )}

      <nav className="portrait-legal" aria-label="Legal">
        <Link href={`/${locale}/privacy`}>{zh ? '隐私政策' : 'Privacy Policy'}</Link>
        {mode === 'main' && (
          <>
            <Link href={`/${locale}/terms`}>{zh ? '服务条款' : 'Terms of Service'}</Link>
            <Link href={`/${locale}/acceptable-use`}>{zh ? 'AI 使用规则' : 'AI Acceptable Use'}</Link>
            <SupportContacts zh={zh} />
          </>
        )}
      </nav>
    </main>
  );
}
