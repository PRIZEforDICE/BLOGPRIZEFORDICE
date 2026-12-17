import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { EditorialEntry } from '../data/candycloverData';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  AdminProfile,
  ArticleStatus,
  CmsArticle,
  DEFAULT_SITE_SETTINGS,
  EditorialCategory,
  normalizeEditorialCategory,
  SiteSettings,
} from '../types/cms';

const SITE_SETTINGS_PATH = 'siteSettings';
const ARTICLES_PATH = 'articles';
const ADMINS_PATH = 'admins';

function sanitizeId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return cleaned || `article-${Date.now()}`;
}

function clampString(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeOptionalHttpsUrl(val: unknown, maxLen = 300): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, maxLen);
  if (!trimmed) return '';
  return trimmed.startsWith('https://') ? trimmed : '';
}

function sanitizeImagePath(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, maxLen);
  if (!trimmed) return '';
  if (trimmed.startsWith('/') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return '';
}

export async function ensureAdminProfileDoc(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  const adminRef = doc(db, ADMINS_PATH, user.uid);
  try {
    const snap = await getDoc(adminRef);
    if (snap.exists()) {
      return true;
    }
    if (user.email === ADMIN_BOOTSTRAP_EMAIL) {
      await setDoc(adminRef, {
        uid: user.uid,
        email: user.email,
        displayName: clampString(user.displayName, 'PRIZE FOR DICE Admin', 120),
        role: 'admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return true;
    }
    return false;
  } catch (error) {
    // Non-admins get permission-denied when checking or creating; return false gracefully
    if (user.email === ADMIN_BOOTSTRAP_EMAIL) {
      handleFirestoreError(error, OperationType.WRITE, `${ADMINS_PATH}/${user.uid}`);
    }
    return false;
  }
}

export async function fetchAdminProfiles(): Promise<AdminProfile[]> {
  try {
    const q = query(collection(db, ADMINS_PATH), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        email: typeof data.email === 'string' ? data.email : '',
        displayName: typeof data.displayName === 'string' ? data.displayName : '',
        role: 'admin' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMINS_PATH);
  }
}

export async function grantAdminRole(input: {
  uid: string;
  email: string;
  displayName?: string;
}): Promise<AdminProfile> {
  const cleanUid = input.uid.trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  if (!cleanUid) {
    throw new Error('กรุณากรอก Firebase UID ที่ถูกต้อง');
  }
  const cleanEmail = clampString(input.email, '', 160);
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('กรุณากรอกอีเมล Google ที่ถูกต้อง');
  }
  const cleanName = clampString(input.displayName, cleanEmail.split('@')[0], 120);

  const adminRef = doc(db, ADMINS_PATH, cleanUid);
  try {
    const existingSnap = await getDoc(adminRef);
    if (existingSnap.exists()) {
      await setDoc(adminRef, {
        uid: cleanUid,
        email: existingSnap.data().email || cleanEmail,
        displayName: cleanName,
        role: 'admin',
        createdAt: existingSnap.data().createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(adminRef, {
        uid: cleanUid,
        email: cleanEmail,
        displayName: cleanName,
        role: 'admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      uid: cleanUid,
      email: cleanEmail,
      displayName: cleanName,
      role: 'admin',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ADMINS_PATH}/${cleanUid}`);
  }
}

export async function revokeAdminRole(uid: string): Promise<void> {
  const cleanUid = uid.trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  if (!cleanUid) return;
  try {
    await deleteDoc(doc(db, ADMINS_PATH, cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ADMINS_PATH}/${cleanUid}`);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const docRef = doc(db, SITE_SETTINGS_PATH, 'main');
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      return DEFAULT_SITE_SETTINGS;
    }
    const data = snap.data() as Partial<SiteSettings>;
    const merged: SiteSettings = {
      ...DEFAULT_SITE_SETTINGS,
      ...data,
    };
    // Seamlessly upgrade exact untouched legacy template defaults to current DICE defaults
    if (merged.navStoryLabel === 'THE STORY') {
      merged.navStoryLabel = DEFAULT_SITE_SETTINGS.navStoryLabel;
    }
    if (merged.lyricsHeading === 'BTS’ ‘ARIRANG’ Lyrics') {
      merged.lyricsHeading = DEFAULT_SITE_SETTINGS.lyricsHeading;
    }
    if (merged.allThingsHeading === 'ALL THINGS BTS') {
      merged.allThingsHeading = DEFAULT_SITE_SETTINGS.allThingsHeading;
    }
    if (merged.socialXUrl === 'https://x.com/_candyclover') {
      merged.socialXUrl = DEFAULT_SITE_SETTINGS.socialXUrl;
    }
    if (merged.socialFacebookUrl === 'https://www.facebook.com/bts.candyclover') {
      merged.socialFacebookUrl = DEFAULT_SITE_SETTINGS.socialFacebookUrl;
    }
    if (merged.socialInstagramUrl === 'https://www.instagram.com/_candyclover/') {
      merged.socialInstagramUrl = DEFAULT_SITE_SETTINGS.socialInstagramUrl;
    }
    if (merged.defaultPhotoCredit === 'Cr. Unkown') {
      merged.defaultPhotoCredit = DEFAULT_SITE_SETTINGS.defaultPhotoCredit;
    }
    if (merged.footerCopyright === '© 2013-2026 PRIZE FOR DICE. All rights reserved.') {
      merged.footerCopyright = DEFAULT_SITE_SETTINGS.footerCopyright;
    }
    if (merged.manifestoQuote === '“เพราะเราไม่มีช้อยส์ไม่สำเร็จ เราต้องสำเร็จให้ได้สักทาง”') {
      merged.manifestoQuote = DEFAULT_SITE_SETTINGS.manifestoQuote;
    }
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${SITE_SETTINGS_PATH}/main`);
  }
}

export async function saveSiteSettings(
  settings: SiteSettings,
  uid: string
): Promise<SiteSettings> {
  const docRef = doc(db, SITE_SETTINGS_PATH, 'main');
  const sanitized: SiteSettings = {
    navStoryLabel: clampString(settings.navStoryLabel, DEFAULT_SITE_SETTINGS.navStoryLabel, 40),
    socialXUrl: sanitizeOptionalHttpsUrl(settings.socialXUrl, 300),
    socialFacebookUrl: sanitizeOptionalHttpsUrl(settings.socialFacebookUrl, 300),
    socialInstagramUrl: sanitizeOptionalHttpsUrl(settings.socialInstagramUrl, 300),
    showLatestSection: Boolean(settings.showLatestSection),
    latestHeading: clampString(settings.latestHeading, DEFAULT_SITE_SETTINGS.latestHeading, 80),
    showLyricsSection: Boolean(settings.showLyricsSection),
    lyricsHeading: clampString(settings.lyricsHeading, DEFAULT_SITE_SETTINGS.lyricsHeading, 100),
    showStorySection: Boolean(settings.showStorySection),
    marqueeTopText: clampString(settings.marqueeTopText, DEFAULT_SITE_SETTINGS.marqueeTopText, 60),
    marqueeBottomRightPrefix: clampString(
      settings.marqueeBottomRightPrefix,
      DEFAULT_SITE_SETTINGS.marqueeBottomRightPrefix,
      30
    ),
    showCriticSection: Boolean(settings.showCriticSection),
    criticHeading: clampString(settings.criticHeading, DEFAULT_SITE_SETTINGS.criticHeading, 80),
    showAllThingsSection: Boolean(settings.showAllThingsSection),
    allThingsHeading: clampString(
      settings.allThingsHeading,
      DEFAULT_SITE_SETTINGS.allThingsHeading,
      80
    ),
    showManifestoQuote: Boolean(settings.showManifestoQuote),
    manifestoQuote: clampString(
      settings.manifestoQuote,
      DEFAULT_SITE_SETTINGS.manifestoQuote,
      240
    ),
    showExpandingBanner: Boolean(settings.showExpandingBanner),
    bannerKicker: clampString(settings.bannerKicker, DEFAULT_SITE_SETTINGS.bannerKicker, 80),
    bannerLineOne: clampString(settings.bannerLineOne, DEFAULT_SITE_SETTINGS.bannerLineOne, 60),
    bannerLineTwoPrefix: clampString(
      settings.bannerLineTwoPrefix,
      DEFAULT_SITE_SETTINGS.bannerLineTwoPrefix,
      60
    ),
    bannerLineTwoAccent: clampString(
      settings.bannerLineTwoAccent,
      DEFAULT_SITE_SETTINGS.bannerLineTwoAccent,
      30
    ),
    defaultPhotoCredit: clampString(
      settings.defaultPhotoCredit,
      DEFAULT_SITE_SETTINGS.defaultPhotoCredit,
      60
    ),
    footerCopyright: clampString(
      settings.footerCopyright,
      DEFAULT_SITE_SETTINGS.footerCopyright,
      140
    ),
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(docRef, {
        ...sanitized,
        updatedBy: uid,
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...sanitized,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${SITE_SETTINGS_PATH}/main`);
  }
}

export async function fetchPublishedArticles(): Promise<CmsArticle[]> {
  try {
    const q = query(
      collection(db, ARTICLES_PATH),
      where('status', '==', 'published'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as CmsArticle;
      return {
        ...data,
        id: d.id,
        category: normalizeEditorialCategory(data.category),
        isFromFirestore: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ARTICLES_PATH);
  }
}

export async function fetchAllArticlesForAdmin(): Promise<CmsArticle[]> {
  try {
    const q = query(collection(db, ARTICLES_PATH), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as CmsArticle;
      return {
        ...data,
        id: d.id,
        category: normalizeEditorialCategory(data.category),
        isFromFirestore: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ARTICLES_PATH);
  }
}

function toFirestoreCategory(category: EditorialCategory): string {
  if (category === 'DICE ANNIVERSARY') return 'BTS ANNIVERSARY';
  if (category === 'IN T-POP SCENE') return 'IN K-POP SCENE';
  if (category === 'สุนทรพจน์ DICE') return 'สุนทรพจน์ BTS';
  return category;
}

function buildArticlePayload(
  input: CmsArticle,
  docId: string,
  ownerUid: string,
  createdAtValue: unknown
) {
  const validCategory: EditorialCategory = normalizeEditorialCategory(input.category);

  const status: ArticleStatus = input.status === 'draft' ? 'draft' : 'published';
  const cleanBody = (input.body || [])
    .map((p) => p.trim().slice(0, 5000))
    .filter(Boolean)
    .slice(0, 80);

  if (cleanBody.length === 0) {
    cleanBody.push(clampString(input.excerpt, 'เนื้อหาบทความ PRIZE FOR DICE', 500));
  }

  const payload: Record<string, unknown> = {
    id: docId,
    title: clampString(input.title, 'บทความใหม่ PRIZE FOR DICE', 240),
    category: toFirestoreCategory(validCategory),
    status,
    author: clampString(input.author, 'PRIZE FOR DICE', 80),
    date: clampString(input.date, 'December 16, 2026', 60),
    readTime: clampString(input.readTime, '4 min read', 40),
    excerpt: clampString(input.excerpt, cleanBody[0], 500),
    body: cleanBody,
    ownerUid,
    createdAt: createdAtValue,
    updatedAt: serverTimestamp(),
  };

  const img = sanitizeImagePath(input.image, 500);
  if (img) payload.image = img;

  const inlineImg = sanitizeImagePath(input.inlineImage, 500);
  if (inlineImg) payload.inlineImage = inlineImg;

  const inlineCap = clampString(input.inlineCaption, '', 120);
  if (inlineCap) payload.inlineCaption = inlineCap;

  const bgText = clampString(input.heroBgText, '', 40);
  if (bgText) payload.heroBgText = bgText;

  const leadHeading = clampString(input.leadHeading, '', 320);
  if (leadHeading) payload.leadHeading = leadHeading;

  if (Array.isArray(input.callouts) && input.callouts.length > 0) {
    payload.callouts = input.callouts.slice(0, 10).map((c) => ({
      title: clampString(c.title, 'ICYMI', 200),
      body: clampString(c.body, '', 2000),
    }));
  }

  if (Array.isArray(input.bulletHighlights) && input.bulletHighlights.length > 0) {
    payload.bulletHighlights = input.bulletHighlights.slice(0, 20).map((b) => ({
      bold: clampString(b.bold, '', 160),
      text: clampString(b.text, '', 1000),
    }));
  }

  if (Array.isArray(input.originalLyrics) && input.originalLyrics.length > 0) {
    payload.originalLyrics = input.originalLyrics.slice(0, 30);
  }

  if (Array.isArray(input.thaiLyrics) && input.thaiLyrics.length > 0) {
    payload.thaiLyrics = input.thaiLyrics.slice(0, 30);
  }

  if (Array.isArray(input.tags) && input.tags.length > 0) {
    payload.tags = input.tags
      .map((t) => t.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 10);
  }

  if (typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder)) {
    payload.sortOrder = input.sortOrder;
  }

  return payload;
}

export async function saveArticleToFirestore(
  article: CmsArticle,
  uid: string
): Promise<CmsArticle> {
  const docId = sanitizeId(article.id);
  const docRef = doc(db, ARTICLES_PATH, docId);

  try {
    const existingSnap = await getDoc(docRef);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;
    const ownerUid = existingData?.ownerUid || uid;
    const createdAtValue = existingData?.createdAt || serverTimestamp();

    const payload = buildArticlePayload(article, docId, ownerUid, createdAtValue);
    await setDoc(docRef, payload);

    return {
      ...article,
      id: docId,
      ownerUid,
      isFromFirestore: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ARTICLES_PATH}/${docId}`);
  }
}

export async function deleteArticleFromFirestore(articleId: string): Promise<void> {
  const docId = sanitizeId(articleId);
  try {
    await deleteDoc(doc(db, ARTICLES_PATH, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ARTICLES_PATH}/${docId}`);
  }
}

export async function seedDefaultArticlesToFirestore(
  entries: EditorialEntry[],
  uid: string
): Promise<number> {
  try {
    let count = 0;
    const batch = writeBatch(db);
    const existingSnap = await getDocs(query(collection(db, ARTICLES_PATH), limit(150)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));

    for (const [idx, entry] of entries.entries()) {
      const docId = sanitizeId(entry.id);
      if (existingIds.has(docId)) continue;
      const docRef = doc(db, ARTICLES_PATH, docId);
      const payload = buildArticlePayload(
        {
          ...entry,
          status: 'published',
          sortOrder: idx + 1,
        },
        docId,
        uid,
        serverTimestamp()
      );
      batch.set(docRef, payload);
      count += 1;
    }

    if (count > 0) {
      await batch.commit();
    }
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ARTICLES_PATH);
  }
}
