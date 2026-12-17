import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  History,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { EditorialEntry } from '../data/candycloverData';
import { signInAdminWithGoogle, signOutAdmin } from '../firebase';
import {
  deleteArticleFromFirestore,
  ensureAdminProfileDoc,
  fetchActivityLogs,
  fetchAdminProfiles,
  fetchAllArticlesForAdmin,
  grantAdminRole,
  restoreFromActivityLog,
  revokeAdminRole,
  saveArticleToFirestore,
  saveSiteSettings,
  seedDefaultArticlesToFirestore,
} from '../services/cmsService';
import {
  ActivityLogAction,
  ActivityLogEntry,
  ADMIN_BOOTSTRAP_EMAIL,
  AdminProfile,
  CategoryPlacement,
  CmsArticle,
  createBlankCmsArticle,
  DEFAULT_SITE_SETTINGS,
  getArticleShareUrl,
  getCategoryDisplayLabel,
  getEffectiveCategories,
  SiteCategoryItem,
  SiteSettings,
} from '../types/cms';
import { EditorialArtwork } from './EditorialArtwork';
import { FullScreenArticleStudio } from './FullScreenArticleStudio';
import { ScrollStoryMarqueeSection } from './SectionMarquee';
import { SequentialUnderlineText } from './SequentialUnderlineText';

type AdminTab = 'live' | 'articles' | 'categories' | 'logs' | 'settings';

interface AdminPageProps {
  user: User | null;
  authReady: boolean;
  siteSettings: SiteSettings;
  defaultEntries: EditorialEntry[];
  onSiteSettingsSaved: (updated: SiteSettings) => void;
  onArticlesUpdated: () => Promise<void>;
  onPreviewArticle: (entry: EditorialEntry) => void;
  onBackToSite: () => void;
  onEnterLiveEditor?: () => void;
}

const PLACEMENT_OPTIONS: Array<{ value: CategoryPlacement; label: string }> = [
  { value: 'all_things', label: 'หมวด ALL THINGS DICE (แท็บหน้าแรก)' },
  { value: 'latest', label: 'หมวด THE LATEST (หน้าแรกด้านบน)' },
  { value: 'lyrics', label: 'หมวด DISCOGRAPHY & LYRICS' },
  { value: 'story', label: 'หมวด THE STORY (Marquee)' },
  { value: 'critic', label: 'หมวด THE CRITIC & INTERVIEW' },
  { value: 'general', label: 'หมวดทั่วไป / คลังบทความ' },
];

const ACTION_LABEL: Record<ActivityLogAction, string> = {
  create: 'เพิ่มใหม่',
  update: 'แก้ไข',
  delete: 'ลบออก',
  restore: 'กู้คืน',
};

function formatThaiDateTime(ms: number): string {
  if (!ms) return '-';
  try {
    return new Date(ms).toLocaleString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return String(ms);
  }
}

