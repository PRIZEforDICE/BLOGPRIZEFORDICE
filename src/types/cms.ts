import { EditorialEntry } from '../data/candycloverData';

export const ADMIN_BOOTSTRAP_EMAIL = 'privatekaweesak@gmail.com';

export const EDITORIAL_CATEGORIES = [
  'THE LATEST',
  'LYRICS',
  'THE STORY',
  'THE CRITIC',
  'THE INTERVIEW',
  'HOW TO',
  'DICE ANNIVERSARY',
  'IN T-POP SCENE',
  'THE LETTER',
  'สุนทรพจน์ DICE',
] as const;

export type EditorialCategory = (typeof EDITORIAL_CATEGORIES)[number];

export function normalizeEditorialCategory(category: string): EditorialCategory {
  if (category === 'BTS ANNIVERSARY') return 'DICE ANNIVERSARY';
  if (category === 'IN K-POP SCENE') return 'IN T-POP SCENE';
  if (category === 'สุนทรพจน์ BTS') return 'สุนทรพจน์ DICE';
  return EDITORIAL_CATEGORIES.includes(category as EditorialCategory)
    ? (category as EditorialCategory)
    : 'THE LATEST';
}

export const CURATED_EDITORIAL_IMAGES = [
  {
    label: 'Concert Stage (Hero)',
    path: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
  },
  {
    label: 'Editorial Portrait',
    path: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
  },
  {
    label: 'Stage Contrast / Critic',
    path: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
  },
  {
    label: 'Album Artwork',
    path: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
  },
  {
    label: 'Music Studio / Interview',
    path: '/src/assets/images/interview_music_studio_1797353477597.jpg',
  },
  {
    label: 'Archive / Feature',
    path: '/src/assets/images/literature_book_cover_1797353479129.jpg',
  },
] as const;

export interface SiteSettings {
  navStoryLabel: string;
  socialXUrl: string;
  socialFacebookUrl: string;
  socialInstagramUrl: string;
  showLatestSection: boolean;
  latestHeading: string;
  showLyricsSection: boolean;
  lyricsHeading: string;
  showStorySection: boolean;
  marqueeTopText: string;
  marqueeBottomRightPrefix: string;
  showCriticSection: boolean;
  criticHeading: string;
  showAllThingsSection: boolean;
  allThingsHeading: string;
  showManifestoQuote: boolean;
  manifestoQuote: string;
  showExpandingBanner: boolean;
  bannerKicker: string;
  bannerLineOne: string;
  bannerLineTwoPrefix: string;
  bannerLineTwoAccent: string;
  defaultPhotoCredit: string;
  footerCopyright: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  navStoryLabel: 'THE LATEST',
  socialXUrl: 'https://x.com/DICE_SONRAY',
  socialFacebookUrl: 'https://www.facebook.com/DICE.SONRAY',
  socialInstagramUrl: 'https://www.instagram.com/dice.sonray/',
  showLatestSection: true,
  latestHeading: 'THE LATEST',
  showLyricsSection: true,
  lyricsHeading: 'DICE’s Discography & Lyrics',
  showStorySection: true,
  marqueeTopText: 'PRIZE FOR DICE',
  marqueeBottomRightPrefix: 'FOR',
  showCriticSection: true,
  criticHeading: 'THE CRITIC & INTERVIEW',
  showAllThingsSection: true,
  allThingsHeading: 'ALL THINGS DICE',
  showManifestoQuote: true,
  manifestoQuote: '“เพราะเราไม่มีช้อยส์ไม่สำเร็จ\nเราต้องสำเร็จให้ได้สักทาง”',
  showExpandingBanner: true,
  bannerKicker: 'www.prizefordice.com',
  bannerLineOne: "7 8 9 LET'S ROLL",
  bannerLineTwoPrefix: 'สวัสดีครับพวกเรา',
  bannerLineTwoAccent: 'DICE',
  defaultPhotoCredit: 'Cr. DICE / PRIZE FOR DICE',
  footerCopyright: '© 2024-2026 PRIZE FOR DICE. All rights reserved.',
};

export type ArticleStatus = 'published' | 'draft';

export interface CmsArticle extends EditorialEntry {
  status: ArticleStatus;
  sortOrder?: number;
  ownerUid?: string;
  isFromFirestore?: boolean;
}

export interface AdminProfile {
  uid: string;
  email: string;
  displayName?: string;
  role: 'admin';
}

export function createBlankCmsArticle(
  defaultCredit = 'Cr. DICE / PRIZE FOR DICE',
  defaultCategory: EditorialCategory = 'THE LATEST'
): CmsArticle {
  return {
    id: `post-${Date.now()}`,
    title: '',
    category: defaultCategory,
    status: 'published',
    author: 'PRIZE FOR DICE',
    date: new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    readTime: '4 min read',
    image: CURATED_EDITORIAL_IMAGES[0].path,
    inlineImage: CURATED_EDITORIAL_IMAGES[0].path,
    inlineCaption: defaultCredit || 'Cr. DICE / PRIZE FOR DICE',
    heroBgText: 'PRIZE FOR DICE',
    leadHeading: '',
    excerpt: '',
    body: [''],
    callouts: [],
    bulletHighlights: [],
    originalLyrics: [],
    thaiLyrics: [],
    tags: [],
    sortOrder: 0,
  };
}
