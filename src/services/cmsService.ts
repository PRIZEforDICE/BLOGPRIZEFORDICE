import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { EditorialEntry } from '../data/candycloverData';
import {
  ActivityLogAction,
  ActivityLogEntry,
  ActivityLogTargetType,
  ADMIN_BOOTSTRAP_EMAIL,
  AdminProfile,
  ArticleStatus,
  CategoryPlacement,
  CmsArticle,
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_SETTINGS,
  normalizeEditorialCategory,
  SiteCategoryItem,
  SiteSettings,
} from '../types/cms';

const SITE_SETTINGS_PATH = 'siteSettings';
const ARTICLES_PATH = 'articles';
const ADMINS_PATH = 'admins';
const ACTIVITY_LOGS_PATH = 'activityLogs';

const VALID_PLACEMENTS: ReadonlySet<CategoryPlacement> = new Set([
  'latest',
  'lyrics',
  'story',
  'critic',
  'all_things',
  'general',
]);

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

function sanitizeCategories(raw: unknown): SiteCategoryItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_CATEGORIES;
  }
  const seen = new Set<string>();
  const cleaned: SiteCategoryItem[] = [];
  for (const item of raw.slice(0, 40)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<SiteCategoryItem>;
    const id = clampString(rec.id, '', 80);
    const label = clampString(rec.label, id, 80);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const placement: CategoryPlacement = VALID_PLACEMENTS.has(rec.placement as CategoryPlacement)
      ? (rec.placement as CategoryPlacement)
      : 'general';
    cleaned.push({ id, label, placement });
  }
  return cleaned.length > 0 ? cleaned : DEFAULT_CATEGORIES;
}

function safeJsonSnapshot(value: unknown): string | undefined {
  try {
    const json = JSON.stringify(value);
    if (!json || json.length > 59000) return undefined;
    return json;
  } catch {
    return undefined;
  }
}

export async function recordActivityLog(input: {
  targetType: ActivityLogTargetType;
  targetId: string;
  targetTitle: string;
  action: ActivityLogAction;
  summary: string;
  beforeSnapshot?: unknown;
  afterSnapshot?: unknown;
  actorUid?: string;
}): Promise<void> {
  try {
    const currentUser = auth.currentUser;
    const actorUid = (input.actorUid || currentUser?.uid || '')
      .trim()
      .replace(/[^a-zA-Z0-9_\-]/g, '')
      .slice(0, 128);
    if (!actorUid) return;

    const actorEmail = clampString(
      currentUser?.email,
      ADMIN_BOOTSTRAP_EMAIL,
      160
    );
    const actorName = clampString(
      currentUser?.displayName,
      actorEmail.split('@')[0],
      120
    );

    const nowMs = Date.now();
    const logId = `log-${nowMs}-${Math.random().toString(36).slice(2, 7)}`;
    const payload: Record<string, unknown> = {
      id: logId,
      targetType: input.targetType,
      targetId: clampString(input.targetId, 'unknown', 128),
      targetTitle: clampString(input.targetTitle, 'รายการเปลี่ยนแปลง', 240),
      action: input.action,
      summary: clampString(input.summary, 'อัปเดตข้อมูล', 500),
      actorUid,
      actorEmail,
      actorName,
      createdAtMs: nowMs,
      createdAt: serverTimestamp(),
    };

    const beforeStr =
      typeof input.beforeSnapshot === 'string'
        ? input.beforeSnapshot.slice(0, 59000)
        : safeJsonSnapshot(input.beforeSnapshot);
    if (beforeStr) payload.beforeSnapshot = beforeStr;

    const afterStr =
      typeof input.afterSnapshot === 'string'
        ? input.afterSnapshot.slice(0, 59000)
        : safeJsonSnapshot(input.afterSnapshot);
    if (afterStr) payload.afterSnapshot = afterStr;

    await setDoc(doc(db, ACTIVITY_LOGS_PATH, logId), payload);
  } catch (err) {
    // Non-blocking audit log write so primary CMS actions never fail silently
    console.warn('Activity log write skipped:', err);
  }
}