export const AdminPage: React.FC<AdminPageProps> = ({
  user,
  authReady,
  siteSettings,
  defaultEntries,
  onSiteSettingsSaved,
  onArticlesUpdated,
  onPreviewArticle,
  onBackToSite,
  onEnterLiveEditor,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('live');
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [firestoreArticles, setFirestoreArticles] = useState<CmsArticle[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'published' | 'draft'>('ALL');

  const [editingArticle, setEditingArticle] = useState<CmsArticle | null>(null);
  const [isNewArticle, setIsNewArticle] = useState(false);
  const [savingArticle, setSavingArticle] = useState(false);
  const [deletingArticle, setDeletingArticle] = useState(false);
  const [articleError, setArticleError] = useState<string | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Live homepage preview states
  const [liveCriticTab, setLiveCriticTab] = useState<'THE CRITIC' | 'THE INTERVIEW'>('THE CRITIC');
  const [liveAllThingsTab, setLiveAllThingsTab] = useState<string>('HOW TO');
  const [editingInlineField, setEditingInlineField] = useState<string | null>(null);

  // Category editor states
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryPlacement, setNewCategoryPlacement] = useState<CategoryPlacement>('all_things');
  const [savingCategories, setSavingCategories] = useState(false);

  // Audit Log & Restore states
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logActionFilter, setLogActionFilter] = useState<'ALL' | ActivityLogAction>('ALL');
  const [restoringLogId, setRestoringLogId] = useState<string | null>(null);

  // Team Admin Roles states
  const [adminProfiles, setAdminProfiles] = useState<AdminProfile[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [savingAdminRole, setSavingAdminRole] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const refreshLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const logs = await fetchActivityLogs(80);
      setActivityLogs(logs);
    } catch {
      // Ignore if offline or permissions pending
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function verifyAndLoad() {
      if (!authReady) return;
      if (!user) {
        setIsAdmin(false);
        setFirestoreArticles([]);
        setAdminProfiles([]);
        setActivityLogs([]);
        return;
      }

      setCheckingAdmin(true);
      setAuthError(null);
      try {
        const verifiedAdmin = await ensureAdminProfileDoc(user);
        if (!active) return;
        setIsAdmin(verifiedAdmin);
        if (verifiedAdmin) {
          setLoadingArticles(true);
          setLoadingAdmins(true);
          setLoadingLogs(true);
          const [loaded, admins, logs] = await Promise.all([
            fetchAllArticlesForAdmin(),
            fetchAdminProfiles(),
            fetchActivityLogs(80).catch(() => [] as ActivityLogEntry[]),
          ]);
          if (!active) return;
          setFirestoreArticles(loaded);
          setAdminProfiles(admins);
          setActivityLogs(logs);
        }
      } catch (err) {
        if (!active) return;
        setAuthError(
          err instanceof Error ? err.message : 'ไม่สามารถตรวจสอบสิทธิ์แอดมินได้'
        );
      } finally {
        if (active) {
          setCheckingAdmin(false);
          setLoadingArticles(false);
          setLoadingAdmins(false);
          setLoadingLogs(false);
        }
      }
    }
    verifyAndLoad();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  const effectiveCategories = useMemo(
    () => getEffectiveCategories(settingsDraft.categories),
    [settingsDraft.categories]
  );

  const allThingsCategoryItems = useMemo(() => {
    const list = effectiveCategories.filter((c) => c.placement === 'all_things');
    return list.length > 0 ? list : effectiveCategories.slice(0, 4);
  }, [effectiveCategories]);

  useEffect(() => {
    if (
      allThingsCategoryItems.length > 0 &&
      !allThingsCategoryItems.some((c) => c.id === liveAllThingsTab)
    ) {
      setLiveAllThingsTab(allThingsCategoryItems[0].id);
    }
  }, [allThingsCategoryItems, liveAllThingsTab]);

  // Combine Firestore articles + bundled defaults (Firestore overrides defaults by id)
  const mergedAdminArticles = useMemo<CmsArticle[]>(() => {
    const byId = new Map<string, CmsArticle>();
    for (const def of defaultEntries) {
      byId.set(def.id, {
        ...def,
        status: 'published',
        isFromFirestore: false,
      });
    }
    for (const fsDoc of firestoreArticles) {
      byId.set(fsDoc.id, {
        ...fsDoc,
        isFromFirestore: true,
      });
    }
    return Array.from(byId.values());
  }, [defaultEntries, firestoreArticles]);

  // Section groupings matching App.tsx so Admin Live Canvas mirrors the real website 1:1
  const liveSections = useMemo(() => {
    const latestCats = new Set([
      'THE LATEST',
      ...effectiveCategories.filter((c) => c.placement === 'latest').map((c) => c.id),
    ]);
    const lyricCats = new Set([
      'LYRICS',
      ...effectiveCategories.filter((c) => c.placement === 'lyrics').map((c) => c.id),
    ]);
    const storyCats = new Set([
      'THE STORY',
      ...effectiveCategories.filter((c) => c.placement === 'story').map((c) => c.id),
    ]);
    const criticCats = new Set([
      'THE CRITIC',
      'THE INTERVIEW',
      ...effectiveCategories.filter((c) => c.placement === 'critic').map((c) => c.id),
    ]);
    const allThingsCats = new Set([
      'HOW TO',
      'DICE ANNIVERSARY',
      'IN T-POP SCENE',
      'THE LETTER',
      ...allThingsCategoryItems.map((c) => c.id),
    ]);

    const latest = mergedAdminArticles.filter((a) => latestCats.has(a.category));
    const lyrics = mergedAdminArticles.filter((a) => lyricCats.has(a.category));
    const stories = mergedAdminArticles.filter((a) => storyCats.has(a.category));
    const critic = mergedAdminArticles.filter((a) => criticCats.has(a.category));
    const allThings = mergedAdminArticles.filter((a) => allThingsCats.has(a.category));

    const criticFiltered =
      liveCriticTab === 'THE INTERVIEW'
        ? [
            ...critic.filter((a) => a.category === 'THE INTERVIEW'),
            ...critic.filter((a) => a.category !== 'THE INTERVIEW'),
          ]
        : critic;

    const allThingsFiltered = [
      ...allThings.filter((a) => a.category === liveAllThingsTab),
      ...allThings.filter((a) => a.category !== liveAllThingsTab),
    ];

    return {
      latestLead: latest[0] || mergedAdminArticles[0],
      latestSecondary: latest.slice(1, 5),
      lyrics,
      leadStory: stories[0] || latest[0],
      secondaryStories: stories.slice(1, 3),
      storyList: stories.slice(3, 8),
      criticTop3: criticFiltered.slice(0, 3),
      criticBottom4: criticFiltered.slice(3, 7),
      allThingsTop3: allThingsFiltered.slice(0, 3),
    };
  }, [allThingsCategoryItems, effectiveCategories, liveAllThingsTab, liveCriticTab, mergedAdminArticles]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedAdminArticles.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      const catLabel = getCategoryDisplayLabel(item.category, effectiveCategories).toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        catLabel.includes(q)
      );
    });
  }, [mergedAdminArticles, searchQuery, categoryFilter, statusFilter, effectiveCategories]);

  const filteredLogs = useMemo(() => {
    if (logActionFilter === 'ALL') return activityLogs;
    return activityLogs.filter((l) => l.action === logActionFilter);
  }, [activityLogs, logActionFilter]);

  const counts = useMemo(() => {
    const total = mergedAdminArticles.length;
    const published = mergedAdminArticles.filter((a) => a.status === 'published').length;
    const draft = mergedAdminArticles.filter((a) => a.status === 'draft').length;
    return { total, published, draft };
  }, [mergedAdminArticles]);

  const handleLogin = async () => {
    setAuthError(null);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'การเข้าสู่ระบบถูกยกเลิกหรือไม่สำเร็จ'
      );
    }
  };

  const handleOpenEditArticle = (item: CmsArticle) => {
    setArticleError(null);
    setEditingArticle({
      ...item,
      body: item.body?.length ? [...item.body] : [''],
      callouts: item.callouts ? [...item.callouts] : [],
      bulletHighlights: item.bulletHighlights ? [...item.bulletHighlights] : [],
      originalLyrics: item.originalLyrics ? [...item.originalLyrics] : [],
      thaiLyrics: item.thaiLyrics ? [...item.thaiLyrics] : [],
      tags: item.tags ? [...item.tags] : [],
    });
    setIsNewArticle(false);
  };

  const handleOpenNewArticle = (defaultCategory = 'THE LATEST') => {
    setArticleError(null);
    setEditingArticle(createBlankCmsArticle(settingsDraft.defaultPhotoCredit, defaultCategory));
    setIsNewArticle(true);
  };

  const handleSaveArticle = async (updatedArticle: CmsArticle) => {
    if (!user) return;
    if (!updatedArticle.title.trim()) {
      setArticleError('กรุณากรอกชื่อเรื่องบทความ');
      return;
    }

    setSavingArticle(true);
    setArticleError(null);
    try {
      const saved = await saveArticleToFirestore(updatedArticle, user.uid);
      setFirestoreArticles((prev) => {
        const filtered = prev.filter((item) => item.id !== saved.id);
        return [saved, ...filtered];
      });
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      setEditingArticle(null);
      setIsNewArticle(false);
      showToast('บันทึกบทความและอัปเดตประวัติแล้ว');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'บันทึกบทความไม่สำเร็จ';
      setArticleError(msg);
      showToast(msg);
    } finally {
      setSavingArticle(false);
    }
  };

  const handleToggleStatus = async (item: CmsArticle) => {
    if (!user) return;
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      const saved = await saveArticleToFirestore(
        { ...item, status: nextStatus },
        user.uid,
        {
          customSummary:
            nextStatus === 'published'
              ? `เผยแพร่บทความ “${item.title}”`
              : `เปลี่ยนสถานะบทความ “${item.title}” เป็นฉบับร่าง`,
        }
      );
      setFirestoreArticles((prev) => {
        const filtered = prev.filter((a) => a.id !== saved.id);
        return [saved, ...filtered];
      });
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      showToast(
        nextStatus === 'published'
          ? 'เผยแพร่บทความบนหน้าเว็บแล้ว'
          : 'ย้ายบทความไปเป็นฉบับร่างแล้ว'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เปลี่ยนสถานะไม่สำเร็จ');
    }
  };

  const handleDeleteArticle = async (item: CmsArticle) => {
    if (!item.isFromFirestore) {
      showToast('บทความนี้เป็นค่าเริ่มต้น ให้เปลี่ยนสถานะเป็นฉบับร่างแทนการลบ');
      return;
    }
    setDeletingArticle(true);
    try {
      await deleteArticleFromFirestore(item.id);
      setFirestoreArticles((prev) => prev.filter((a) => a.id !== item.id));
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      setEditingArticle(null);
      setIsNewArticle(false);
      showToast('ลบบทความแล้ว (กู้คืนได้จากหน้าประวัติ)');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ลบบทความไม่สำเร็จ');
    } finally {
      setDeletingArticle(false);
    }
  };

  const handleSeedDefaults = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const added = await seedDefaultArticlesToFirestore(defaultEntries, user.uid);
      const refreshed = await fetchAllArticlesForAdmin();
      setFirestoreArticles(refreshed);
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      showToast(
        added > 0
          ? `นำเข้าบทความตั้งต้นเพิ่ม ${added} รายการแล้ว`
          : 'บทความตั้งต้นทั้งหมดอยู่ในฐานข้อมูลแล้ว'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'นำเข้าข้อมูลไม่สำเร็จ');
    } finally {
      setSeeding(false);
    }
  };

  const persistSettings = async (
    nextSettings: SiteSettings,
    summary: string,
    targetType: 'siteSettings' | 'category' = 'siteSettings'
  ) => {
    if (!user) return;
    setSavingSettings(true);
    try {
      const saved = await saveSiteSettings(nextSettings, user.uid, {
        logSummary: summary,
        logTargetType: targetType,
      });
      setSettingsDraft(saved);
      onSiteSettingsSaved(saved);
      await refreshLogs();
      showToast('บันทึกการเปลี่ยนแปลงเรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSettingsForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistSettings(settingsDraft, 'อัปเดตการตั้งค่าหน้าเว็บไซต์หลักและแบรนด์');
  };

  const handleUpdateCategoryItem = async (
    catId: string,
    patch: Partial<SiteCategoryItem>
  ) => {
    const prev = effectiveCategories.find((c) => c.id === catId);
    const updatedList = effectiveCategories.map((c) =>
      c.id === catId ? { ...c, ...patch } : c
    );
    const nextSettings: SiteSettings = { ...settingsDraft, categories: updatedList };
    setSettingsDraft(nextSettings);
    if (!user) return;
    setSavingCategories(true);
    try {
      const saved = await saveSiteSettings(nextSettings, user.uid, {
        logTargetType: 'category',
        logSummary:
          patch.label && prev && patch.label !== prev.label
            ? `เปลี่ยนชื่อหมวดหมู่ “${prev.label}” เป็น “${patch.label}”`
            : `แก้ไขหมวดหมู่ “${prev?.label || catId}”`,
      });
      setSettingsDraft(saved);
      onSiteSettingsSaved(saved);
      await refreshLogs();
      showToast('บันทึกชื่อหมวดหมู่เรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เปลี่ยนชื่อหมวดหมู่ไม่สำเร็จ');
    } finally {
      setSavingCategories(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim().slice(0, 80);
    if (!trimmed) {
      showToast('กรุณากรอกชื่อหมวดหมู่ใหม่');
      return;
    }
    if (effectiveCategories.some((c) => c.id.toLowerCase() === trimmed.toLowerCase() || c.label.toLowerCase() === trimmed.toLowerCase())) {
      showToast('มีหมวดหมู่ชื่อนี้อยู่แล้ว');
      return;
    }
    const newItem: SiteCategoryItem = {
      id: trimmed,
      label: trimmed,
      placement: newCategoryPlacement,
    };
    const nextSettings: SiteSettings = {
      ...settingsDraft,
      categories: [...effectiveCategories, newItem],
    };
    setSavingCategories(true);
    try {
      if (!user) return;
      const saved = await saveSiteSettings(nextSettings, user.uid, {
        logTargetType: 'category',
        logSummary: `เพิ่มหมวดหมู่ใหม่ “${trimmed}”`,
      });
      setSettingsDraft(saved);
      onSiteSettingsSaved(saved);
      setNewCategoryName('');
      await refreshLogs();
      showToast(`เพิ่มหมวดหมู่ “${trimmed}” เรียบร้อยแล้ว`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เพิ่มหมวดหมู่ไม่สำเร็จ');
    } finally {
      setSavingCategories(false);
    }
  };

  const handleDeleteCategory = async (cat: SiteCategoryItem) => {
    if (effectiveCategories.length <= 1) {
      showToast('ต้องมีหมวดหมู่เหลืออยู่อย่างน้อย 1 หมวดหมู่');
      return;
    }
    const nextSettings: SiteSettings = {
      ...settingsDraft,
      categories: effectiveCategories.filter((c) => c.id !== cat.id),
    };
    setSavingCategories(true);
    try {
      if (!user) return;
      const saved = await saveSiteSettings(nextSettings, user.uid, {
        logTargetType: 'category',
        logSummary: `ลบหมวดหมู่ “${cat.label}”`,
      });
      setSettingsDraft(saved);
      onSiteSettingsSaved(saved);
      if (categoryFilter === cat.id) setCategoryFilter('ALL');
      await refreshLogs();
      showToast(`ลบหมวดหมู่ “${cat.label}” แล้ว (กู้คืนได้ในประวัติ LOG)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ลบหมวดหมู่ไม่สำเร็จ');
    } finally {
      setSavingCategories(false);
    }
  };

  const handleRestoreLog = async (log: ActivityLogEntry) => {
    if (!user) return;
    setRestoringLogId(log.id);
    try {
      const result = await restoreFromActivityLog(log, user.uid);
      if (result.updatedSettings) {
        setSettingsDraft(result.updatedSettings);
        onSiteSettingsSaved(result.updatedSettings);
      }
      const refreshed = await fetchAllArticlesForAdmin();
      setFirestoreArticles(refreshed);
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      showToast(result.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ไม่สามารถกู้คืนรายการนี้ได้');
    } finally {
      setRestoringLogId(null);
    }
  };

  const handleCopyArticleLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(getArticleShareUrl(id));
      setCopiedId(id);
      showToast('คัดลอกลิงก์แชร์ blog.prizefordice.com แล้ว');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Safe fallback
    }
  };

  const handleGrantAdminRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdminRole(true);
    try {
      await grantAdminRole({
        uid: newAdminUid,
        email: newAdminEmail,
        displayName: newAdminName,
      });
      const updated = await fetchAdminProfiles();
      setAdminProfiles(updated);
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      await refreshLogs();
      showToast('เพิ่มสิทธิ์แอดมินเรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เพิ่มสิทธิ์แอดมินไม่สำเร็จ');
    } finally {
      setSavingAdminRole(false);
    }
  };

  const handleRevokeAdminRole = async (uid: string) => {
    try {
      await revokeAdminRole(uid);
      setAdminProfiles((prev) => prev.filter((p) => p.uid !== uid));
      await refreshLogs();
      showToast('ถอดสิทธิ์แอดมินออกแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ถอดสิทธิ์ไม่สำเร็จ');
    }
  };

  const handleCopyUid = () => {
    if (!user) return;
    navigator.clipboard?.writeText(user.uid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 1800);
  };

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen bg-white text-[#111111] flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <img
            src="/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png"
            alt="PRIZE FOR DICE"
            referrerPolicy="no-referrer"
            className="h-10 w-[124px] object-cover mx-auto"
          />
          <p className="text-xs text-neutral-500">กำลังตรวจสอบสิทธิ์เข้าสู่ห้องจัดการเนื้อหา...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-white text-[#111111] flex flex-col">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-[#111111] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>กลับหน้าเว็บไซต์หลัก</span>
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center p-5">
          <div className="max-w-md w-full bg-white border border-black/[0.08] rounded-[28px] shadow-[0_24px_60px_rgba(17,17,17,0.08)] overflow-hidden">
            <div className="px-7 pt-8 pb-5 border-b border-neutral-100 space-y-3 text-center">
              <img
                src="/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png"
                alt="PRIZE FOR DICE"
                referrerPolicy="no-referrer"
                className="h-11 w-[132px] object-cover mx-auto"
              />
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                  Editorial Studio
                </div>
                <h1 className="mt-1 text-xl font-bold text-[#111111] tracking-tight">
                  เข้าสู่ระบบจัดการหลังบ้าน
                </h1>
              </div>
            </div>

            <div className="p-7 space-y-5">
              <p className="text-sm text-neutral-600 leading-relaxed text-center">
                แก้ไขบทความ จัดการหมวดหมู่ ดูหน้าเว็บจริงแบบเรียลไทม์ และกู้คืนประวัติการแก้ไขได้ครบถ้วน
              </p>

              {authError && (
                <div className="p-3.5 rounded-[14px] bg-red-50 border border-red-200 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleLogin}
                  className="w-full py-3 px-5 rounded-[12px] bg-[#111111] hover:bg-[#7C3AED] text-white text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer"
                >
                  เข้าสู่ระบบด้วยบัญชี Google
                </button>
                <button
                  type="button"
                  onClick={onBackToSite}
                  className="w-full py-2.5 px-5 rounded-[12px] border border-black/[0.1] hover:border-[#111111] text-neutral-700 hover:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>กลับหน้าเว็บไซต์หลัก</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-white text-[#111111] flex items-center justify-center p-5">
        <div className="max-w-md w-full bg-white border border-black/[0.08] rounded-[28px] shadow-[0_24px_60px_rgba(17,17,17,0.08)] overflow-hidden">
          <div className="px-6 py-5 border-b border-neutral-100 flex items-center justify-between gap-4">
            <img
              src="/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png"
              alt="PRIZE FOR DICE"
              referrerPolicy="no-referrer"
              className="h-8 w-[96px] object-cover"
            />
            <button
              type="button"
              onClick={onBackToSite}
              aria-label="กลับหน้าเว็บไซต์"
              className="w-9 h-9 rounded-[10px] border border-neutral-200 text-neutral-600 hover:text-[#111111] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <h1 className="text-lg font-bold text-[#111111]">
                บัญชีนี้ยังไม่ได้รับยศแอดมิน
              </h1>
              <p className="mt-1.5 text-sm text-neutral-600 leading-relaxed">
                คุณเข้าสู่ระบบด้วย <span className="font-semibold text-[#111111]">{user.email}</span>{' '}
                กรุณาเข้าสู่ระบบด้วย {ADMIN_BOOTSTRAP_EMAIL} หรือส่ง UID ด้านล่างให้แอดมินหลักเพิ่มสิทธิ์
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] border border-neutral-200">
              <span className="text-[11px] font-mono text-neutral-700 truncate">
                UID: {user.uid}
              </span>
              <button
                type="button"
                onClick={handleCopyUid}
                className="text-xs font-medium text-[#7C3AED] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedUid ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  await signOutAdmin();
                  await handleLogin();
                }}
                className="flex-1 py-2.5 px-5 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-all cursor-pointer"
              >
                เปลี่ยนบัญชี Google
              </button>
              <button
                type="button"
                onClick={onBackToSite}
                className="flex-1 py-2.5 px-5 rounded-[10px] border border-neutral-200 hover:border-[#111111] text-neutral-700 text-xs font-semibold transition-all cursor-pointer"
              >
                กลับหน้าเว็บไซต์
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const navTabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'live', label: 'หน้าเว็บจริง & แก้ไขทันที' },
    { id: 'articles', label: 'คลังบทความทั้งหมด' },
    { id: 'categories', label: 'จัดการหมวดหมู่' },
    { id: 'logs', label: 'ประวัติ LOG & กู้คืน' },
    { id: 'settings', label: 'ตั้งค่า & ทีมงาน' },
  ];

  const renderSectionControlBar = (
    title: string,
    visible: boolean,
    onToggle: () => void,
    addCategory: string,
    addLabel = 'เพิ่มบทความในหมวดนี้'
  ) => (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-[12px] bg-[#FAFAFA] border border-black/[0.07] mb-4">
      <div className="flex items-center gap-2.5 text-xs">
        <span className="font-bold uppercase tracking-wider text-[#111111]">{title}</span>
        <span className="text-neutral-300" aria-hidden="true">·</span>
        <span className={visible ? 'text-[#7C3AED] font-medium' : 'text-neutral-500'}>
          {visible ? 'แสดงบนหน้าเว็บ' : 'ซ่อนอยู่'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-white border border-black/[0.08] hover:border-[#111111] text-[11px] font-medium text-[#111111] cursor-pointer whitespace-nowrap"
        >
          {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>{visible ? 'ซ่อนหมวด' : 'เปิดแสดงหมวด'}</span>
        </button>
        <button
          type="button"
          onClick={() => handleOpenNewArticle(addCategory)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[9px] bg-[#111111] hover:bg-[#7C3AED] text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{addLabel}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      {/* FULL-SCREEN LIVE WEBSITE ARTICLE STUDIO */}
      <AnimatePresence>
        {editingArticle && (
          <FullScreenArticleStudio
            key={editingArticle.id}
            article={editingArticle}
            isNew={isNewArticle}
            saving={savingArticle}
            deleting={deletingArticle}
            errorMsg={articleError}
            siteSettings={{ ...settingsDraft, categories: effectiveCategories }}
            relatedEntries={mergedAdminArticles}
            onSave={handleSaveArticle}
            onCancel={() => {
              setEditingArticle(null);
              setIsNewArticle(false);
              setArticleError(null);
            }}
            onDelete={
              editingArticle.isFromFirestore
                ? () => handleDeleteArticle(editingArticle)
                : undefined
            }
            onOpenFullArticleView={onPreviewArticle}
          />
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            key="admin-toast"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            className="fixed bottom-5 right-5 z-[85] bg-[#111111] text-white px-4 py-2.5 rounded-[12px] text-xs font-medium shadow-xl flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#A78BFA] shrink-0" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WEBSITE-MATCHED FLOATING TOP BAR (Identical architecture to src/components/Header.tsx) */}
      <header className="sticky top-0 z-30 pt-2.5 sm:pt-3 px-3 sm:px-5 lg:px-6 xl:px-7 bg-gradient-to-b from-white via-white/95 to-transparent">
        <div className="w-full rounded-[14px] border border-black/[0.08] bg-white/85 backdrop-blur-xl px-3.5 sm:px-5 lg:px-6 h-14 sm:h-[60px] flex items-center justify-between gap-3 shadow-[0_8px_28px_rgba(17,17,17,0.06)]">
          {/* Left: Brand Logo + Navigation */}
          <div className="flex items-center gap-4 lg:gap-6 min-w-0">
            <button
              type="button"
              onClick={onBackToSite}
              aria-label="กลับหน้าแรก PRIZE FOR DICE"
              className="inline-flex items-center shrink-0 overflow-hidden h-10 w-[104px] sm:w-[116px] cursor-pointer"
            >
              <img
                src="/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png"
                alt="PRIZE FOR DICE"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center scale-[1.08]"
              />
            </button>

            <nav aria-label="เมนูห้องแอดมิน" className="hidden lg:flex items-center gap-4 xl:gap-6">
              {navTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative py-2 text-[12px] tracking-[0.02em] whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[#111111] font-semibold'
                        : 'text-[#18181B]/75 hover:text-[#7C3AED] font-medium'
                    }`}
                  >
                    {tab.label}
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#111111] transition-transform duration-300 origin-left ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenNewArticle('THE LATEST')}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เขียนบทความใหม่</span>
            </button>

            {onEnterLiveEditor && (
              <button
                type="button"
                onClick={onEnterLiveEditor}
                className="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-black/[0.1] bg-white hover:border-[#7C3AED] text-xs font-medium text-[#111111] hover:text-[#7C3AED] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>จิ้มแก้บนหน้าเว็บ</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackToSite}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-black/[0.1] bg-white hover:border-[#111111] text-xs font-medium text-[#111111] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>ดูหน้าเว็บจริง</span>
            </button>

            <button
              type="button"
              onClick={() => signOutAdmin()}
              aria-label="ออกจากระบบ"
              title={`ออกจากระบบ (${user.email || ''})`}
              className="w-9 h-9 rounded-[10px] border border-black/[0.1] text-neutral-600 hover:text-red-600 hover:border-red-300 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Tab Strip */}
        <div className="lg:hidden mt-2 flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-neutral-200 px-1">
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 text-xs whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#111111] text-[#111111] font-semibold'
                    : 'border-transparent text-neutral-500 font-medium'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* ====================================================================
                TAB 1: LIVE WEBSITE MIRROR & DIRECT VISUAL EDITOR
                (Mirrors every real section of PRIZE FOR DICE with click-to-edit)
               ==================================================================== */}
            {activeTab === 'live' && (
              <div className="pt-5 sm:pt-7 pb-16 space-y-12">
                {/* SECTION 1: HERO LEAD + 2x2 LATEST GRID */}
                <section className="w-full px-3 sm:px-5 lg:px-6 xl:px-7">
                  {renderSectionControlBar(
                    `Section 1 · ${settingsDraft.latestHeading}`,
                    settingsDraft.showLatestSection,
                    () =>
                      persistSettings(
                        { ...settingsDraft, showLatestSection: !settingsDraft.showLatestSection },
                        `${!settingsDraft.showLatestSection ? 'เปิด' : 'ซ่อน'}หมวด THE LATEST`
                      ),
                    'THE LATEST',
                    'เพิ่มบทความใหม่ (THE LATEST)'
                  )}

                  {liveSections.latestLead && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 xl:gap-6 items-stretch">
                      {/* Left Tall Featured Card */}
                      <div className="lg:col-span-6 group relative min-h-[440px] sm:min-h-[580px] rounded-[28px] overflow-hidden isolate bg-[#171226]">
                        <EditorialArtwork
                          image={liveSections.latestLead.image}
                          alt={liveSections.latestLead.title}
                          darkSurface
                          className="transition-transform duration-[1800ms] ease-out group-hover:scale-[1.06]"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-b from-black/68 via-black/25 to-black/15"
                        />

                        {/* Quick Card Controls */}
                        <div className="absolute top-5 right-5 z-20 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(liveSections.latestLead)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-white text-[#111111] hover:bg-[#7C3AED] hover:text-white text-xs font-semibold shadow-lg transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>แก้ไขบทความนี้</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyArticleLink(liveSections.latestLead.id)}
                            title="คัดลอกลิงก์แชร์"
                            className="w-9 h-9 rounded-[10px] bg-black/55 backdrop-blur-md text-white hover:bg-[#7C3AED] inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            {copiedId === liveSections.latestLead.id ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(liveSections.latestLead)}
                          className="relative z-10 h-full w-full flex flex-col justify-start p-7 sm:p-10 text-left cursor-pointer"
                        >
                          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/75 mb-2">
                            {getCategoryDisplayLabel(liveSections.latestLead.category, effectiveCategories)}
                          </span>
                          <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-bold text-white leading-[1.32] max-w-[18ch] text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.3)]">
                            <SequentialUnderlineText text={liveSections.latestLead.title} thickness="thick" />
                          </h2>
                          <div className="mt-5 text-xs text-white/85">
                            {liveSections.latestLead.author} · {liveSections.latestLead.date}
                          </div>
                        </button>
                      </div>

                      {/* Right 2x2 Grid */}
                      <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-x-4 lg:gap-x-5 gap-y-8">
                        {liveSections.latestSecondary.map((post) => (
                          <article key={post.id} className="group flex flex-col">
                            <div className="relative aspect-[4/3.1] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
                              <button
                                type="button"
                                onClick={() => handleOpenEditArticle(post)}
                                className="w-full h-full block cursor-pointer"
                              >
                                <EditorialArtwork
                                  image={post.image}
                                  alt={post.title}
                                  className="transition-transform duration-[1800ms] ease-out group-hover:scale-[1.06]"
                                />
                              </button>
                              <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditArticle(post)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[9px] bg-white/95 backdrop-blur-md text-[#111111] hover:bg-[#7C3AED] hover:text-white text-[11px] font-semibold shadow-md transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>แก้ไข</span>
                                </button>
                                {post.isFromFirestore && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteArticle(post)}
                                    aria-label="ลบบทความ"
                                    className="w-7 h-7 rounded-[9px] bg-white/95 text-neutral-600 hover:text-red-600 inline-flex items-center justify-center shadow-md cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(post)}
                              className="mt-3.5 text-left cursor-pointer"
                            >
                              <h3 className="text-[17px] sm:text-[18.5px] font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors leading-[1.4]">
                                <SequentialUnderlineText text={post.title} />
                              </h3>
                            </button>
                            <div className="mt-1.5 text-[11px] text-neutral-500">
                              {getCategoryDisplayLabel(post.category, effectiveCategories)} · {post.date}
                              {post.status === 'draft' ? ' · ฉบับร่าง' : ''}
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                {/* SECTION 2: DISCOGRAPHY & LYRICS CAROUSEL */}
                <section className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 pt-10 border-t border-neutral-200/80">
                  {renderSectionControlBar(
                    `Section 2 · ${settingsDraft.lyricsHeading}`,
                    settingsDraft.showLyricsSection,
                    () =>
                      persistSettings(
                        { ...settingsDraft, showLyricsSection: !settingsDraft.showLyricsSection },
                        `${!settingsDraft.showLyricsSection ? 'เปิด' : 'ซ่อน'}หมวด Discography & Lyrics`
                      ),
                    'LYRICS',
                    'เพิ่มเพลง & คำแปลใหม่'
                  )}

                  <div className="flex items-center justify-between gap-4 mb-6">
                    {editingInlineField === 'lyricsHeading' ? (
                      <div className="flex items-center gap-2 flex-1 max-w-md">
                        <input
                          type="text"
                          value={settingsDraft.lyricsHeading}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, lyricsHeading: e.target.value })
                          }
                          className="flex-1 px-3 py-1.5 rounded-[10px] border border-[#7C3AED] text-lg font-bold"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await persistSettings(settingsDraft, 'แก้ไขหัวข้อหมวด Discography & Lyrics');
                            setEditingInlineField(null);
                          }}
                          className="px-3 py-1.5 rounded-[10px] bg-[#111111] text-white text-xs font-semibold cursor-pointer"
                        >
                          บันทึก
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingInlineField('lyricsHeading')}
                        className="group inline-flex items-center gap-2 text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111] hover:text-[#7C3AED] cursor-pointer text-left"
                      >
                        <span>{settingsDraft.lyricsHeading}</span>
                        <Pencil className="w-4 h-4 opacity-40 group-hover:opacity-100" />
                      </button>
                    )}
                  </div>

                  <div className="flex gap-4 lg:gap-5 overflow-x-auto no-scrollbar pb-2">
                    {liveSections.lyrics.map((track) => (
                      <article
                        key={track.id}
                        className="group relative w-[270px] sm:w-[310px] aspect-[3/4.15] shrink-0 rounded-[28px] overflow-hidden isolate bg-[#18181B]"
                      >
                        <EditorialArtwork
                          image={track.image}
                          alt={track.title}
                          darkSurface
                          className="transition-transform duration-[1800ms] ease-out group-hover:scale-[1.06]"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent"
                        />
                        <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(track)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[9px] bg-white/95 text-[#111111] hover:bg-[#7C3AED] hover:text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>แก้ไข</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(track)}
                          className="relative z-10 h-full w-full flex flex-col justify-end p-6 text-left space-y-2 cursor-pointer"
                        >
                          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/75">
                            {getCategoryDisplayLabel(track.category, effectiveCategories)}
                          </span>
                          <h3 className="text-lg font-bold text-white leading-[1.35]">
                            <SequentialUnderlineText text={track.title} />
                          </h3>
                          <div className="text-xs text-white/75 tabular-nums">{track.date}</div>
                        </button>
                      </article>
                    ))}
                  </div>
                </section>

                {/* SECTION 3: MARQUEE & THE STORY */}
                <div className="pt-8 border-t border-neutral-200/80">
                  <div className="px-3 sm:px-5 lg:px-6 xl:px-7">
                    {renderSectionControlBar(
                      'Section 3 · THE STORY & MARQUEE',
                      settingsDraft.showStorySection,
                      () =>
                        persistSettings(
                          { ...settingsDraft, showStorySection: !settingsDraft.showStorySection },
                          `${!settingsDraft.showStorySection ? 'เปิด' : 'ซ่อน'}หมวด THE STORY & Marquee`
                        ),
                      'THE STORY',
                      'เพิ่มเรื่องราว THE STORY'
                    )}
                  </div>

                  <ScrollStoryMarqueeSection
                    topText={settingsDraft.marqueeTopText}
                    bottomText="ALWAYS FOR DICE"
                    bottomRightPrefix={settingsDraft.marqueeBottomRightPrefix}
                  >
                    <div className="w-full px-3 sm:px-5 lg:px-6 xl:px-7">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
                        {liveSections.leadStory && (
                          <div className="lg:col-span-6 space-y-4">
                            <div className="group relative aspect-[4/4.3] rounded-[28px] overflow-hidden isolate bg-[#171226]">
                              <EditorialArtwork
                                image={liveSections.leadStory.image}
                                alt={liveSections.leadStory.title}
                                darkSurface
                              />
                              <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent"
                              />
                              <div className="absolute top-4 right-4 z-20">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditArticle(liveSections.leadStory)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-white text-[#111111] hover:bg-[#7C3AED] hover:text-white text-xs font-semibold cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>แก้ไข</span>
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenEditArticle(liveSections.leadStory)}
                                className="relative z-10 h-full w-full flex flex-col justify-end p-7 text-left space-y-2 cursor-pointer"
                              >
                                <h3 className="text-2xl font-bold text-white leading-[1.35]">
                                  <SequentialUnderlineText text={liveSections.leadStory.title} thickness="thick" />
                                </h3>
                                <div className="text-xs text-white/80">
                                  {liveSections.leadStory.author} · {liveSections.leadStory.date}
                                </div>
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="lg:col-span-6 lg:pt-12 divide-y divide-neutral-200 border-b border-neutral-200">
                          {liveSections.storyList.slice(0, 5).map((item) => (
                            <div
                              key={item.id}
                              className="py-5 flex items-center justify-between gap-4 group"
                            >
                              <button
                                type="button"
                                onClick={() => handleOpenEditArticle(item)}
                                className="flex-1 text-left space-y-1.5 cursor-pointer"
                              >
                                <h4 className="text-base sm:text-lg font-medium text-[#111111] group-hover:text-[#7C3AED] transition-colors">
                                  <SequentialUnderlineText text={item.title} />
                                </h4>
                                <div className="text-xs text-neutral-500">
                                  {item.author} · {item.date}
                                </div>
                              </button>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditArticle(item)}
                                  className="px-3 py-1.5 rounded-[9px] border border-black/[0.1] hover:border-[#7C3AED] text-xs font-medium hover:text-[#7C3AED] cursor-pointer"
                                >
                                  แก้ไข
                                </button>
                                <div className="w-24 aspect-[4/3] rounded-[14px] overflow-hidden bg-neutral-100">
                                  <EditorialArtwork image={item.image} alt={item.title} />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </ScrollStoryMarqueeSection>
                </div>

                {/* SECTION 4: THE CRITIC & INTERVIEW */}
                <section className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 pt-10 border-t border-neutral-200/80">
                  {renderSectionControlBar(
                    `Section 4 · ${settingsDraft.criticHeading}`,
                    settingsDraft.showCriticSection,
                    () =>
                      persistSettings(
                        { ...settingsDraft, showCriticSection: !settingsDraft.showCriticSection },
                        `${!settingsDraft.showCriticSection ? 'เปิด' : 'ซ่อน'}หมวด THE CRITIC & INTERVIEW`
                      ),
                    liveCriticTab,
                    `เพิ่มบทความใน ${liveCriticTab}`
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h2 className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111]">
                      {settingsDraft.criticHeading}
                    </h2>
                    <div className="flex items-center gap-2">
                      {(['THE CRITIC', 'THE INTERVIEW'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setLiveCriticTab(tab)}
                          className={`px-4 py-2 rounded-[10px] text-xs font-semibold uppercase cursor-pointer transition-colors ${
                            liveCriticTab === tab
                              ? 'bg-[#111111] text-white'
                              : 'bg-neutral-100 text-neutral-600 hover:text-[#111111]'
                          }`}
                        >
                          {getCategoryDisplayLabel(tab, effectiveCategories)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
                    {liveSections.criticTop3[0] && (
                      <article className="lg:col-span-3 group flex flex-col">
                        <div className="relative aspect-[4/3.8] rounded-[24px] overflow-hidden bg-neutral-100 mb-3">
                          <EditorialArtwork image={liveSections.criticTop3[0].image} alt={liveSections.criticTop3[0].title} />
                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(liveSections.criticTop3[0])}
                            className="absolute top-3 right-3 px-3 py-1.5 rounded-[9px] bg-white/95 text-[#111111] hover:bg-[#7C3AED] hover:text-white text-[11px] font-semibold cursor-pointer"
                          >
                            แก้ไข
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(liveSections.criticTop3[0])}
                          className="text-left cursor-pointer"
                        >
                          <h3 className="text-lg font-semibold text-[#111111] group-hover:text-[#7C3AED]">
                            <SequentialUnderlineText text={liveSections.criticTop3[0].title} />
                          </h3>
                        </button>
                      </article>
                    )}

                    {liveSections.criticTop3[1] && (
                      <article className="lg:col-span-6 group relative min-h-[400px] rounded-[28px] overflow-hidden isolate bg-[#171226]">
                        <EditorialArtwork
                          image={liveSections.criticTop3[1].image}
                          alt={liveSections.criticTop3[1].title}
                          darkSurface
                        />
                        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />
                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(liveSections.criticTop3[1])}
                          className="absolute top-4 right-4 z-20 inline-flex items-center gap-1 px-3.5 py-2 rounded-[10px] bg-white text-[#111111] hover:bg-[#7C3AED] hover:text-white text-xs font-semibold cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>แก้ไขบทความ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(liveSections.criticTop3[1])}
                          className="relative z-10 h-full w-full flex flex-col justify-end p-8 text-left space-y-2 cursor-pointer"
                        >
                          <span className="text-[11px] uppercase tracking-[0.14em] text-white/75">
                            {getCategoryDisplayLabel(liveSections.criticTop3[1].category, effectiveCategories)}
                          </span>
                          <h3 className="text-2xl font-bold text-white leading-[1.35]">
                            <SequentialUnderlineText text={liveSections.criticTop3[1].title} thickness="thick" />
                          </h3>
                        </button>
                      </article>
                    )}

                    {liveSections.criticTop3[2] && (
                      <article className="lg:col-span-3 group flex flex-col">
                        <div className="relative aspect-[4/3.8] rounded-[24px] overflow-hidden bg-neutral-100 mb-3">
                          <EditorialArtwork image={liveSections.criticTop3[2].image} alt={liveSections.criticTop3[2].title} />
                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(liveSections.criticTop3[2])}
                            className="absolute top-3 right-3 px-3 py-1.5 rounded-[9px] bg-white/95 text-[#111111] hover:bg-[#7C3AED] hover:text-white text-[11px] font-semibold cursor-pointer"
                          >
                            แก้ไข
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(liveSections.criticTop3[2])}
                          className="text-left cursor-pointer"
                        >
                          <h3 className="text-lg font-semibold text-[#111111] group-hover:text-[#7C3AED]">
                            <SequentialUnderlineText text={liveSections.criticTop3[2].title} />
                          </h3>
                        </button>
                      </article>
                    )}
                  </div>
                </section>

                {/* SECTION 5: ALL THINGS DICE (Dynamic Category Tabs!) */}
                <section className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 pt-10 border-t border-neutral-200/80">
                  {renderSectionControlBar(
                    `Section 5 · ${settingsDraft.allThingsHeading}`,
                    settingsDraft.showAllThingsSection,
                    () =>
                      persistSettings(
                        { ...settingsDraft, showAllThingsSection: !settingsDraft.showAllThingsSection },
                        `${!settingsDraft.showAllThingsSection ? 'เปิด' : 'ซ่อน'}หมวด ALL THINGS DICE`
                      ),
                    liveAllThingsTab,
                    `เพิ่มบทความใน ${getCategoryDisplayLabel(liveAllThingsTab, effectiveCategories)}`
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h2 className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111]">
                      {settingsDraft.allThingsHeading}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('categories')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-black/[0.1] hover:border-[#7C3AED] text-xs font-medium hover:text-[#7C3AED] cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>เพิ่ม/เปลี่ยนชื่อ/ลบหมวดหมู่</span>
                    </button>
                  </div>

                  {/* Interactive Category Tabs */}
                  <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
                    {allThingsCategoryItems.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setLiveAllThingsTab(cat.id)}
                        className={`px-4 py-2 rounded-[10px] text-xs uppercase font-semibold transition-colors cursor-pointer ${
                          liveAllThingsTab === cat.id
                            ? 'bg-[#111111] text-white'
                            : 'bg-neutral-100 text-neutral-600 hover:text-[#111111]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
                    {liveSections.allThingsTop3.map((item, idx) => (
                      <article
                        key={item.id}
                        className={`${
                          idx === 1
                            ? 'lg:col-span-6 relative min-h-[380px] rounded-[28px] overflow-hidden isolate bg-[#171226]'
                            : 'lg:col-span-3 flex flex-col'
                        } group`}
                      >
                        {idx === 1 ? (
                          <>
                            <EditorialArtwork image={item.image} alt={item.title} darkSurface />
                            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />
                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(item)}
                              className="absolute top-4 right-4 z-20 inline-flex items-center gap-1 px-3.5 py-2 rounded-[10px] bg-white text-[#111111] hover:bg-[#7C3AED] hover:text-white text-xs font-semibold cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>แก้ไข</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(item)}
                              className="relative z-10 h-full w-full flex flex-col justify-end p-8 text-left space-y-2 cursor-pointer"
                            >
                              <span className="text-[11px] uppercase tracking-[0.14em] text-white/75">
                                {getCategoryDisplayLabel(item.category, effectiveCategories)}
                              </span>
                              <h3 className="text-2xl font-bold text-white leading-[1.35]">
                                <SequentialUnderlineText text={item.title} thickness="thick" />
                              </h3>
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="relative aspect-[4/3.8] rounded-[24px] overflow-hidden bg-neutral-100 mb-3">
                              <EditorialArtwork image={item.image} alt={item.title} />
                              <button
                                type="button"
                                onClick={() => handleOpenEditArticle(item)}
                                className="absolute top-3 right-3 px-3 py-1.5 rounded-[9px] bg-white/95 text-[#111111] hover:bg-[#7C3AED] hover:text-white text-[11px] font-semibold cursor-pointer"
                              >
                                แก้ไข
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(item)}
                              className="text-left cursor-pointer"
                            >
                              <h3 className="text-lg font-semibold text-[#111111] group-hover:text-[#7C3AED]">
                                <SequentialUnderlineText text={item.title} />
                              </h3>
                            </button>
                          </>
                        )}
                      </article>
                    ))}
                  </div>
                </section>

                {/* SECTION 6 & 7: QUOTE + EXPANDING BOTTOM BANNER */}
                <section className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 pt-10 border-t border-neutral-200/80 space-y-8">
                  <div className="max-w-4xl mx-auto p-6 sm:p-10 rounded-[28px] bg-[#FAFAFA] border border-black/[0.07] text-center space-y-5">
                    <div className="w-px h-10 bg-neutral-300 mx-auto" aria-hidden="true" />
                    <p className="text-xl sm:text-2xl font-bold text-[#111111] whitespace-pre-line">
                      {settingsDraft.manifestoQuote}
                    </p>
                    <div className="pt-2 space-y-1">
                      <div className="text-[11px] font-semibold tracking-widest text-neutral-500">
                        — {settingsDraft.bannerKicker} —
                      </div>
                      <div className="text-2xl sm:text-4xl font-black text-[#111111]">
                        {settingsDraft.bannerLineOne}
                      </div>
                      <div className="text-xl sm:text-3xl font-extrabold text-[#111111]">
                        {settingsDraft.bannerLineTwoPrefix}{' '}
                        <span className="text-[#7C3AED]">{settingsDraft.bannerLineTwoAccent}</span>
                      </div>
                    </div>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>แก้ไขข้อความโควต &amp; แบนเนอร์</span>
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ====================================================================
                TAB 2: ALL ARTICLES EDITORIAL GALLERY
               ==================================================================== */}
            {activeTab === 'articles' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                      PRIZE FOR DICE · ARCHIVE
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                      คลังบทความทั้งหมด
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500">
                      ทั้งหมด <span className="font-semibold text-[#111111] tabular-nums">{counts.total}</span> บทความ
                      <span className="mx-2 text-neutral-300" aria-hidden="true">·</span>
                      เผยแพร่แล้ว <span className="font-semibold text-[#7C3AED] tabular-nums">{counts.published}</span>
                      <span className="mx-2 text-neutral-300" aria-hidden="true">·</span>
                      ฉบับร่าง <span className="font-semibold text-neutral-700 tabular-nums">{counts.draft}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleSeedDefaults}
                      disabled={seeding}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-black/[0.1] bg-white hover:border-[#7C3AED] text-xs font-medium text-[#111111] hover:text-[#7C3AED] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>{seeding ? 'กำลังนำเข้า...' : 'นำเข้าบทความตั้งต้น'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ค้นหาชื่อบทความ, ผู้เขียน, หรือหมวดหมู่..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm text-[#111111] focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {(['ALL', 'published', 'draft'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`px-3.5 py-2 rounded-[10px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            statusFilter === status
                              ? 'bg-[#111111] text-white'
                              : 'bg-[#FAFAFA] text-neutral-600 hover:text-[#111111] border border-black/[0.06]'
                          }`}
                        >
                          {status === 'ALL' ? 'ทุกสถานะ' : status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dynamic Category Underline Filter */}
                  <div className="flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-neutral-200/80 pb-0.5">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('ALL')}
                      className={`pb-2.5 text-xs uppercase tracking-[0.06em] whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                        categoryFilter === 'ALL'
                          ? 'border-[#111111] text-[#111111] font-semibold'
                          : 'border-transparent text-neutral-500 hover:text-[#7C3AED] font-medium'
                      }`}
                    >
                      ทั้งหมด
                    </button>
                    {effectiveCategories.map((cat) => {
                      const active = categoryFilter === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategoryFilter(cat.id)}
                          className={`pb-2.5 text-xs uppercase tracking-[0.06em] whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#111111] text-[#111111] font-semibold'
                              : 'border-transparent text-neutral-500 hover:text-[#7C3AED] font-medium'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {loadingArticles ? (
                  <div className="py-16 text-center text-sm text-neutral-500">
                    กำลังโหลดคลังบทความ...
                  </div>
                ) : filteredArticles.length === 0 ? (
                  <div className="py-16 text-center space-y-4 border border-dashed border-neutral-200 rounded-[24px]">
                    <p className="text-sm text-neutral-600">ไม่พบบทความที่ตรงกับเงื่อนไขการค้นหา</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCategoryFilter('ALL');
                        setStatusFilter('ALL');
                      }}
                      className="px-4 py-2 rounded-[10px] border border-black/[0.1] text-xs font-medium text-[#111111] hover:border-[#7C3AED] cursor-pointer"
                    >
                      ล้างตัวกรองทั้งหมด
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
                    {filteredArticles.map((item) => (
                      <article key={item.id} className="group flex flex-col justify-between">
                        <div>
                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(item)}
                            className="relative block w-full aspect-[4/3.1] rounded-[24px] overflow-hidden isolate bg-neutral-100 text-left cursor-pointer"
                          >
                            <EditorialArtwork
                              image={item.image}
                              alt={item.title}
                              className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                            />
                            {item.status === 'draft' && (
                              <div aria-hidden="true" className="absolute inset-0 bg-black/35" />
                            )}
                          </button>

                          <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                            <span className="font-semibold text-[#111111] uppercase tracking-[0.04em]">
                              {getCategoryDisplayLabel(item.category, effectiveCategories)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.date}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                item.status === 'published'
                                  ? 'text-[#7C3AED] font-medium'
                                  : 'text-amber-700 font-medium'
                              }
                            >
                              {item.status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(item)}
                            className="mt-2 block text-left w-full cursor-pointer"
                          >
                            <h2 className="text-[17px] font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors leading-[1.42] line-clamp-2">
                              <SequentialUnderlineText text={item.title} />
                            </h2>
                          </button>
                        </div>

                        <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(item)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>แก้ไข + พรีวิว</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleStatus(item)}
                              className="px-2.5 py-1.5 rounded-[10px] border border-black/[0.08] hover:border-[#111111] text-[11px] font-medium text-neutral-700 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {item.status === 'published' ? 'เก็บเป็นร่าง' : 'เผยแพร่'}
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopyArticleLink(item.id)}
                              aria-label="คัดลอกลิงก์แชร์"
                              title={getArticleShareUrl(item.id)}
                              className="w-8 h-8 rounded-[10px] border border-black/[0.08] hover:border-[#7C3AED] text-neutral-600 hover:text-[#7C3AED] inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              {copiedId === item.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => onPreviewArticle(item)}
                              aria-label="ดูหน้าอ่านจริง"
                              title="เปิดหน้าอ่านบทความจริง"
                              className="w-8 h-8 rounded-[10px] border border-black/[0.08] hover:border-[#7C3AED] text-neutral-600 hover:text-[#7C3AED] inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {item.isFromFirestore && (
                              <button
                                type="button"
                                onClick={() => handleDeleteArticle(item)}
                                aria-label="ลบบทความ"
                                title="ลบบทความ"
                                className="w-8 h-8 rounded-[10px] border border-black/[0.08] hover:border-red-300 text-neutral-500 hover:text-red-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ====================================================================
                TAB 3: CATEGORY MANAGEMENT (Rename, Add, Delete Categories)
               ==================================================================== */}
            {activeTab === 'categories' && (
              <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-8">
                <div className="space-y-1.5 border-b border-neutral-200 pb-6">
                  <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                    CATEGORIES STUDIO
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                    จัดการหมวดหมู่บทความ
                  </h1>
                  <p className="text-xs sm:text-sm text-neutral-500">
                    เปลี่ยนชื่อหมวดหมู่ เพิ่มหมวดหมู่ใหม่ หรือลบหมวดหมู่ได้ทันที — อัปเดตทั้งหน้าแรก ตัวกรอง และห้องเขียนบทความอัตโนมัติ
                  </p>
                </div>

                {/* Add New Category Card */}
                <form
                  onSubmit={handleAddCategory}
                  className="bg-white border border-black/[0.08] rounded-[24px] p-6 space-y-4"
                >
                  <h2 className="text-sm font-bold text-[#111111]">เพิ่มหมวดหมู่ใหม่</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        maxLength={80}
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="ชื่อหมวดหมู่ใหม่ (เช่น DICE CONCERT, BEHIND THE SCENE)"
                        className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <select
                        value={newCategoryPlacement}
                        onChange={(e) =>
                          setNewCategoryPlacement(e.target.value as CategoryPlacement)
                        }
                        aria-label="ตำแหน่งที่แสดงบนหน้าเว็บ"
                        className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm focus:outline-none focus:border-[#7C3AED]"
                      >
                        {PLACEMENT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={savingCategories}
                        className="w-full h-full py-2.5 px-4 rounded-[12px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>เพิ่มหมวดหมู่</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Existing Categories List (Inline Rename + Placement + Delete) */}
                <div className="bg-white border border-black/[0.08] rounded-[24px] divide-y divide-neutral-100 overflow-hidden">
                  {effectiveCategories.map((cat) => (
                    <CategoryRowEditor
                      key={cat.id}
                      category={cat}
                      saving={savingCategories}
                      canDelete={effectiveCategories.length > 1}
                      onSave={(patch) => handleUpdateCategoryItem(cat.id, patch)}
                      onDelete={() => handleDeleteCategory(cat)}
                      onAddArticleHere={() => handleOpenNewArticle(cat.id)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* ====================================================================
                TAB 4: AUDIT LOG & EDIT HISTORY + ONE-CLICK RESTORE
               ==================================================================== */}
            {activeTab === 'logs' && (
              <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                      AUDIT LOG &amp; TIME MACHINE
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                      ประวัติการแก้ไข (LOG) &amp; กู้คืนข้อมูล
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500">
                      บันทึกทุกการเพิ่ม แก้ไข ลบ และเปลี่ยนหมวดหมู่ — สามารถกดกู้คืนกลับไปยังสภาพก่อนหน้าได้ทันที
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={refreshLogs}
                    disabled={loadingLogs}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-black/[0.1] bg-white hover:border-[#7C3AED] text-xs font-medium text-[#111111] hover:text-[#7C3AED] cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                    <span>รีเฟรชประวัติ</span>
                  </button>
                </div>

                {/* Action Filters */}
                <div className="flex flex-wrap items-center gap-2">
                  {(['ALL', 'create', 'update', 'delete', 'restore'] as const).map((act) => (
                    <button
                      key={act}
                      type="button"
                      onClick={() => setLogActionFilter(act)}
                      className={`px-3.5 py-2 rounded-[10px] text-xs font-medium transition-colors cursor-pointer ${
                        logActionFilter === act
                          ? 'bg-[#111111] text-white'
                          : 'bg-[#FAFAFA] text-neutral-600 hover:text-[#111111] border border-black/[0.06]'
                      }`}
                    >
                      {act === 'ALL' ? 'ทั้งหมด' : ACTION_LABEL[act]}
                    </button>
                  ))}
                </div>

                <div className="bg-white border border-black/[0.08] rounded-[24px] divide-y divide-neutral-100 overflow-hidden">
                  {loadingLogs ? (
                    <div className="p-10 text-center text-xs text-neutral-500">
                      กำลังโหลดประวัติการแก้ไข...
                    </div>
                  ) : filteredLogs.length === 0 ? (
                    <div className="p-12 text-center space-y-2">
                      <History className="w-7 h-7 text-neutral-300 mx-auto" />
                      <p className="text-sm font-medium text-neutral-700">
                        ยังไม่มีประวัติการแก้ไขในหมวดนี้
                      </p>
                      <p className="text-xs text-neutral-500">
                        เมื่อมีการเพิ่ม แก้ไข ลบ หรือจัดการหมวดหมู่ ระบบจะบันทึกสแนปช็อตไว้ที่นี่เพื่อให้กู้คืนได้ทุกเมื่อ
                      </p>
                    </div>
                  ) : (
                    filteredLogs.map((log) => {
                      const canRestore = Boolean(
                        log.beforeSnapshot ||
                          (log.action === 'create' && log.targetType === 'article') ||
                          log.afterSnapshot
                      );
                      return (
                        <div
                          key={log.id}
                          className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFAFA]/70 transition-colors"
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span
                                className={`font-bold uppercase tracking-wider ${
                                  log.action === 'delete'
                                    ? 'text-red-600'
                                    : log.action === 'restore'
                                      ? 'text-emerald-700'
                                      : log.action === 'create'
                                        ? 'text-[#7C3AED]'
                                        : 'text-[#111111]'
                                }`}
                              >
                                [{ACTION_LABEL[log.action]}]
                              </span>
                              <span className="text-neutral-500">
                                {formatThaiDateTime(log.createdAtMs)}
                              </span>
                              <span aria-hidden="true" className="text-neutral-300">·</span>
                              <span className="text-neutral-600 truncate">
                                โดย {log.actorName || log.actorEmail}
                              </span>
                            </div>

                            <div className="text-sm font-semibold text-[#111111]">
                              {log.summary}
                            </div>
                            <div className="text-[11px] text-neutral-500 font-mono truncate">
                              ID: {log.targetId}
                            </div>
                          </div>

                          {canRestore && (
                            <button
                              type="button"
                              disabled={restoringLogId === log.id}
                              onClick={() => handleRestoreLog(log)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-black/[0.12] bg-white hover:bg-[#111111] hover:text-white hover:border-[#111111] text-xs font-semibold text-[#111111] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>
                                {restoringLogId === log.id
                                  ? 'กำลังกู้คืน...'
                                  : log.action === 'delete'
                                    ? 'กู้คืนที่ลบไป'
                                    : log.action === 'create'
                                      ? 'ย้อนกลับการเพิ่ม'
                                      : 'กู้คืนเวอร์ชันก่อนหน้า'}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ====================================================================
                TAB 5: SITE BRANDING, BANNER, QUOTE & TEAM ROLES
               ==================================================================== */}
            {activeTab === 'settings' && (
              <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-10">
                <form
                  onSubmit={handleSaveSettingsForm}
                  className="bg-white border border-black/[0.08] rounded-[24px] p-6 sm:p-8 space-y-6"
                >
                  <div className="space-y-1 pb-4 border-b border-neutral-100">
                    <h1 className="text-xl font-bold text-[#111111]">
                      ตั้งค่าหน้าเว็บไซต์ แบรนด์ โควต และแบนเนอร์ท้ายเว็บ
                    </h1>
                    <p className="text-xs text-neutral-500">
                      ทุกการบันทึกจะเก็บประวัติลง LOG อัตโนมัติ สามารถย้อนกลับได้เสมอ
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">ชื่อเมนูหน้าแรก</label>
                      <input
                        type="text"
                        maxLength={40}
                        value={settingsDraft.navStoryLabel}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, navStoryLabel: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">ข้อความแถวบน Marquee</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={settingsDraft.marqueeTopText}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, marqueeTopText: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">ลิงก์ X (Twitter)</label>
                      <input
                        type="url"
                        maxLength={300}
                        value={settingsDraft.socialXUrl}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, socialXUrl: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">ลิงก์ Instagram</label>
                      <input
                        type="url"
                        maxLength={300}
                        value={settingsDraft.socialInstagramUrl}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            socialInstagramUrl: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-neutral-100">
                    <label className="block text-xs font-semibold">โควตคำคม (Manifesto Quote)</label>
                    <textarea
                      rows={2}
                      maxLength={240}
                      value={settingsDraft.manifestoQuote}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, manifestoQuote: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] border border-black/[0.08] text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-neutral-100">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">แบนเนอร์ — เว็บไซต์ (Kicker)</label>
                      <input
                        type="text"
                        maxLength={80}
                        value={settingsDraft.bannerKicker}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, bannerKicker: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">แบนเนอร์ — บรรทัดที่ 1</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={settingsDraft.bannerLineOne}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, bannerLineOne: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] border border-black/[0.08] text-xs font-bold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">แบนเนอร์ — บรรทัดที่ 2</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={settingsDraft.bannerLineTwoPrefix}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            bannerLineTwoPrefix: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] border border-black/[0.08] text-xs font-bold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">แบนเนอร์ — คำเน้นสีม่วง</label>
                      <input
                        type="text"
                        maxLength={30}
                        value={settingsDraft.bannerLineTwoAccent}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            bannerLineTwoAccent: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] border border-black/[0.08] text-xs font-bold text-[#7C3AED]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">เครดิตรูปภาพเริ่มต้น</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={settingsDraft.defaultPhotoCredit}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            defaultPhotoCredit: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium">ลิขสิทธิ์ท้ายเว็บ (Footer)</label>
                      <input
                        type="text"
                        maxLength={140}
                        value={settingsDraft.footerCopyright}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            footerCopyright: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSettingsDraft(DEFAULT_SITE_SETTINGS)}
                      className="px-4 py-2 rounded-[10px] border border-black/[0.1] text-xs font-medium cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>คืนค่าเริ่มต้น</span>
                    </button>
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="px-6 py-2.5 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingSettings ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
                    </button>
                  </div>
                </form>

                {/* Team Admin Roles */}
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-[#111111]">จัดการทีมงานและยศแอดมิน</h2>
                    <p className="text-xs text-neutral-500">
                      บัญชีของคุณ: {user.email} (UID: {user.uid})
                    </p>
                  </div>

                  <form
                    onSubmit={handleGrantAdminRole}
                    className="bg-white border border-black/[0.08] rounded-[24px] p-6 space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={newAdminUid}
                        onChange={(e) => setNewAdminUid(e.target.value)}
                        placeholder="Firebase UID"
                        className="px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                      <input
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="อีเมล Google"
                        className="px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                      <input
                        type="text"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="ชื่อเรียก"
                        className="px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] border border-black/[0.08] text-xs"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingAdminRole}
                        className="px-5 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{savingAdminRole ? 'กำลังบันทึก...' : 'มอบยศแอดมิน'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="bg-white border border-black/[0.08] rounded-[24px] divide-y divide-neutral-100 overflow-hidden">
                    {loadingAdmins ? (
                      <div className="p-6 text-xs text-neutral-500 text-center">กำลังโหลด...</div>
                    ) : (
                      adminProfiles.map((profile) => {
                        const isPrimary =
                          profile.email === ADMIN_BOOTSTRAP_EMAIL || profile.uid === user.uid;
                        return (
                          <div
                            key={profile.uid}
                            className="px-5 py-4 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#111111]">
                                {profile.displayName || profile.email}
                              </div>
                              <div className="text-[11px] text-neutral-500">
                                {profile.email} · <span className="font-mono">{profile.uid}</span>
                              </div>
                            </div>
                            {isPrimary ? (
                              <span className="text-xs font-medium text-[#7C3AED]">แอดมินหลัก</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleRevokeAdminRole(profile.uid)}
                                className="px-3 py-1.5 rounded-[10px] border border-red-200 hover:bg-red-50 text-xs font-medium text-red-600 cursor-pointer"
                              >
                                ถอดสิทธิ์
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

/* =========================================================================
 * Subcomponent: Inline Category Row Editor (Rename / Placement / Delete)
 * ========================================================================= */
const CategoryRowEditor: React.FC<{
  category: SiteCategoryItem;
  saving: boolean;
  canDelete: boolean;
  onSave: (patch: Partial<SiteCategoryItem>) => Promise<void>;
  onDelete: () => Promise<void>;
  onAddArticleHere: () => void;
}> = ({ category, saving, canDelete, onSave, onDelete, onAddArticleHere }) => {
  const [labelInput, setLabelInput] = useState(category.label);
  const [placementInput, setPlacementInput] = useState<CategoryPlacement>(category.placement);

  useEffect(() => {
    setLabelInput(category.label);
    setPlacementInput(category.placement);
  }, [category]);

  const dirty =
    labelInput.trim() !== category.label || placementInput !== category.placement;

  return (
    <div className="p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
        <div className="sm:col-span-5">
          <input
            type="text"
            maxLength={80}
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            aria-label={`เปลี่ยนชื่อหมวดหมู่ ${category.label}`}
            className="w-full px-3 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm font-semibold text-[#111111] focus:outline-none focus:border-[#7C3AED]"
          />
        </div>
        <div className="sm:col-span-5">
          <select
            value={placementInput}
            onChange={(e) => setPlacementInput(e.target.value as CategoryPlacement)}
            aria-label={`ตำแหน่งแสดงของ ${category.label}`}
            className="w-full px-3 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs text-neutral-700 focus:outline-none focus:border-[#7C3AED]"
          >
            {PLACEMENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 text-[11px] font-mono text-neutral-400 truncate">
          {category.id}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {dirty && (
          <button
            type="button"
            disabled={saving || !labelInput.trim()}
            onClick={() =>
              onSave({
                label: labelInput.trim(),
                placement: placementInput,
              })
            }
            className="px-3.5 py-2 rounded-[10px] bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>บันทึกชื่อ</span>
          </button>
        )}

        <button
          type="button"
          onClick={onAddArticleHere}
          className="px-3 py-2 rounded-[10px] border border-black/[0.08] hover:border-[#111111] text-xs font-medium text-[#111111] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>เขียนในหมวดนี้</span>
        </button>

        {canDelete && (
          <button
            type="button"
            disabled={saving}
            onClick={onDelete}
            aria-label={`ลบหมวดหมู่ ${category.label}`}
            className="w-9 h-9 rounded-[10px] border border-black/[0.08] hover:border-red-300 text-neutral-500 hover:text-red-600 inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
