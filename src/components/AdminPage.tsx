import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Database,
  Eye,
  FileText,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { EditorialEntry } from '../data/candycloverData';
import { signInAdminWithGoogle, signOutAdmin } from '../firebase';
import {
  deleteArticleFromFirestore,
  ensureAdminProfileDoc,
  fetchAllArticlesForAdmin,
  saveArticleToFirestore,
  saveSiteSettings,
  seedDefaultArticlesToFirestore,
} from '../services/cmsService';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  CmsArticle,
  CURATED_EDITORIAL_IMAGES,
  DEFAULT_SITE_SETTINGS,
  EDITORIAL_CATEGORIES,
  SiteSettings,
} from '../types/cms';
import { ClassicArticleEditor } from './ClassicArticleEditor';

type AdminTab = 'articles' | 'homepage' | 'banner';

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

function createBlankArticle(defaultCredit: string): CmsArticle {
  return {
    id: `post-${Date.now()}`,
    title: '',
    category: 'THE LATEST',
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
  const [activeTab, setActiveTab] = useState<AdminTab>('articles');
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

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  useEffect(() => {
    let active = true;
    async function verifyAndLoad() {
      if (!authReady) return;
      if (!user) {
        setIsAdmin(false);
        setFirestoreArticles([]);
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
          const loaded = await fetchAllArticlesForAdmin();
          if (!active) return;
          setFirestoreArticles(loaded);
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
        }
      }
    }
    verifyAndLoad();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Combine Firestore articles + bundled defaults (Firestore entries override defaults by id)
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

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedAdminArticles.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [mergedAdminArticles, searchQuery, categoryFilter, statusFilter]);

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

  const handleSaveArticle = async (updatedArticle: CmsArticle) => {
    if (!user) return;
    if (!updatedArticle.title.trim()) {
      showToast('กรุณากรอกชื่อเรื่องบทความ');
      return;
    }

    setSavingArticle(true);
    try {
      const saved = await saveArticleToFirestore(updatedArticle, user.uid);
      setFirestoreArticles((prev) => {
        const filtered = prev.filter((item) => item.id !== saved.id);
        return [saved, ...filtered];
      });
      await onArticlesUpdated();
      setEditingArticle(null);
      setIsNewArticle(false);
      showToast('บันทึกบทความลงฐานข้อมูลเรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'บันทึกบทความไม่สำเร็จ');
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
        user.uid
      );
      setFirestoreArticles((prev) => {
        const filtered = prev.filter((a) => a.id !== saved.id);
        return [saved, ...filtered];
      });
      await onArticlesUpdated();
      showToast(
        nextStatus === 'published'
          ? 'เผยแพร่บทความแล้ว'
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
    try {
      await deleteArticleFromFirestore(item.id);
      setFirestoreArticles((prev) => prev.filter((a) => a.id !== item.id));
      await onArticlesUpdated();
      showToast('ลบบทความออกจากฐานข้อมูลแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ลบบทความไม่สำเร็จ');
    }
  };

  const handleSeedDefaults = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const added = await seedDefaultArticlesToFirestore(defaultEntries, user.uid);
      const refreshed = await fetchAllArticlesForAdmin();
      setFirestoreArticles(refreshed);
      await onArticlesUpdated();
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

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingSettings(true);
    try {
      const saved = await saveSiteSettings(settingsDraft, user.uid);
      setSettingsDraft(saved);
      onSiteSettingsSaved(saved);
      showToast('บันทึกการตั้งค่าเว็บไซต์เรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'บันทึกการตั้งค่าไม่สำเร็จ');
    } finally {
      setSavingSettings(false);
    }
  };

  // Auth loading state
  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#111111] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-neutral-600">กำลังตรวจสอบสิทธิ์แอดมิน...</p>
        </div>
      </div>
    );
  }

  // Login Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#111111] flex items-center justify-center p-5">
        <div className="max-w-md w-full bg-white border border-neutral-200 rounded-[28px] shadow-2xl overflow-hidden">
          <div className="bg-white border-b border-neutral-200 px-6 py-4.5 flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-medium text-neutral-500">
                พื้นที่จัดการเนื้อหา
              </div>
              <h1 className="text-lg font-bold text-[#111111] tracking-tight">
                เข้าสู่ระบบจัดการหลังบ้าน
              </h1>
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              aria-label="กลับหน้าเว็บไซต์"
              className="w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-300 hover:bg-neutral-50 inline-flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <p className="text-sm text-neutral-600 leading-relaxed">
              จัดการบทความ คำแปลเนื้อเพลง ข้อความโควต และแบนเนอร์ทุกส่วนของเว็บไซต์
            </p>

            {authError && (
              <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
                {authError}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleLogin}
                className="w-full py-2.5 px-5 rounded-full bg-[#111111] hover:bg-[#7C3AED] text-white text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer"
              >
                เข้าสู่ระบบด้วย Google
              </button>
              <button
                type="button"
                onClick={onBackToSite}
                className="w-full py-2.5 px-5 rounded-full border border-neutral-200 hover:border-[#7C3AED]/60 text-neutral-700 hover:text-[#7C3AED] text-xs font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>กลับหน้าเว็บไซต์</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Signed in with non-admin email
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#111111] flex items-center justify-center p-5">
        <div className="max-w-md w-full bg-white border border-neutral-200 rounded-[28px] shadow-2xl overflow-hidden">
          <div className="bg-white border-b border-neutral-200 px-6 py-4.5 flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-medium text-amber-700">
                สิทธิ์การเข้าถึง
              </div>
              <h1 className="text-lg font-bold text-[#111111]">
                บัญชีนี้ยังไม่ได้รับสิทธิ์แอดมิน
              </h1>
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              aria-label="กลับหน้าเว็บไซต์"
              className="w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-300 hover:bg-neutral-50 inline-flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <p className="text-sm text-neutral-600 leading-relaxed">
              คุณเข้าสู่ระบบด้วย <span className="font-medium text-[#111111]">{user.email}</span>{' '}
              กรุณาใช้บัญชีแอดมินที่ได้รับอนุญาต ({ADMIN_BOOTSTRAP_EMAIL}) หรือให้แอดมินหลักเพิ่มรหัส UID ด้านล่างเพื่อมอบยศแอดมินให้คุณ
            </p>
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 text-[11px] font-mono text-neutral-700 break-all">
              UID: {user.uid}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  await signOutAdmin();
                  await handleLogin();
                }}
                className="flex-1 py-2.5 px-5 rounded-full bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold active:scale-[0.98] transition-all cursor-pointer"
              >
                เปลี่ยนบัญชี Google
              </button>
              <button
                type="button"
                onClick={onBackToSite}
                className="flex-1 py-2.5 px-5 rounded-full border border-neutral-200 hover:border-[#7C3AED]/60 text-neutral-700 hover:text-[#7C3AED] text-xs font-semibold active:scale-[0.98] transition-all cursor-pointer"
              >
                กลับหน้าเว็บไซต์
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111] flex flex-col lg:flex-row">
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
            className="fixed bottom-5 right-5 z-50 bg-[#111111] text-white px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#A78BFA] shrink-0" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Left Sidebar Navigation */}
      <aside className="lg:w-[260px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-neutral-200 flex flex-col justify-between">
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between lg:block space-y-1">
            <div className="text-sm font-bold tracking-tight text-[#111111]">
              PRIZE FOR DICE
            </div>
            <div className="text-xs text-neutral-500">Admin Content Studio</div>
          </div>

          <nav aria-label="Admin Sections" className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setActiveTab('articles');
                setEditingArticle(null);
              }}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'articles'
                  ? 'bg-[#F5F2FA] text-[#7C3AED] font-semibold'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>บทความทั้งหมด</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('homepage');
                setEditingArticle(null);
              }}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'homepage'
                  ? 'bg-[#F5F2FA] text-[#7C3AED] font-semibold'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>หน้าแรก &amp; เมนู</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('banner');
                setEditingArticle(null);
              }}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'banner'
                  ? 'bg-[#F5F2FA] text-[#7C3AED] font-semibold'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>โควต &amp; แบนเนอร์ท้ายเว็บ</span>
            </button>
          </nav>
        </div>

        <div className="p-4 border-t border-neutral-200 space-y-2.5 bg-white">
          <div className="text-[11px] text-neutral-500 truncate" title={user.email || ''}>
            {user.email}
          </div>
          {onEnterLiveEditor && (
            <button
              type="button"
              onClick={onEnterLiveEditor}
              className="w-full py-2 px-4 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>แก้ไขบนหน้าเว็บจริง</span>
            </button>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToSite}
              className="flex-1 py-2 px-3.5 rounded-full border border-neutral-200 hover:border-[#7C3AED] text-xs font-medium text-[#111111] hover:text-[#7C3AED] inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>หน้าเว็บไซต์</span>
            </button>
            <button
              type="button"
              onClick={() => signOutAdmin()}
              aria-label="ออกจากระบบ"
              className="w-9 h-9 rounded-full border border-neutral-200 hover:border-red-300 text-neutral-600 hover:text-red-600 inline-flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0">
        {/* Top Bar Contract */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-neutral-200 px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-neutral-500">
              หลังบ้าน PRIZE FOR DICE
            </div>
            <h1 className="text-base sm:text-lg font-bold text-[#111111] truncate">
              {activeTab === 'articles'
                ? editingArticle
                  ? isNewArticle
                    ? 'เขียนบทความใหม่'
                    : 'แก้ไขบทความ'
                  : 'จัดการบทความทั้งหมด'
                : activeTab === 'homepage'
                  ? 'ตั้งค่าหน้าแรก & แบรนด์'
                  : 'ตั้งค่าโควต & แบนเนอร์'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab === 'articles' && !editingArticle && (
              <>
                <button
                  type="button"
                  onClick={handleSeedDefaults}
                  disabled={seeding}
                  className="px-4 py-2 rounded-full border border-neutral-200 hover:border-[#7C3AED] text-xs font-medium text-neutral-700 hover:text-[#7C3AED] inline-flex items-center gap-1.5 active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>{seeding ? 'กำลังนำเข้า...' : 'นำเข้าบทความตั้งต้น'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingArticle(createBlankArticle(settingsDraft.defaultPhotoCredit));
                    setIsNewArticle(true);
                  }}
                  className="px-4 py-2 rounded-full bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-medium inline-flex items-center gap-1.5 active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เขียนบทความใหม่</span>
                </button>
              </>
            )}
          </div>
        </header>

        <div className="p-5 sm:p-8 max-w-[1160px] mx-auto space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${editingArticle ? editingArticle.id : 'list'}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
          {/* TAB 1: ARTICLES LIST OR EDITOR */}
          {activeTab === 'articles' && !editingArticle && (
            <>
              {/* Metrics Row */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-1">
                  <div className="text-xs text-neutral-500">บทความทั้งหมด</div>
                  <div className="text-2xl font-bold tabular-nums text-[#111111]">
                    {counts.total}
                  </div>
                </div>
                <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-1">
                  <div className="text-xs text-neutral-500">เผยแพร่แล้ว</div>
                  <div className="text-2xl font-bold tabular-nums text-emerald-700">
                    {counts.published}
                  </div>
                </div>
                <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-1">
                  <div className="text-xs text-neutral-500">ฉบับร่าง</div>
                  <div className="text-2xl font-bold tabular-nums text-amber-700">
                    {counts.draft}
                  </div>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ค้นหาชื่อบทความ, ผู้เขียน, หรือรหัส ID..."
                    className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs text-[#111111] focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    aria-label="กรองตามหมวดหมู่"
                    className="px-3 py-2 rounded-lg border border-neutral-200 bg-[#FAF8FF]/70 focus:bg-white text-xs text-[#111111] focus:outline-none focus:border-[#7C3AED]"
                  >
                    <option value="ALL">ทุกหมวดหมู่</option>
                    {EDITORIAL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'ALL' | 'published' | 'draft')
                    }
                    aria-label="กรองตามสถานะ"
                    className="px-3 py-2 rounded-lg border border-neutral-200 bg-[#FAF8FF]/70 focus:bg-white text-xs text-[#111111] focus:outline-none focus:border-[#7C3AED]"
                  >
                    <option value="ALL">ทุกสถานะ</option>
                    <option value="published">เผยแพร่แล้ว</option>
                    <option value="draft">ฉบับร่าง</option>
                  </select>
                </div>
              </div>

              {/* Articles Table */}
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                {loadingArticles ? (
                  <div className="p-8 text-center text-xs text-neutral-500">
                    กำลังโหลดข้อมูลบทความ...
                  </div>
                ) : filteredArticles.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <p className="text-sm text-neutral-600">
                      ไม่พบบทความที่ตรงกับเงื่อนไขการค้นหา
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCategoryFilter('ALL');
                        setStatusFilter('ALL');
                      }}
                      className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-medium text-[#111111] hover:border-[#7C3AED] cursor-pointer"
                    >
                      ล้างตัวกรอง
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-200">
                    {filteredArticles.map((item) => (
                      <div
                        key={item.id}
                        className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-neutral-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <div className="w-20 aspect-[4/3] rounded-xl overflow-hidden bg-neutral-100 shrink-0">
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="text-sm font-medium text-[#111111] truncate">
                              {item.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500">
                              <span className="font-medium text-neutral-700">
                                {item.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{item.author}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{item.date}</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  item.isFromFirestore
                                    ? 'text-[#7C3AED] font-medium'
                                    : 'text-neutral-500'
                                }
                              >
                                {item.isFromFirestore ? 'ฐานข้อมูล' : 'ค่าเริ่มต้น'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            className={`px-3 py-1 rounded-full text-[11px] font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                              item.status === 'published'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                            }`}
                          >
                            {item.status === 'published' ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                          </button>

                          <button
                            type="button"
                            onClick={() => onPreviewArticle(item)}
                            aria-label="ดูหน้าบทความ"
                            className="w-8 h-8 rounded-full border border-neutral-200 hover:border-[#7C3AED] text-neutral-600 hover:text-[#7C3AED] inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingArticle({
                                ...item,
                                body: item.body?.length ? [...item.body] : [''],
                                callouts: item.callouts ? [...item.callouts] : [],
                                bulletHighlights: item.bulletHighlights
                                  ? [...item.bulletHighlights]
                                  : [],
                                originalLyrics: item.originalLyrics
                                  ? [...item.originalLyrics]
                                  : [],
                                thaiLyrics: item.thaiLyrics ? [...item.thaiLyrics] : [],
                                tags: item.tags ? [...item.tags] : [],
                              });
                              setIsNewArticle(false);
                            }}
                            aria-label="แก้ไขบทความ"
                            className="px-3.5 py-1.5 rounded-full border border-neutral-200 hover:border-[#7C3AED] text-xs font-medium text-[#111111] hover:text-[#7C3AED] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>แก้ไข</span>
                          </button>

                          {item.isFromFirestore && (
                            <button
                              type="button"
                              onClick={() => handleDeleteArticle(item)}
                              aria-label="ลบบทความ"
                              className="w-8 h-8 rounded-full border border-neutral-200 hover:border-red-300 text-neutral-500 hover:text-red-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 1B: CLASSIC ARTICLE STUDIO EDITOR */}
          {activeTab === 'articles' && editingArticle && (
            <div className="space-y-5">
              <div className="bg-white border border-neutral-200 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-neutral-500">
                    เครื่องมือเขียนบทความ
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[#111111] truncate">
                    {isNewArticle
                      ? 'เขียนบทความใหม่'
                      : editingArticle.title || 'แก้ไขบทความ'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingArticle(null);
                    setIsNewArticle(false);
                  }}
                  className="px-4 py-2 rounded-full border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:border-[#7C3AED] hover:text-[#7C3AED] inline-flex items-center gap-1.5 active:scale-[0.97] transition-all cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>กลับหน้ารวมบทความ</span>
                </button>
              </div>

              <ClassicArticleEditor
                article={editingArticle}
                isNew={isNewArticle}
                saving={savingArticle}
                onSave={handleSaveArticle}
                onCancel={() => {
                  setEditingArticle(null);
                  setIsNewArticle(false);
                }}
                onDelete={
                  editingArticle.isFromFirestore
                    ? async () => {
                        await handleDeleteArticle(editingArticle);
                        setEditingArticle(null);
                        setIsNewArticle(false);
                      }
                    : undefined
                }
                onPreview={onPreviewArticle}
              />
            </div>
          )}

          {/* TAB 2: HOMEPAGE SECTIONS & BRANDING */}
          {activeTab === 'homepage' && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-8 space-y-6"
            >
              <div className="space-y-1 pb-4 border-b border-neutral-200">
                <h2 className="text-lg font-bold text-[#111111]">
                  ตั้งค่าหน้าแรก เมนู และลิงก์โซเชียล
                </h2>
                <p className="text-xs text-neutral-500">
                  ปรับชื่อหัวข้อ เปิด/ปิดแต่ละหมวดบนหน้าแรก และแก้ลิงก์ช่องทางติดตามทั้งหมดได้ทันที
                </p>
              </div>

              {/* Header & Social */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  แถบเมนูด้านบน &amp; ช่องทางโซเชียล
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#111111]">
                      ชื่อเมนูลิงก์บนแถบนำทาง
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={settingsDraft.navStoryLabel}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          navStoryLabel: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#111111]">
                      ลิงก์ X (Twitter) — ต้องขึ้นต้นด้วย https://
                    </label>
                    <input
                      type="url"
                      maxLength={300}
                      value={settingsDraft.socialXUrl}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, socialXUrl: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#111111]">
                      ลิงก์ Facebook
                    </label>
                    <input
                      type="url"
                      maxLength={300}
                      value={settingsDraft.socialFacebookUrl}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          socialFacebookUrl: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#111111]">
                      ลิงก์ Instagram
                    </label>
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
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                </div>
              </div>

              {/* Section Toggles & Headings */}
              <div className="space-y-4 pt-4 border-t border-neutral-200">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  เปิด/ปิด และแก้ไขหัวข้อแต่ละหมวดบนหน้าแรก
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-neutral-200 space-y-3">
                    <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                      <span>หมวด 1: THE LATEST</span>
                      <input
                        type="checkbox"
                        checked={settingsDraft.showLatestSection}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            showLatestSection: e.target.checked,
                          })
                        }
                        className="accent-[#7C3AED] w-4 h-4"
                      />
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={settingsDraft.latestHeading}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          latestHeading: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-neutral-200 space-y-3">
                    <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                      <span>หมวด 2: คารูเซลคำแปลเพลง</span>
                      <input
                        type="checkbox"
                        checked={settingsDraft.showLyricsSection}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            showLyricsSection: e.target.checked,
                          })
                        }
                        className="accent-[#7C3AED] w-4 h-4"
                      />
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={settingsDraft.lyricsHeading}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          lyricsHeading: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-neutral-200 space-y-3 sm:col-span-2">
                    <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                      <span>หมวด 3: แถบข้อความเลื่อน THE STORY (Marquee)</span>
                      <input
                        type="checkbox"
                        checked={settingsDraft.showStorySection}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            showStorySection: e.target.checked,
                          })
                        }
                        className="accent-[#7C3AED] w-4 h-4"
                      />
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        maxLength={60}
                        value={settingsDraft.marqueeTopText}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            marqueeTopText: e.target.value,
                          })
                        }
                        placeholder="แถวบน (เช่น PRIZE FOR DICE)"
                        className="px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                      />
                      <input
                        type="text"
                        maxLength={30}
                        value={settingsDraft.marqueeBottomRightPrefix}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            marqueeBottomRightPrefix: e.target.value,
                          })
                        }
                        placeholder="คำเชื่อมแถวล่าง (เช่น FOR)"
                        className="px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-neutral-200 space-y-3">
                    <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                      <span>หมวด 4: THE CRITIC &amp; INTERVIEW</span>
                      <input
                        type="checkbox"
                        checked={settingsDraft.showCriticSection}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            showCriticSection: e.target.checked,
                          })
                        }
                        className="accent-[#7C3AED] w-4 h-4"
                      />
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={settingsDraft.criticHeading}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          criticHeading: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-neutral-200 space-y-3">
                    <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                      <span>หมวด 5: ALL THINGS DICE</span>
                      <input
                        type="checkbox"
                        checked={settingsDraft.showAllThingsSection}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            showAllThingsSection: e.target.checked,
                          })
                        }
                        className="accent-[#7C3AED] w-4 h-4"
                      />
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={settingsDraft.allThingsHeading}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          allThingsHeading: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-200 flex items-center justify-end gap-3">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-2.5 rounded-full bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold inline-flex items-center gap-2 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: MANIFESTO QUOTE, EXPANDING BANNER & FOOTER */}
          {activeTab === 'banner' && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-8 space-y-6"
            >
              <div className="space-y-1 pb-4 border-b border-neutral-200">
                <h2 className="text-lg font-bold text-[#111111]">
                  ตั้งค่าโควต แบนเนอร์ขยายเต็มจอ และส่วนท้ายเว็บ
                </h2>
                <p className="text-xs text-neutral-500">
                  แก้ไขข้อความคติประจำเว็บ แบนเนอร์ด้านล่าง เครดิตรูปภาพ และลิขสิทธิ์ท้ายเว็บไซต์
                </p>
              </div>

              {/* Manifesto Quote */}
              <div className="p-4 rounded-xl border border-neutral-200 space-y-3">
                <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                  <span>แสดงส่วนโควตคำคม (Manifesto Quote)</span>
                  <input
                    type="checkbox"
                    checked={settingsDraft.showManifestoQuote}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        showManifestoQuote: e.target.checked,
                      })
                    }
                    className="accent-[#7C3AED] w-4 h-4"
                  />
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={settingsDraft.manifestoQuote}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      manifestoQuote: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              {/* Expanding Bottom Banner */}
              <div className="p-4 rounded-xl border border-neutral-200 space-y-4">
                <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                  <span>แสดงแบนเนอร์ขยายเต็มจอท้ายเว็บ</span>
                  <input
                    type="checkbox"
                    checked={settingsDraft.showExpandingBanner}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        showExpandingBanner: e.target.checked,
                      })
                    }
                    className="accent-[#7C3AED] w-4 h-4"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-neutral-600">
                      ข้อความบนสุด (Kicker / เว็บไซต์)
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={settingsDraft.bannerKicker}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          bannerKicker: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-neutral-600">
                      บรรทัดที่ 1 (ตัวหนาขนาดใหญ่)
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={settingsDraft.bannerLineOne}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          bannerLineOne: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs font-bold focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-neutral-600">
                      บรรทัดที่ 2 (ข้อความสีดำ)
                    </label>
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
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs font-bold focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-neutral-600">
                      บรรทัดที่ 2 (คำเน้นสีม่วง)
                    </label>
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
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs font-bold text-[#7C3AED] focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                </div>

                {/* Live Mini Preview */}
                <div className="p-5 rounded-2xl bg-[#FAFAFA] border border-neutral-200 text-center space-y-1.5">
                  <div className="inline-flex items-center justify-center gap-3 text-[11px] font-semibold tracking-widest text-neutral-500">
                    <span className="w-5 h-px bg-neutral-300" aria-hidden="true" />
                    <span>{settingsDraft.bannerKicker}</span>
                    <span className="w-5 h-px bg-neutral-300" aria-hidden="true" />
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#111111]">
                    {settingsDraft.bannerLineOne}
                  </div>
                  <div className="text-lg sm:text-xl font-extrabold text-[#111111]">
                    {settingsDraft.bannerLineTwoPrefix}{' '}
                    <span className="text-[#7C3AED]">
                      {settingsDraft.bannerLineTwoAccent}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer & Photo Credit */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-200">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#111111]">
                    เครดิตรูปภาพเริ่มต้น (Photo Credit)
                  </label>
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
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#111111]">
                    ข้อความลิขสิทธิ์ท้ายเว็บ (Footer Copyright)
                  </label>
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
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSettingsDraft(DEFAULT_SITE_SETTINGS)}
                  className="px-4 py-2 rounded-full border border-neutral-200 hover:border-neutral-400 text-xs font-medium text-neutral-700 inline-flex items-center gap-1.5 active:scale-[0.97] transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>คืนค่าเริ่มต้น</span>
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-2.5 rounded-full bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold inline-flex items-center gap-2 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
                </button>
              </div>
            </form>
          )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};