export async function fetchActivityLogs(maxItems = 80): Promise<ActivityLogEntry[]> {
  try {
    const q = query(
      collection(db, ACTIVITY_LOGS_PATH),
      orderBy('createdAtMs', 'desc'),
      limit(Math.min(100, Math.max(10, maxItems)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Partial<ActivityLogEntry>;
      return {
        id: d.id,
        targetType: (data.targetType as ActivityLogTargetType) || 'article',
        targetId: data.targetId || '',
        targetTitle: data.targetTitle || '',
        action: (data.action as ActivityLogAction) || 'update',
        summary: data.summary || '',
        beforeSnapshot: data.beforeSnapshot,
        afterSnapshot: data.afterSnapshot,
        actorUid: data.actorUid || '',
        actorEmail: data.actorEmail || '',
        actorName: data.actorName,
        createdAtMs: typeof data.createdAtMs === 'number' ? data.createdAtMs : 0,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ACTIVITY_LOGS_PATH);
  }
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
    const existed = existingSnap.exists();
    const beforeData = existed ? existingSnap.data() : null;
    if (existed && beforeData) {
      await setDoc(adminRef, {
        uid: cleanUid,
        email: beforeData.email || cleanEmail,
        displayName: cleanName,
        role: 'admin',
        createdAt: beforeData.createdAt || serverTimestamp(),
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

    const resultProfile: AdminProfile = {
      uid: cleanUid,
      email: cleanEmail,
      displayName: cleanName,
      role: 'admin',
    };

    await recordActivityLog({
      targetType: 'adminRole',
      targetId: cleanUid,
      targetTitle: cleanEmail,
      action: existed ? 'update' : 'create',
      summary: existed
        ? `อัปเดตข้อมูลยศแอดมิน: ${cleanEmail}`
        : `มอบยศแอดมินให้ ${cleanEmail}`,
      beforeSnapshot: beforeData ? { uid: cleanUid, email: beforeData.email, displayName: beforeData.displayName } : undefined,
      afterSnapshot: resultProfile,
    });

    return resultProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ADMINS_PATH}/${cleanUid}`);
  }
}

export async function revokeAdminRole(uid: string): Promise<void> {
  const cleanUid = uid.trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  if (!cleanUid) return;
  try {
    const snap = await getDoc(doc(db, ADMINS_PATH, cleanUid));
    const beforeData = snap.exists() ? snap.data() : null;
    await deleteDoc(doc(db, ADMINS_PATH, cleanUid));

    if (beforeData) {
      await recordActivityLog({
        targetType: 'adminRole',
        targetId: cleanUid,
        targetTitle: String(beforeData.email || cleanUid),
        action: 'delete',
        summary: `ถอดยศแอดมินของ ${beforeData.email || cleanUid}`,
        beforeSnapshot: {
          uid: cleanUid,
          email: beforeData.email,
          displayName: beforeData.displayName,
        },
      });
    }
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
      categories: sanitizeCategories(data.categories),
    };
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
    if (merged.bannerKicker === 'www.prizefordice.com') {
      merged.bannerKicker = DEFAULT_SITE_SETTINGS.bannerKicker;
    }
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${SITE_SETTINGS_PATH}/main`);
  }
}

export async function saveSiteSettings(
  settings: SiteSettings,
  uid: string,
  options?: { logSummary?: string; logTargetType?: 'siteSettings' | 'category'; skipLog?: boolean }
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
    categories: sanitizeCategories(settings.categories),
  };

  try {
    const existingSnap = await getDoc(docRef);
    const beforeData = existingSnap.exists() ? (existingSnap.data() as Partial<SiteSettings>) : null;
    if (existingSnap.exists() && beforeData) {
      await setDoc(docRef, {
        ...sanitized,
        updatedBy: uid,
        createdAt: (beforeData as Record<string, unknown>).createdAt || serverTimestamp(),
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

    if (!options?.skipLog) {
      const targetType = options?.logTargetType || 'siteSettings';
      const beforeNormalized: SiteSettings = beforeData
        ? { ...DEFAULT_SITE_SETTINGS, ...beforeData, categories: sanitizeCategories(beforeData.categories) }
        : DEFAULT_SITE_SETTINGS;
      await recordActivityLog({
        targetType,
        targetId: 'main',
        targetTitle:
          targetType === 'category'
            ? 'หมวดหมู่บทความเว็บไซต์'
            : 'การตั้งค่าหน้าเว็บไซต์หลัก',
        action: beforeData ? 'update' : 'create',
        summary:
          options?.logSummary ||
          (targetType === 'category'
            ? 'แก้ไข / อัปเดตรายการหมวดหมู่'
            : 'แก้ไขการตั้งค่าหน้าเว็บหลัก / แบนเนอร์'),
        beforeSnapshot: beforeNormalized,
        afterSnapshot: sanitized,
        actorUid: uid,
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

function buildArticlePayload(
  input: CmsArticle,
  docId: string,
  ownerUid: string,
  createdAtValue: unknown
) {
  const validCategory = normalizeEditorialCategory(input.category);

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
    category: validCategory,
    status,
    author: clampString(input.author, 'PRIZE FOR DICE', 80),
    date: clampString(input.date, 'December 17, 2026', 60),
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

  if (input.translations && typeof input.translations === 'object') {
    const allowedLangs = ['th', 'en', 'zh', 'ja', 'ko'] as const;
    const cleanTranslations: Record<string, Record<string, unknown>> = {};
    for (const code of allowedLangs) {
      const entry = input.translations[code];
      if (!entry || typeof entry !== 'object') continue;
      const locObj: Record<string, unknown> = {};
      const tTitle = clampString(entry.title, '', 240);
      const tLead = clampString(entry.leadHeading, '', 320);
      const tExcerpt = clampString(entry.excerpt, '', 500);
      const tBody = Array.isArray(entry.body)
        ? entry.body.map((p) => (typeof p === 'string' ? p.trim().slice(0, 5000) : '')).filter(Boolean).slice(0, 40)
        : [];
      if (tTitle) locObj.title = tTitle;
      if (tLead) locObj.leadHeading = tLead;
      if (tExcerpt) locObj.excerpt = tExcerpt;
      if (tBody.length > 0) locObj.body = tBody;
      if (Object.keys(locObj).length > 0) {
        cleanTranslations[code] = locObj;
      }
    }
    if (Object.keys(cleanTranslations).length > 0) {
      payload.translations = cleanTranslations;
    }
  }

  if (typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder)) {
    payload.sortOrder = input.sortOrder;
  }

  return payload;
}

function stripTimestampsForSnapshot(data: Record<string, unknown>): CmsArticle {
  const { createdAt: _c, updatedAt: _u, ...rest } = data;
  return rest as unknown as CmsArticle;
}

export async function saveArticleToFirestore(
  article: CmsArticle,
  uid: string,
  options?: { skipLog?: boolean; customSummary?: string }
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

    const savedResult: CmsArticle = {
      ...article,
      id: docId,
      category: String(payload.category),
      ownerUid,
      isFromFirestore: true,
    };

    if (!options?.skipLog) {
      const action: ActivityLogAction = existingData ? 'update' : 'create';
      await recordActivityLog({
        targetType: 'article',
        targetId: docId,
        targetTitle: savedResult.title,
        action,
        summary:
          options?.customSummary ||
          (action === 'create'
            ? `เพิ่มบทความใหม่ “${savedResult.title}” (${savedResult.category})`
            : `แก้ไขบทความ “${savedResult.title}”`),
        beforeSnapshot: existingData ? stripTimestampsForSnapshot(existingData) : undefined,
        afterSnapshot: stripTimestampsForSnapshot(payload),
        actorUid: uid,
      });
    }

    return savedResult;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ARTICLES_PATH}/${docId}`);
  }
}

export async function deleteArticleFromFirestore(
  articleId: string,
  options?: { skipLog?: boolean; customSummary?: string }
): Promise<void> {
  const docId = sanitizeId(articleId);
  try {
    const docRef = doc(db, ARTICLES_PATH, docId);
    const snap = await getDoc(docRef);
    const beforeData = snap.exists() ? snap.data() : null;

    await deleteDoc(docRef);

    if (!options?.skipLog && beforeData) {
      const title = String(beforeData.title || docId);
      await recordActivityLog({
        targetType: 'article',
        targetId: docId,
        targetTitle: title,
        action: 'delete',
        summary: options?.customSummary || `ลบบทความ “${title}”`,
        beforeSnapshot: stripTimestampsForSnapshot(beforeData),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ARTICLES_PATH}/${docId}`);
  }
}

export async function restoreFromActivityLog(
  log: ActivityLogEntry,
  uid: string
): Promise<{ message: string; updatedSettings?: SiteSettings }> {
  if (log.targetType === 'siteSettings' || log.targetType === 'category') {
    const rawJson = log.beforeSnapshot || log.afterSnapshot;
    if (!rawJson) {
      throw new Error('ไม่มีข้อมูลสแนปช็อตสำหรับการกู้คืนรายการนี้');
    }
    const parsed = JSON.parse(rawJson) as SiteSettings;
    const saved = await saveSiteSettings(parsed, uid, { skipLog: true });
    await recordActivityLog({
      targetType: log.targetType,
      targetId: log.targetId,
      targetTitle: log.targetTitle,
      action: 'restore',
      summary: `กู้คืน${log.targetType === 'category' ? 'หมวดหมู่' : 'การตั้งค่าเว็บ'}จากประวัติ: ${log.summary}`,
      afterSnapshot: saved,
      actorUid: uid,
    });
    return {
      message: `กู้คืน ${log.targetTitle} สำเร็จแล้ว`,
      updatedSettings: saved,
    };
  }

  if (log.targetType === 'adminRole') {
    const rawJson = log.beforeSnapshot || log.afterSnapshot;
    if (!rawJson) {
      throw new Error('ไม่มีข้อมูลบัญชีแอดมินสำหรับกู้คืน');
    }
    const parsed = JSON.parse(rawJson) as { uid: string; email: string; displayName?: string };
    await grantAdminRole(parsed);
    return { message: `กู้คืนสิทธิ์แอดมินของ ${parsed.email} สำเร็จแล้ว` };
  }

  // Article Restore:
  if (log.action === 'create') {
    // Undo an addition -> remove the created article from Firestore (recording its content so even that undo can be restored!)
    await deleteArticleFromFirestore(log.targetId, { skipLog: true });
    await recordActivityLog({
      targetType: 'article',
      targetId: log.targetId,
      targetTitle: log.targetTitle,
      action: 'restore',
      summary: `ย้อนกลับการเพิ่มบทความ “${log.targetTitle}”`,
      beforeSnapshot: log.afterSnapshot,
      actorUid: uid,
    });
    return { message: `ย้อนกลับการเพิ่มบทความ “${log.targetTitle}” แล้ว` };
  }

  // Undo update / delete / restore -> restore beforeSnapshot (or fallback afterSnapshot)
  const snapshotStr = log.beforeSnapshot || log.afterSnapshot;
  if (!snapshotStr) {
    throw new Error('ไม่มีข้อมูลสำรองในประวัติสำหรับบทความนี้');
  }
  const restoredArticle = JSON.parse(snapshotStr) as CmsArticle;
  const saved = await saveArticleToFirestore(restoredArticle, uid, { skipLog: true });
  await recordActivityLog({
    targetType: 'article',
    targetId: saved.id,
    targetTitle: saved.title,
    action: 'restore',
    summary: `กู้คืนบทความ “${saved.title}” จากประวัติ (${log.action === 'delete' ? 'ที่ถูกลบ' : 'ก่อนแก้ไข'})`,
    afterSnapshot: saved,
    actorUid: uid,
  });
  return { message: `กู้คืนบทความ “${saved.title}” เรียบร้อยแล้ว` };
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
      await recordActivityLog({
        targetType: 'article',
        targetId: 'seed-defaults',
        targetTitle: `นำเข้าบทความตั้งต้น ${count} รายการ`,
        action: 'create',
        summary: `นำเข้าบทความตั้งต้นเข้าสู่ฐานข้อมูลจำนวน ${count} รายการ`,
        actorUid: uid,
      });
    }
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ARTICLES_PATH);
  }
}
