import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { isScene, sceneName } from '@/lib/pet-portrait/catalog';
import { supabaseServer } from '@/lib/supabase/server';
import { SupportContacts } from '@/components/support-contacts';
import { HomeLanguage } from './home-language';
import { WalletAccountLink } from './generation-wallet';
import portraitHelp from './portrait-help';
import { accountRoute } from '@/lib/account-language';
import './pet-home.css';

type Locale = 'en' | 'zh';
type Language = Locale | 'es' | 'fr';

const copy = {
  en: {
    nav: 'Main navigation', looks: 'Looks', how: 'How it works', keepsakes: 'Keepsakes', login: 'Log in', account: 'My account', create: 'Create',
    subtitle: 'Portraits & little keepsakes', intro: 'Your photos. Your own little world.', title: 'You, your pet.', accent: 'Beautifully together.',
    description: 'Separate photos. One shared portrait. Turn the faces you love into something worth keeping.',
    find: 'Find my look', sample: 'AI studio sample. Yours is made from your own photos.',
    styles: 'A look for every kind of love.', explore: 'Explore all 115 looks',
    steps: [['Choose your look', 'Explore studio, cozy, outdoor and playful looks.'], ['Add your favorite faces', 'Choose a clear photo of each subject.'], ['Create your portrait', 'See your portraits in your private gallery.']],
    extras: 'Keep the moment going.', extraText: 'Start with your portrait, or bring a favorite photo of your own.',
    drawing: 'Hand-drawn memories', drawingText: 'Turn a portrait or pet photo into a warm illustration.',
    frames: 'Free frames & digital albums', framesText: 'Create frames and digital albums and export them as PNG or PDF.',
    tools: 'More AI tools', privacy: 'Privacy',
  },
  zh: {
    nav: '主导航', looks: '风格', how: '三步制作', keepsakes: '手绘与相册', login: '登录', account: '我的账户', create: '开始制作',
    subtitle: '肖像与纪念作品', intro: '你的照片 · 你们的故事', title: '把你和它，', accent: '留在同一幅画面。',
    description: '不必有一张合照。上传各自的照片，让平凡的陪伴变成值得珍藏的肖像。',
    find: '挑选我的风格', sample: 'AI 风格示例，成片使用你自己的照片制作',
    styles: '找到属于你们的那一幕', explore: '浏览全部 115 种风格',
    steps: [['选一个喜欢的风格', '挑选影棚、居家、户外或趣味场景。'], ['上传你和它的照片', '为每位主角上传一张清晰照片。'], ['生成你的肖像', '在私人相册里查看生成的肖像。']],
    extras: '一张照片，更多珍藏方式', extraText: '从合照继续创作，或直接上传一张自己的宠物照片。',
    drawing: '宠物 AI 手绘', drawingText: '将合照或宠物单照变成温暖的手绘作品。',
    frames: '免费相框与数字相册', framesText: '制作相框与数字相册，导出 PNG 或 PDF。',
    tools: '其他 AI 工具', privacy: '隐私政策',
  },
  es: {
    nav: 'Navegación principal', looks: 'Estilos', how: 'Cómo funciona', keepsakes: 'Recuerdos', login: 'Iniciar sesión', account: 'Mi cuenta', create: 'Crear',
    subtitle: 'Retratos y pequeños recuerdos', intro: 'Tus fotos, tu pequeño mundo.', title: 'Tú y tu mascota.', accent: 'Juntos en un retrato.',
    description: 'Combina fotos separadas en un retrato que capture el cariño que os une.',
    find: 'Elegir mi estilo', sample: 'Ejemplo creado con IA. Tu retrato se hará con tus propias fotos.',
    styles: 'Un estilo para cada historia.', explore: 'Explorar los 115 estilos',
    steps: [['Elige tu estilo', 'Descubre escenas de estudio, de casa, al aire libre y divertidas.'], ['Sube tus fotos', 'Elige una foto clara de cada protagonista.'], ['Crea tu retrato', 'Consulta tus retratos en tu galería privada.']],
    extras: 'Más formas de guardar el momento.', extraText: 'Empieza con tu retrato o con una foto de tu mascota.',
    drawing: 'Ilustraciones', drawingText: 'Convierte tu retrato o la foto de tu mascota en una ilustración.',
    frames: 'Marcos y álbumes gratuitos', framesText: 'Crea marcos y álbumes digitales y expórtalos en PNG o PDF.',
    tools: 'Más herramientas de IA', privacy: 'Privacidad',
  },
  fr: {
    nav: 'Navigation principale', looks: 'Styles', how: 'Comment ça marche', keepsakes: 'Souvenirs', login: 'Se connecter', account: 'Mon compte', create: 'Créer',
    subtitle: 'Portraits et petits souvenirs', intro: 'Vos photos, votre petit monde.', title: 'Vous et votre animal.', accent: 'Réunis dans un portrait.',
    description: 'Réunissez des photos séparées en un portrait qui capture votre complicité.',
    find: 'Choisir mon style', sample: 'Exemple créé par IA. Votre portrait sera réalisé à partir de vos photos.',
    styles: 'Un style pour chaque histoire.', explore: 'Explorer les 115 styles',
    steps: [['Choisissez votre style', 'Découvrez des scènes en studio, à la maison, en plein air ou plus ludiques.'], ['Ajoutez vos photos', 'Choisissez une photo nette de chaque sujet.'], ['Créez votre portrait', 'Retrouvez vos portraits dans votre galerie privée.']],
    extras: 'D’autres façons de garder ce souvenir.', extraText: 'Partez de votre portrait ou d’une photo de votre animal.',
    drawing: 'Illustrations', drawingText: 'Transformez votre portrait ou la photo de votre animal en illustration.',
    frames: 'Cadres et albums gratuits', framesText: 'Créez des cadres et des albums numériques, puis exportez-les en PNG ou PDF.',
    tools: 'Autres outils IA', privacy: 'Confidentialité',
  },
};

