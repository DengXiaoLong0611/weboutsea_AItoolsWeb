import type { Scene } from './catalog.ts';
import type { FaqItem } from '../seo-schema.ts';

export type OccasionSlug = 'memorial' | 'dog-portrait' | 'cat-portrait';

export type OccasionCopy = {
  navLabel: string;
  seoTitle: string;
  seoDescription: string;
  h1: string;
  lead: string;
  cta: string;
  detail: string;
  personLabel: string;
  petLabel: string;
  resultLabel: string;
  highlightsTitle: string;
  highlights: readonly string[];
  faqTitle: string;
  faqs: readonly FaqItem[];
};

export type OccasionConfig = {
  slug: OccasionSlug;
  defaultLook: Scene;
  en: OccasionCopy;
  zh: OccasionCopy;
};

export const OCCASIONS: Record<OccasionSlug, OccasionConfig> = {
  memorial: {
    slug: 'memorial',
    defaultLook: 'home',
    en: {
      navLabel: 'Pet memorial',
      seoTitle: 'AI Pet Memorial Portrait From Two Separate Photos | Pet With Me',
      seoDescription: 'Honor a pet you miss with a natural portrait together from two separate photos. Preview up to 3 watermarked images for free before purchasing HD originals.',
      h1: 'A gentle keepsake portrait with the pet you miss',
      lead: 'Even if you never took a clear photo together, combine one photo of you and a favorite photo of your pet into one warm, realistic portrait.',
      cta: 'Create a memorial portrait',
      detail: 'Start with up to 3 free watermarked previews. Unlock watermark-free HD originals with a one-time package ($9.99–$29.99).',
      personLabel: 'Your photo',
      petLabel: 'Your pet’s favorite photo',
      resultLabel: 'Example of two separate photos combined',
      highlightsTitle: 'Made with care for keepsakes',
      highlights: [
        'Preserves your pet’s unique coat markings, ears, and expression from your favorite photo.',
        'See up to 3 watermarked previews for free before signing in or choosing a package.',
        'One-time HD JPEG packages include 1 to 3 free support redos if any detail looks off.',
      ],
      faqTitle: 'Pet memorial portrait FAQ',
      faqs: [
        ['Can I use an older photo of my pet?', 'Yes. Clear photos with your pet’s face and markings visible work best, even if the background is busy or taken years ago.'],
        ['Do I have to pay before seeing the portrait?', 'No. Every gallery includes up to 3 free watermarked previews so you can check the likeness first.'],
        ['Can I print the finished portrait for a frame?', 'Yes. Unlocked originals are high-resolution watermark-free JPEGs, and we include a free print and PDF frame layout.'],
      ],
    },
    zh: {
      navLabel: '宠物纪念',
      seoTitle: 'AI 宠物纪念合照｜用两张单照弥补没拍合影的遗憾 · Pet With Me',
      seoDescription: '即使和离开的爱宠从未拍过清晰合照，也可以用你和它的单照合成温暖自然的人宠纪念肖像。免费预览最多 3 张，满意后再按需购买高清原片。',
      h1: '和思念的它，留下一张温暖合照',
      lead: '即使过去没来得及一起拍张满意的合影，也能用一张你的照片和一张它的珍藏单照，合成自然柔和的纪念肖像。',
      cta: '制作纪念合照',
      detail: '每个相册可先免费预览最多 3 张带水印成片，满意后再一次性选购高清无水印原片（$9.99–$29.99）。',
      personLabel: '一张你的照片',
      petLabel: '一张它的珍藏照',
      resultLabel: '两张单照合成的肖像示例',
      highlightsTitle: '专为珍藏纪念设计',
      highlights: [
        '尽量保留爱宠原本的毛色花纹、耳朵形态与神态特征。',
        '无需先注册或绑卡，免费查看最多 3 张带水印预览后再决定是否购买。',
        '一次性买断高清原片套餐，包含 1–3 次客服免费重做保障。',
      ],
      faqTitle: '宠物纪念合照常见问题',
      faqs: [
        ['以前拍的老照片可以用吗？', '可以。只要宠物五官和毛色大致清晰即可，背景杂乱也不会影响合成。'],
        ['必须先付款才能看到效果吗？', '不用。每个相册提供最多 3 张免费水印预览，先看像不像再决定是否解锁原片。'],
        ['拿到原片后可以冲印装框吗？', '可以。解锁后提供无水印高清 JPEG，并免费附带相框打印与 PDF 排版工具。'],
      ],
    },
  },
  'dog-portrait': {
    slug: 'dog-portrait',
    defaultLook: 'coast',
    en: {
      navLabel: 'Dog & owner',
      seoTitle: 'AI Dog & Owner Portrait Maker | Turn Separate Photos Into One · Pet With Me',
      seoDescription: 'Create natural dog and owner portraits from two separate photos. Choose from studio, outdoor, and cozy looks with up to 3 free watermarked previews.',
      h1: 'Natural portraits with your dog, from two separate photos',
      lead: 'No more blurry selfies or waiting for your dog to sit still. Upload one photo of you and one of your dog to create a shared studio or outdoor portrait.',
      cta: 'Make a dog & owner portrait',
      detail: 'Works with JPG, PNG, WebP, and iPhone HEIC photos. Preview up to 3 looks for free before unlocking HD downloads.',
      personLabel: 'Your photo',
      petLabel: 'Your dog’s photo',
      resultLabel: 'Example of a dog and owner portrait',
      highlightsTitle: 'Built for every breed and size',
      highlights: [
        'Adapts pose and framing naturally for small companions and large breeds alike.',
        'Over 90 person-and-pet looks across studio, outdoor coast, cozy home, and playful scenes.',
        'Keep 1, 3, or 6 watermark-free HD portraits with a one-time payment and no subscription.',
      ],
      faqTitle: 'Dog & owner portrait FAQ',
      faqs: [
        ['Does it keep my dog’s breed and coat markings accurate?', 'Yes. The portrait model uses your dog’s photo as an identity reference to preserve breed, coat color, ears, and markings.'],
        ['Can I upload photos straight from my iPhone?', 'Yes. Direct HEIC/HEIF upload from iPhone Photos is supported alongside JPG, PNG, and WebP.'],
        ['What happens if a detail needs fixing?', 'Every paid package includes 1 to 3 free support-assisted redos so you end up with a portrait you love.'],
      ],
    },
    zh: {
      navLabel: '人狗合照',
      seoTitle: 'AI 人狗合照肖像｜两张单照合成自然大片 · Pet With Me',
      seoDescription: '不用再发愁狗狗不看镜头。上传一张你的单照和一张狗狗照片，从影棚、海岸、居家等 90+ 风格中生成自然人狗合照，免费预览最多 3 张。',
      h1: '不用等它配合看镜头，两张单照合成人狗大片',
      lead: '告别糊掉的自拍。上传一张你的正脸照和一张狗狗单照，AI 为你们匹配自然的光线、构图与互动姿势。',
      cta: '生成人狗合照',
      detail: '支持手机直传 JPG、PNG、WebP 与 iPhone HEIC。先免费预览最多 3 张，再按需解锁无水印原片。',
      personLabel: '本人照片',
      petLabel: '狗狗照片',
      resultLabel: '人狗合照成品示例',
      highlightsTitle: '适配各种犬种与体型',
      highlights: [
        '根据小型犬、中大型犬的真实体型自动匹配舒适自然的合影姿态。',
        '内置 90+ 人宠合照场景，涵盖影棚质感、金色海岸、温馨居家与户外踏青。',
        '支持 1/3/6 张一次性买断套餐，无自动续费订阅。',
      ],
      faqTitle: '人狗合照常见问题',
      faqs: [
        ['能还原狗狗的品种和花纹吗？', '可以。模型以你上传的狗狗单照作为身份参考，重点保留品种体型、毛色斑纹和耳朵特征。'],
        ['iPhone 拍的 HEIC 格式可以直接传吗？', '可以。浏览器自动兼容 HEIC/HEIF 照片，无需提前转换格式。'],
        ['如果细节不够理想怎么办？', '单张、3 张、6 张套餐分别包含 1、2、3 次客服协助免费重做服务。'],
      ],
    },
  },
  'cat-portrait': {
    slug: 'cat-portrait',
    defaultLook: 'studio',
    en: {
      navLabel: 'Cat & owner',
      seoTitle: 'AI Cat & Owner Portrait Maker | Create Portraits Together · Pet With Me',
      seoDescription: 'Turn one photo of you and one photo of your cat into a calm, realistic portrait together. Try up to 3 free watermarked previews before buying HD originals.',
      h1: 'A calm, frame-worthy portrait with your cat',
      lead: 'Cats rarely pose on cue. Combine a clear photo of you and a photo of your cat into a cozy home or editorial studio portrait—without stressing your cat.',
      cta: 'Make a cat & owner portrait',
      detail: 'Preview up to 3 watermarked looks for free. Unlock watermark-free HD JPEGs with a simple one-time package.',
      personLabel: 'Your photo',
      petLabel: 'Your cat’s photo',
      resultLabel: 'Example of a person and pet studio portrait',
      highlightsTitle: 'Designed for cat lovers',
      highlights: [
        'Preserves delicate tabby stripes, calico patches, eye color, and whisker details.',
        'Cozy window light, reading nook, and minimalist studio scenes tailored for indoor cats.',
        'No subscription—pay once for 1, 3, or 6 HD originals with free repeat downloads.',
      ],
      faqTitle: 'Cat & owner portrait FAQ',
      faqs: [
        ['What kind of cat photo gives the best result?', 'A clear photo where your cat’s face, eyes, ears, and coat pattern are easy to see in good lighting.'],
        ['Can I try different cozy and studio styles?', 'Yes. Pick your preferred first look from 90+ person-and-pet scenes and receive up to 3 free watermarked previews per gallery.'],
        ['Are my uploaded photos kept private?', 'Yes. Previews live in your private gallery, and you can delete your gallery and uploaded drafts at any time.'],
      ],
    },
    zh: {
      navLabel: '人猫合照',
      seoTitle: 'AI 人猫合照肖像｜两张单照合成影棚与居家大片 · Pet With Me',
      seoDescription: '猫咪不爱配合拍照？用一张你的照片和一张猫咪单照，在线合成温馨居家或杂志风影棚人猫合照，先看最多 3 张免费预览再购买高清原片。',
      h1: '不打扰猫咪，也能拍出杂志感人猫合照',
      lead: '猫咪很少按指令看镜头。选一张你的清晰单照和一张猫咪照片，就能合成柔和的窗边居家或影棚级人猫肖像。',
      cta: '生成人猫合照',
      detail: '每个相册最多 3 张免费水印预览，满意后再一次性选购 1、3 或 6 张无水印高清原片。',
      personLabel: '本人照片',
      petLabel: '猫咪照片',
      resultLabel: '人宠影棚合照示例',
      highlightsTitle: '专为养猫家庭打造',
      highlights: [
        '精细保留狸花条纹、三花色块、瞳色和耳朵轮廓等猫咪特征。',
        '精选窗边日光、书房阅读角、温柔影棚等室内氛围风格。',
        '一次性购买无水印高清原片，支持无限次免费重新下载与相框排版。',
      ],
      faqTitle: '人猫合照常见问题',
      faqs: [
        ['选什么样的猫咪照片效果最好？', '建议选择光线明亮、能看清猫咪正脸、眼睛、耳朵和毛色花纹的清晰照片。'],
        ['可以换不同风格预览吗？', '可以。可以从 90+ 种人宠风格中选择首选场景，每个相册最多免费预览 3 张。'],
        ['我上传的照片安全吗？', '生成结果仅存放在你的私有相册，你可以随时在页面底部一键删除全部草稿和相册数据。'],
      ],
    },
  },
};

export const OCCASION_SLUGS = Object.keys(OCCASIONS) as OccasionSlug[];
