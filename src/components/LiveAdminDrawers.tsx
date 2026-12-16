import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  Eye,
  LayoutDashboard,
  Maximize2,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { EditorialEntry } from '../data/candycloverData';
import { signInAdminWithGoogle, signOutAdmin } from '../firebase';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import {
  deleteArticleFromFirestore,
  fetchAdminProfiles,
  grantAdminRole,
  revokeAdminRole,
  saveArticleToFirestore,
  saveSiteSettings,
} from '../services/cmsService';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  AdminProfile,
  CmsArticle,
  DEFAULT_SITE_SETTINGS,
  SiteSettings,
} from '../types/cms';
import { ClassicArticleEditor } from './ClassicArticleEditor';

/* =========================================================================
 * 1. Quick Article Studio Drawer (Slide-over editor over live site)
 * ========================================================================= */

interface QuickArticleDrawerProps {
  article: CmsArticle | null;
  user: User | null;
  onClose: () => void;
  onSaved: (saved: CmsArticle) => Promise<void> | void;
  onDeleted: () => Promise<void> | void;
  onPreview: (entry: EditorialEntry) => void;
  onDraftChange?: (draft: CmsArticle | null) => void;
}

export const QuickArticleDrawer: React.FC<QuickArticleDrawerProps> = ({
  article,
  user,
  onClose,
  onSaved,
  onDeleted,
  onPreview,
  onDraftChange,
}) => {
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [peeking, setPeeking] = useState(false);

  const isOpen = Boolean(article);
  useBodyScrollLock(isOpen && !peeking);

  useEffect(() => {
    setErrorMsg(null);
    setPeeking(false);
    if (!article) {
      onDraftChange?.(null);
    }
  }, [article, onDraftChange]);

  const isNew = Boolean(
    article && !article.isFromFirestore && article.id.startsWith('post-')
  );

  const handleClose = () => {
    setPeeking(false);
    onDraftChange?.(null);
    onClose();
  };

  const handleSave = async (updated: CmsArticle) => {
    if (!user) return;
    if (!updated.title.trim()) {
      setErrorMsg('กรุณากรอกชื่อเรื่องบทความ');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      const saved = await saveArticleToFirestore(updated, user.uid);
      await onSaved(saved);
      onDraftChange?.(null);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'บันทึกบทความไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!article?.isFromFirestore) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteArticleFromFirestore(article.id);
      await onDeleted();
      onDraftChange?.(null);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ลบบทความไม่สำเร็จ');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {article && (
        <>
          {/* Compact Floating Pill when Peeking at Live Website */}
          {peeking && (
            <motion.div
              key="article-peek-pill"
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-20 right-4 sm:right-6 z-[75] bg-[#111111]/95 backdrop-blur-md text-white rounded-2xl border border-white/15 shadow-2xl px-4 py-2.5 flex items-center gap-3"
            >
              <div className="text-xs leading-tight">
                <div className="font-semibold text-purple-300">กำลังดูผลลัพธ์เรียลทาม</div>
                <div className="text-[11px] text-white/75 truncate max-w-[180px]">
                  {article.title || 'บทความใหม่ (ยังไม่บันทึก)'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPeeking(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>กลับไปแก้ไขต่อ</span>
              </button>
            </motion.div>
          )}

          {/* Main Animated Slide-Over Drawer (kept mounted while peeking so draft state stays intact) */}
          <motion.div
            key="quick-article-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: peeking ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed inset-0 z-[70] flex justify-end bg-black/45 backdrop-blur-sm ${
              peeking ? 'pointer-events-none' : ''
            }`}
            aria-hidden={peeking}
          >
            <div className="fixed inset-0" onClick={handleClose} aria-hidden="true" />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: peeking ? '100%' : 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-6xl bg-[#FAFAFA] h-full overflow-y-auto overscroll-contain shadow-2xl border-l border-neutral-200 flex flex-col"
            >
              <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-neutral-200 px-6 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-neutral-500">
                    ห้องเขียนบทความ
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[#111111] truncate">
                    {article.title || (isNew ? 'เขียนบทความใหม่' : 'แก้ไขบทความ')}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPeeking(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-neutral-200 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>ดูบนหน้าเว็บจริง</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="ปิดหน้าต่าง"
                    className="w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-400 hover:bg-neutral-50 active:scale-[0.95] inline-flex items-center justify-center transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-6 flex-1">
                <ClassicArticleEditor
                  article={article}
                  isNew={isNew}
                  saving={saving}
                  deleting={deleting}
                  errorMsg={errorMsg}
                  onSave={handleSave}
                  onCancel={handleClose}
                  onDelete={article.isFromFirestore ? handleDelete : undefined}
                  onDraftChange={(liveDraft) => onDraftChange?.(liveDraft)}
                  onPreview={(entry) => {
                    onDraftChange?.(entry as CmsArticle);
                    setPeeking(false);
                    onClose();
                    onPreview(entry);
                  }}
                />
              </div>
            </motion.aside>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

/* =========================================================================
 * 2. Quick Site Settings + Admin Roles Drawer
 * ========================================================================= */

type DrawerTab = 'nav' | 'banner' | 'roles';

interface QuickSiteAndRolesDrawerProps {
  isOpen: boolean;
  initialTab?: DrawerTab;
  user: User | null;
  siteSettings: SiteSettings;
  onClose: () => void;
  onSiteSettingsSaved: (updated: SiteSettings) => void;
  onOpenFullDashboard: () => void;
  onDraftChange?: (draft: SiteSettings | null) => void;
}

export const QuickSiteAndRolesDrawer: React.FC<QuickSiteAndRolesDrawerProps> = ({
  isOpen,
  initialTab = 'nav',
  user,
  siteSettings,
  onClose,
  onSiteSettingsSaved,
  onOpenFullDashboard,
  onDraftChange,
}) => {
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const [draft, setDraft] = useState<SiteSettings>(siteSettings);
  const [saving, setSaving] = useState(false);
  const [peeking, setPeeking] = useState(false);

  const [admins, setAdmins] = useState<AdminProfile[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [roleBusy, setRoleBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useBodyScrollLock(isOpen && !peeking);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setDraft(siteSettings);
    if (!isOpen) {
      setPeeking(false);
      onDraftChange?.(null);
    }
  }, [siteSettings, isOpen, onDraftChange]);

  useEffect(() => {
    if (isOpen && tab !== 'roles') {
      onDraftChange?.(draft);
    }
  }, [draft, isOpen, tab, onDraftChange]);

  useEffect(() => {
    if (!isOpen || tab !== 'roles' || !user) return;
    let active = true;
    setLoadingAdmins(true);
    fetchAdminProfiles()
      .then((list) => {
        if (active) setAdmins(list);
      })
      .catch((err) => {
        if (active) {
          setStatusMsg(err instanceof Error ? err.message : 'โหลดรายชื่อแอดมินไม่สำเร็จ');
        }
      })
      .finally(() => {
        if (active) setLoadingAdmins(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, tab, user]);

  const handleClose = () => {
    setPeeking(false);
    onDraftChange?.(null);
    onClose();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const saved = await saveSiteSettings(draft, user.uid);
      onSiteSettingsSaved(saved);
      setStatusMsg('บันทึกการตั้งค่าขึ้นหน้าเว็บเรียบร้อยแล้ว');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleGrantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleBusy(true);
    setStatusMsg(null);
    try {
      const added = await grantAdminRole({
        uid: newUid,
        email: newEmail,
        displayName: newDisplayName,
      });
      setAdmins((prev) => {
        const rest = prev.filter((a) => a.uid !== added.uid);
        return [added, ...rest];
      });
      setNewUid('');
      setNewEmail('');
      setNewDisplayName('');
      setStatusMsg(`มอบยศแอดมินให้ ${added.email} เรียบร้อยแล้ว`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'เพิ่มแอดมินไม่สำเร็จ');
    } finally {
      setRoleBusy(false);
    }
  };

  const handleRevokeAdmin = async (uid: string) => {
    setRoleBusy(true);
    setStatusMsg(null);
    try {
      await revokeAdminRole(uid);
      setAdmins((prev) => prev.filter((a) => a.uid !== uid));
      setStatusMsg('ถอดถอนยศแอดมินเรียบร้อยแล้ว');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'ถอดถอนสิทธิ์ไม่สำเร็จ');
    } finally {
      setRoleBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {peeking && (
            <motion.div
              key="settings-peek-pill"
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-20 right-4 sm:right-6 z-[75] bg-[#111111]/95 backdrop-blur-md text-white rounded-2xl border border-white/15 shadow-2xl px-4 py-2.5 flex items-center gap-3"
            >
              <div className="text-xs leading-tight">
                <div className="font-semibold text-purple-300">กำลังดูผลลัพธ์เรียลทาม</div>
                <div className="text-[11px] text-white/75">การแก้ไขแสดงบนหน้าเว็บแล้ว</div>
              </div>
              <button
                type="button"
                onClick={() => setPeeking(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>กลับไปแก้ไขต่อ</span>
              </button>
            </motion.div>
          )}

          <motion.div
            key="quick-site-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: peeking ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed inset-0 z-[70] flex justify-end bg-black/45 backdrop-blur-sm ${
              peeking ? 'pointer-events-none' : ''
            }`}
            aria-hidden={peeking}
          >
            <div className="fixed inset-0" onClick={handleClose} aria-hidden="true" />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: peeking ? '100%' : 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-lg bg-[#FAFAFA] h-full overflow-y-auto overscroll-contain shadow-2xl border-l border-neutral-200 flex flex-col"
            >
              <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-neutral-200 px-6 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-neutral-500">
                    จัดการหน้าเว็บไซต์
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[#111111] flex items-center gap-2 truncate">
                    <Sliders className="w-4 h-4 text-[#7C3AED] shrink-0" />
                    <span>ตั้งค่าเว็บไซต์ &amp; ยศแอดมิน</span>
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPeeking(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-neutral-200 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">ดูหน้าเว็บ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onOpenFullDashboard();
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:border-[#111111] hover:text-[#111111] active:scale-[0.97] transition-all cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>/admin</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="ปิดหน้าต่าง"
                    className="w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-400 hover:bg-neutral-50 active:scale-[0.95] inline-flex items-center justify-center transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-white px-6 pt-3 flex items-center gap-6 border-b border-neutral-200">
                {(
                  [
                    { id: 'nav', label: 'เมนู & โซเชียล' },
                    { id: 'banner', label: 'แบนเนอร์ & Quote' },
                    { id: 'roles', label: 'ยศแอดมิน' },
                  ] as const
                ).map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setStatusMsg(null);
                        setTab(item.id);
                      }}
                      className={`relative pb-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'text-[#7C3AED]'
                          : 'text-neutral-500 hover:text-[#111111]'
                      }`}
                    >
                      {item.label}
                      {active && (
                        <motion.span
                          layoutId="drawer-settings-tab-underline"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-x-0 bottom-0 h-0.5 bg-[#7C3AED]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="p-6 space-y-5 flex-1">
                {statusMsg && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="px-3.5 py-2.5 rounded-xl bg-purple-50 border border-purple-200 text-xs font-medium text-[#5B21B6]"
                  >
                    {statusMsg}
                  </motion.div>
                )}

                <AnimatePresence mode="wait">
                  <motion.div
                    key={tab}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                {tab !== 'roles' ? (
            <form onSubmit={handleSaveSettings} className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
              {tab === 'nav' ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      ข้อความเมนูบนแถบลอย (Navbar)
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={draft.navStoryLabel}
                      onChange={(e) =>
                        setDraft({ ...draft, navStoryLabel: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      ลิงก์ X (Twitter) (https://...)
                    </label>
                    <input
                      type="url"
                      maxLength={300}
                      value={draft.socialXUrl}
                      onChange={(e) =>
                        setDraft({ ...draft, socialXUrl: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      ลิงก์ Facebook (https://...)
                    </label>
                    <input
                      type="url"
                      maxLength={300}
                      value={draft.socialFacebookUrl}
                      onChange={(e) =>
                        setDraft({ ...draft, socialFacebookUrl: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      ลิงก์ Instagram (https://...)
                    </label>
                    <input
                      type="url"
                      maxLength={300}
                      value={draft.socialInstagramUrl}
                      onChange={(e) =>
                        setDraft({ ...draft, socialInstagramUrl: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      เครดิตรูปภาพเริ่มต้น
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={draft.defaultPhotoCredit}
                      onChange={(e) =>
                        setDraft({ ...draft, defaultPhotoCredit: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      ข้อความลิขสิทธิ์ส่วนท้าย (Footer)
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={draft.footerCopyright}
                      onChange={(e) =>
                        setDraft({ ...draft, footerCopyright: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">
                        Marquee แถวบน
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={draft.marqueeTopText}
                        onChange={(e) =>
                          setDraft({ ...draft, marqueeTopText: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">
                        คำเชื่อม ALWAYS ___ DICE
                      </label>
                      <input
                        type="text"
                        maxLength={30}
                        value={draft.marqueeBottomRightPrefix}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            marqueeBottomRightPrefix: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      ข้อความ Quote หลัก
                    </label>
                    <textarea
                      rows={2}
                      maxLength={240}
                      value={draft.manifestoQuote}
                      onChange={(e) =>
                        setDraft({ ...draft, manifestoQuote: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      บรรทัดบนแบนเนอร์ล่าง
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.bannerKicker}
                      onChange={(e) =>
                        setDraft({ ...draft, bannerKicker: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      ข้อความหลักแถวที่ 1
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={draft.bannerLineOne}
                      onChange={(e) =>
                        setDraft({ ...draft, bannerLineOne: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">
                        ข้อความแถวที่ 2
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={draft.bannerLineTwoPrefix}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            bannerLineTwoPrefix: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">
                        คำเน้นสีม่วง
                      </label>
                      <input
                        type="text"
                        maxLength={30}
                        value={draft.bannerLineTwoAccent}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            bannerLineTwoAccent: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-sm focus:outline-none focus:border-[#7C3AED] transition-colors"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDraft(DEFAULT_SITE_SETTINGS)}
                  className="text-xs text-neutral-500 hover:text-[#111111] cursor-pointer"
                >
                  คืนค่าเริ่มต้น
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold hover:bg-[#7C3AED] active:scale-[0.97] transition-all cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#FAF8FF] border border-purple-100 p-4 text-xs text-neutral-600 space-y-1">
                <div className="font-semibold text-[#111111] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#7C3AED]" />
                  <span>ผู้ที่มียศแอดมินจะสามารถเปิดโหมดแก้ไขหน้าเว็บได้ทันที</span>
                </div>
                <p>
                  หากต้องการมอบยศแอดมินให้ทีมงาน ให้ทีมงานเข้าสู่ระบบด้วย Google
                  แล้วคัดลอก Firebase UID จากหน้าต่างเข้าสู่ระบบมาเพิ่มด้านล่าง
                </p>
              </div>

              <form
                onSubmit={handleGrantAdmin}
                className="space-y-3 rounded-2xl bg-white border border-neutral-200 p-4"
              >
                <div className="text-xs font-bold text-[#111111] flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-[#7C3AED]" />
                  <span>เพิ่มผู้ถือยศแอดมินใหม่</span>
                </div>
                <input
                  type="text"
                  required
                  value={newUid}
                  onChange={(e) => setNewUid(e.target.value)}
                  placeholder="Firebase UID ของทีมงาน"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED] transition-colors"
                />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="อีเมล Google (example@gmail.com)"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED] transition-colors"
                />
                <input
                  type="text"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder="ชื่อเรียก (ไม่บังคับ)"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED] transition-colors"
                />
                <button
                  type="submit"
                  disabled={roleBusy}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold hover:bg-[#7C3AED] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{roleBusy ? 'กำลังบันทึก...' : 'มอบยศแอดมิน'}</span>
                </button>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-bold text-[#111111]">
                  รายชื่อผู้ถือยศแอดมิน ({admins.length})
                </div>
                {loadingAdmins ? (
                  <div className="text-xs text-neutral-500 py-4">
                    กำลังโหลดรายชื่อ...
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-xl overflow-hidden">
                    {admins.map((admin) => {
                      const isSelf = user?.uid === admin.uid;
                      const isBootstrap = admin.email === ADMIN_BOOTSTRAP_EMAIL;
                      return (
                        <div
                          key={admin.uid}
                          className="px-3.5 py-3 bg-white flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#111111] truncate">
                              {admin.displayName || admin.email}
                            </div>
                            <div className="text-[11px] text-neutral-500 truncate">
                              {admin.email}
                            </div>
                            <div className="text-[10px] text-neutral-400 font-mono truncate">
                              UID: {admin.uid}
                            </div>
                          </div>
                          {isBootstrap || isSelf ? (
                            <span className="px-2 py-1 rounded-lg bg-purple-50 text-[#7C3AED] text-[10px] font-semibold shrink-0">
                              {isBootstrap ? 'หลัก' : 'คุณ'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={roleBusy}
                              onClick={() => handleRevokeAdmin(admin.uid)}
                              className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                              title="ถอดถอนยศแอดมิน"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.aside>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

/* =========================================================================
 * 3. Quick Admin Auth Modal (Login directly from live site)
 * ========================================================================= */

interface QuickAdminAuthModalProps {
  isOpen: boolean;
  user: User | null;
  isAdmin: boolean;
  checkingAdmin: boolean;
  onClose: () => void;
  onOpenFullDashboard: () => void;
}

export const QuickAdminAuthModal: React.FC<QuickAdminAuthModalProps> = ({
  isOpen,
  user,
  isAdmin,
  checkingAdmin,
  onClose,
  onOpenFullDashboard,
}) => {
  const [authError, setAuthError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useBodyScrollLock(isOpen);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่'
      );
    }
  };

  const handleCopyIdentity = async () => {
    if (!user) return;
    const text = `UID: ${user.uid}\nEmail: ${user.email || ''}\nName: ${user.displayName || ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="quick-admin-auth-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
          <motion.div
            key="quick-admin-auth-panel"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.34, ease: [0.19, 1, 0.22, 1] }}
            className="relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain rounded-[28px] bg-white shadow-2xl border border-neutral-200"
          >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-neutral-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-neutral-500">
              สิทธิ์ผู้ดูแลเว็บไซต์
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#111111]">
              เข้าสู่โหมดแก้ไขหน้าเว็บไซต์
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-400 hover:bg-neutral-50 active:scale-[0.95] inline-flex items-center justify-center transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-xs text-neutral-500 leading-relaxed">
            แค่มียศแอดมิน ก็แก้ไขข้อความและบทความบนหน้าเว็บจริงได้ทันที
          </p>

        {authError && (
          <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {authError}
          </div>
        )}

        {!user ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full py-2.5 px-5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#7C3AED] active:scale-[0.98] transition-all cursor-pointer"
            >
              เข้าสู่ระบบด้วย Google
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullDashboard();
              }}
              className="w-full py-2.5 px-5 rounded-full border border-neutral-200 text-xs font-semibold text-neutral-700 hover:border-[#111111] hover:text-[#111111] active:scale-[0.98] transition-all cursor-pointer"
            >
              ไปที่หน้าแดชบอร์ดแอดมิน (/admin)
            </button>
          </div>
        ) : checkingAdmin ? (
          <div className="py-6 text-center text-xs text-neutral-500">
            กำลังตรวจสอบยศแอดมิน...
          </div>
        ) : isAdmin ? (
          <div className="space-y-3">
            <div className="px-4 py-3 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-xs text-[#5B21B6] font-medium">
              ยืนยันยศแอดมินแล้ว ({user.email})
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#7C3AED] active:scale-[0.98] transition-all cursor-pointer"
            >
              เริ่มแก้ไขหน้าเว็บไซต์ได้เลย
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
              <div className="font-semibold">บัญชีนี้ยังไม่มียศแอดมิน</div>
              <div>อีเมล: {user.email}</div>
              <div className="font-mono break-all text-[11px]">UID: {user.uid}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyIdentity}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#111111] text-white text-xs font-semibold hover:bg-[#7C3AED] active:scale-[0.98] transition-all cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอก UID ส่งให้แอดมินหลัก'}</span>
              </button>
              <button
                type="button"
                onClick={() => signOutAdmin()}
                className="py-2.5 px-4 rounded-full border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 active:scale-[0.98] transition-all cursor-pointer"
              >
                สลับบัญชี
              </button>
            </div>
          </div>
        )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