async function AccountLink({ locale, language }: { locale: Locale; language: Language }) {
  const client = await supabaseServer();
  const result = await client?.auth.getUser();
  const account = accountRoute('/account', language);
  return result?.data.user
    ? <WalletAccountLink locale={locale} language={language} signedIn />
    : <Link href={accountRoute('/auth/login', language, account)}>{copy[language].login}</Link>;
}

export default function Home({ locale, query }: { locale: Locale; query: string }) {
  const requested = new URLSearchParams(query).get('lang');
  const language = locale === 'en' && (requested === 'es' || requested === 'fr') ? requested : locale;
  const t = copy[language];
  const [startNote, faqTitle, exampleTitle, sourceLabel, resultLabel, ...questions] = portraitHelp[language];
  const supplemental = language === 'es' || language === 'fr' ? language : '';
  const studio = `/${locale}/tools/pet-portrait`;
  const looks = studio + '/looks' + (supplemental ? '?lang=' + supplemental : '');
  const picks = ['studio', 'home', 'coast', 'lavender-path', 'hands-under-chin', 'autumn-bench', 'cafe-table', 'winter-window', 'rose-shoulder', 'picnic-partners', 'monochrome-bond', 'pet-ivory', 'knitted-evening', 'sunroom-siesta', 'photo-booth-duo', 'pet-meadow', 'balcony-coffee', 'botanical-arch', 'pet-rose', 'rainy-reading', 'seaside-boardwalk', 'pillow-party', 'pet-charcoal', 'new-year-duo'].filter(isScene);
  return <main className="pet-home" lang={language}>
    <header className="pet-header">
      <Link className="pet-wordmark" href={`/${locale}${supplemental ? '?lang=' + supplemental : ''}`}>pet with me<span>{t.subtitle}</span></Link>
      <nav aria-label={t.nav}>
        <Link href={looks}>{t.looks}</Link><a href="#how-it-works">{t.how}</a><a href="#keepsakes">{t.keepsakes}</a>
        <Suspense fallback={<span aria-hidden="true">…</span>}><AccountLink locale={locale} language={language} /></Suspense>
        <HomeLanguage language={language} /><Link className="pet-cta" href={looks}>{t.create} ↗</Link>
      </nav>
    </header>
    <section className="pet-hero">
      <div><p className="pet-eyebrow">{t.intro}</p><h1>{t.title}<br/><em>{t.accent}</em></h1><p>{t.description}</p>
      <Link className="pet-cta" href={looks}>{t.find} ↗</Link>
      <p className="pet-start-note">{startNote}</p></div>
      <figure><Image src="/tools/pet-portrait/guide-result.webp" alt={t.sample} width={1200} height={1200} preload sizes="(max-width: 760px) 92vw, 48vw"/><figcaption>{t.sample}</figcaption></figure>
    </section>
    <section className="pet-section">
      <h2>{exampleTitle}</h2>
      <Link className="pet-example" href={studio + '/photos?look=studio' + (supplemental ? '&lang=' + supplemental : '')}>
        <figure>
          <div>
            <Image src="/tools/pet-portrait/guide-person.webp" alt="" width={720} height={720} sizes="(max-width: 600px) 28vw, 180px" />
            <Image src="/tools/pet-portrait/guide-pet.webp" alt="" width={720} height={720} sizes="(max-width: 600px) 28vw, 180px" />
          </div>
          <figcaption>{sourceLabel}</figcaption>
        </figure>
        <figure>
          <Image src="/tools/pet-portrait/guide-result.webp" alt="" width={1200} height={1200} sizes="(max-width: 600px) 38vw, 250px" />
          <figcaption>{resultLabel} · {t.create} ↗</figcaption>
        </figure>
      </Link>
    </section>
    <section className="pet-section">
      <div className="pet-section-heading"><h2>{t.styles}</h2><Link href={looks}>{t.explore} ↗</Link></div>
      <div className="pet-look-grid">{picks.map(id => <Link key={id} href={studio + '/photos?look=' + id + (supplemental ? '&lang=' + supplemental : '')}>
        <div><Image src={'/tools/pet-portrait/scenes/' + id + '.webp'} alt={sceneName(id, language)} width={600} height={800} sizes="(max-width: 600px) 45vw, (max-width: 1000px) 30vw, 23vw"/></div>
        <span>{sceneName(id, language)} <b>↗</b></span>
      </Link>)}</div>
    </section>
    <section className="pet-how pet-section" id="how-it-works"><h2>{t.how}</h2>
      <div>{t.steps.map(([title, body], index) => <article key={title}><span>{index + 1}</span><h3>{title}</h3><p>{body}</p></article>)}</div>
      <Link className="pet-cta" href={looks}>{t.create} ↗</Link>
    </section>
    <section className="pet-section" id="keepsakes"><h2>{t.extras}</h2><p>{t.extraText}</p><div className="pet-services">
      <Link href={`/${locale}/tools/hand-drawn-photo/`}><Image src="/tools/pet-photo/example/cleaned/01.webp" alt="" width={600} height={600}/><h3>{t.drawing} ↗</h3><p>{t.drawingText}</p></Link>
      <Link href={`/${locale}/tools/pet-photo/`}><Image src="/tools/pet-photo/assets/demo/preview.webp" alt="" width={600} height={600}/><h3>{t.frames} ↗</h3><p>{t.framesText}</p></Link>
    </div></section>
    <section className="pet-section pet-faq" id="faq">
      <h2>{faqTitle}</h2>
      {questions.map(([question, answer]) => <details key={question}>
        <summary>{question}</summary>
        <p>{answer}</p>
      </details>)}
    </section>
    <footer className="pet-footer"><strong>Pet With Me</strong><Link href={`/${locale}/tools`}>{t.tools}</Link><Link href={`/${locale}/privacy`}>{t.privacy}</Link>
      <Link href={`/${locale}/terms`}>{locale === 'zh' ? '服务条款' : 'Terms of Service'}</Link>
      <Link href={`/${locale}/acceptable-use`}>{locale === 'zh' ? 'AI 使用规则' : 'AI Acceptable Use'}</Link>
      <SupportContacts zh={locale === 'zh'} />
    </footer>
  </main>;
}
