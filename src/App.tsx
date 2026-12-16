import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signOutAdmin } from './firebase';
import { Header } from './components/Header';
import { EditorialArtwork } from './components/EditorialArtwork';
import { ScrollStoryMarqueeSection } from './components/SectionMarquee';
import { ManifestoQuoteSection } from './components/ManifestoQuoteSection';
import { ExpandingBottomBanner } from './components/ExpandingBottomBanner';
import { ArticlePage } from './components/ArticlePage';
import { ArchiveModal } from './components/ReaderModal';
import { AdminPage } from './components/AdminPage';
import {
  AdminCardOverlay,
  AdminFloatingBar,
  AdminSectionBar,
  InlineTextEditor,
} from './components/InlineEditControls';
import {
  QuickAdminAuthModal,
  QuickArticleDrawer,
  QuickSiteAndRolesDrawer,
} from './components/LiveAdminDrawers';
import { useTouchBlogSelect } from './hooks/useTouchBlogSelect';
import {
  ensureAdminProfileDoc,
  fetchAllArticlesForAdmin,
  fetchPublishedArticles,
  fetchSiteSettings,
  saveSiteSettings,
} from './services/cmsService';
import {
  CmsArticle,
  createBlankCmsArticle,
  DEFAULT_SITE_SETTINGS,
  EditorialCategory,
  SiteSettings,
} from './types/cms';
import {
  EditorialEntry,
  LATEST_POSTS,
  ARIRANG_LYRICS,
  STORY_CARDS,
  STORY_ARCHIVE_LIST,
  CRITIC_INTERVIEW_ITEMS,
  ALL_THINGS_BTS_ITEMS,
  BTS_SPEECHES,
} from './data/candycloverData';

const CurvedArrow: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    aria-hidden="true"
    width="18"
    height="18"
    viewBox="0 0 22 22"
    fill="none"
    className={`inline-block transition-transform duration-200 group-hover:translate-x-1 ${className}`}
  >
    <path
      d="M4 11H18M18 11L12.5 5.5M18 11L12.5 16.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ALL_THINGS_TABS = [
  'BTS ANNIVERSARY',
  'HOW TO',
  'IN K-POP SCENE',
  'THE LETTER',
] as const;

type AllThingsTab = (typeof ALL_THINGS_TABS)[number];
type CriticTab = 'THE CRITIC' | 'THE INTERVIEW';

function checkIsAdminUrl(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  return path === '/admin' || params.get('admin') === '1';
}

function mergeSectionEntries(
  defaults: EditorialEntry[],
  firestorePublished: CmsArticle[],
  categories: string[]
): EditorialEntry[] {
  const firestoreById = new Map(firestorePublished.map((a) => [a.id, a]));
  const defaultIds = new Set(defaults.map((d) => d.id));

  const addedFromFirestore = firestorePublished
    .filter((a) => categories.includes(a.category) && !defaultIds.has(a.id))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const overriddenDefaults = defaults.map(
    (def) => firestoreById.get(def.id) ?? def
  );

  return [...addedFromFirestore, ...overriddenDefaults];
}

export default function App() {
  const [criticTab, setCriticTab] = useState<CriticTab>('THE CRITIC');
  const [allThingsTab, setAllThingsTab] = useState<AllThingsTab>('HOW TO');
  const arirangCarouselRef = useRef<HTMLDivElement | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [publishedArticles, setPublishedArticles] = useState<CmsArticle[]>([]);
  const [adminArticles, setAdminArticles] = useState<CmsArticle[]>([]);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => checkIsAdminUrl());

  const [quickEditArticle, setQuickEditArticle] = useState<CmsArticle | null>(null);
  const [quickSettingsTab, setQuickSettingsTab] = useState<'nav' | 'banner' | 'roles' | null>(
    null
  );
  const [showAdminAuthModal, setShowAdminAuthModal] = useState(false);
  const [livePreviewArticle, setLivePreviewArticle] = useState<CmsArticle | null>(null);
  const [livePreviewSettings, setLivePreviewSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    async function checkAdminRole() {
      if (!authReady) return;
      if (!user) {
        setIsAdmin(false);
        setEditMode(false);
        setAdminArticles([]);
        return;
      }
      setCheckingAdmin(true);
      try {
        const verified = await ensureAdminProfileDoc(user);
        if (!active) return;
        setIsAdmin(verified);
        if (verified) {
          const allDocs = await fetchAllArticlesForAdmin();
          if (active) setAdminArticles(allDocs);
          setShowAdminAuthModal((wasOpen) => {
            if (wasOpen) setEditMode(true);
            return false;
          });
        } else {
          setEditMode(false);
        }
      } catch {
        if (active) {
          setIsAdmin(false);
          setEditMode(false);
        }
      } finally {
        if (active) setCheckingAdmin(false);
      }
    }
    checkAdminRole();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  const refreshCmsData = useCallback(async () => {
    try {
      const [settingsResult, articlesResult] = await Promise.all([
        fetchSiteSettings(),
        fetchPublishedArticles(),
      ]);
      setSiteSettings(settingsResult);
      setPublishedArticles(articlesResult);
      if (isAdmin) {
        const allDocs = await fetchAllArticlesForAdmin();
        setAdminArticles(allDocs);
      }
    } catch (error) {
      console.warn('Could not refresh CMS data:', error);
    }
  }, [isAdmin]);

  useEffect(() => {
    refreshCmsData();
  }, [refreshCmsData]);

  const saveInlineSetting = useCallback(
    async (patch: Partial<SiteSettings>) => {
      if (!user || !isAdmin) return;
      const next: SiteSettings = { ...siteSettings, ...patch };
      setSiteSettings(next);
      try {
        const saved = await saveSiteSettings(next, user.uid);
        setSiteSettings(saved);
      } catch (error) {
        console.error('Failed to save inline setting:', error);
      }
    },
    [isAdmin, siteSettings, user]
  );

  const openArticleQuickEditor = useCallback(
    (entry: EditorialEntry) => {
      const existing = adminArticles.find((a) => a.id === entry.id);
      if (existing) {
        setQuickEditArticle(existing);
        return;
      }
      setQuickEditArticle({
        ...entry,
        status: 'published',
        isFromFirestore: false,
      });
    },
    [adminArticles]
  );

  const openNewArticleDrawer = useCallback(
    (category: EditorialCategory = 'THE LATEST') => {
      setQuickEditArticle(
        createBlankCmsArticle(siteSettings.defaultPhotoCredit, category)
      );
    },
    [siteSettings.defaultPhotoCredit]
  );

  const defaultArchiveItems = useMemo(() => {
    const merged = [
      ...LATEST_POSTS,
      ...ARIRANG_LYRICS,
      ...STORY_CARDS,
      ...STORY_ARCHIVE_LIST,
      ...CRITIC_INTERVIEW_ITEMS,
      ...ALL_THINGS_BTS_ITEMS,
      ...BTS_SPEECHES,
    ];
    const seen = new Set<string>();
    return merged.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, []);

  const effectiveSiteSettings = livePreviewSettings ?? siteSettings;

  const effectivePublishedArticles = useMemo(() => {
    if (!livePreviewArticle) return publishedArticles;
    const previewAsPublished: CmsArticle = {
      ...livePreviewArticle,
      title: livePreviewArticle.title.trim()
        ? livePreviewArticle.title
        : 'บทความใหม่ (กำลังเขียน...)',
      status: 'published',
      sortOrder: livePreviewArticle.isFromFirestore
        ? livePreviewArticle.sortOrder
        : -999999,
    };
    const exists = publishedArticles.some((a) => a.id === previewAsPublished.id);
    if (exists) {
      return publishedArticles.map((a) =>
        a.id === previewAsPublished.id ? previewAsPublished : a
      );
    }
    return [previewAsPublished, ...publishedArticles];
  }, [publishedArticles, livePreviewArticle]);

  const latestPosts = useMemo(
    () => mergeSectionEntries(LATEST_POSTS, effectivePublishedArticles, ['THE LATEST']),
    [effectivePublishedArticles]
  );

  const arirangLyrics = useMemo(
    () => mergeSectionEntries(ARIRANG_LYRICS, effectivePublishedArticles, ['LYRICS']),
    [effectivePublishedArticles]
  );

  const storyCards = useMemo(
    () => mergeSectionEntries(STORY_CARDS, effectivePublishedArticles, ['THE STORY']),
    [effectivePublishedArticles]
  );

  const storyArchiveList = useMemo(() => {
    const firestoreById = new Map(effectivePublishedArticles.map((a) => [a.id, a]));
    return STORY_ARCHIVE_LIST.map((def) => firestoreById.get(def.id) ?? def);
  }, [effectivePublishedArticles]);

  const criticInterviewItems = useMemo(
    () =>
      mergeSectionEntries(CRITIC_INTERVIEW_ITEMS, effectivePublishedArticles, [
        'THE CRITIC',
        'THE INTERVIEW',
      ]),
    [effectivePublishedArticles]
  );

  const allThingsBtsItems = useMemo(
    () =>
      mergeSectionEntries(ALL_THINGS_BTS_ITEMS, effectivePublishedArticles, [
        'HOW TO',
        'BTS ANNIVERSARY',
        'IN K-POP SCENE',
        'THE LETTER',
      ]),
    [effectivePublishedArticles]
  );

  const btsSpeeches = useMemo(
    () => mergeSectionEntries(BTS_SPEECHES, effectivePublishedArticles, ['สุนทรพจน์ BTS']),
    [effectivePublishedArticles]
  );

  const allArchiveItems = useMemo(() => {
    const merged: EditorialEntry[] = [
      ...effectivePublishedArticles,
      ...latestPosts,
      ...arirangLyrics,
      ...storyCards,
      ...storyArchiveList,
      ...criticInterviewItems,
      ...allThingsBtsItems,
      ...btsSpeeches,
    ];
    const seen = new Set<string>();
    return merged.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [
    effectivePublishedArticles,
    latestPosts,
    arirangLyrics,
    storyCards,
    storyArchiveList,
    criticInterviewItems,
    allThingsBtsItems,
    btsSpeeches,
  ]);

  const getArticleFromUrl = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('article');
    if (!id) return null;
    return allArchiveItems.find((item) => item.id === id) || null;
  }, [allArchiveItems]);

  const [selectedEntry, setSelectedEntry] = useState<EditorialEntry | null>(() =>
    checkIsAdminUrl() ? null : getArticleFromUrl()
  );
  const [archiveModal, setArchiveModal] = useState<{
    title: string;
    items: EditorialEntry[];
  } | null>(null);

  useEffect(() => {
    if (isAdminRoute) return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get('article');
    if (!id) return;
    const found = allArchiveItems.find((item) => item.id === id);
    if (found) {
      setSelectedEntry((prev) => (prev?.id === found.id ? found : prev ?? found));
    }
  }, [allArchiveItems, isAdminRoute]);

  useEffect(() => {
    const handlePopState = () => {
      const adminActive = checkIsAdminUrl();
      setIsAdminRoute(adminActive);
      setSelectedEntry(adminActive ? null : getArticleFromUrl());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [getArticleFromUrl]);

  const navigateToArticle = useCallback((entry: EditorialEntry) => {
    setArchiveModal(null);
    setIsAdminRoute(false);
    setSelectedEntry(entry);
    const url = new URL(window.location.origin + '/');
    url.searchParams.set('article', entry.id);
    window.history.pushState({ articleId: entry.id }, '', url.toString());
  }, []);

  const navigateHome = useCallback(() => {
    setArchiveModal(null);
    const wasSubView = isAdminRoute || Boolean(selectedEntry);
    setIsAdminRoute(false);
    setSelectedEntry(null);
    if (!wasSubView) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [isAdminRoute, selectedEntry]);

  const navigateToAdmin = useCallback(() => {
    setArchiveModal(null);
    setSelectedEntry(null);
    setIsAdminRoute(true);
    window.history.pushState({ admin: true }, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const {
    armedId,
    setArmedId,
    handlePointerDown,
    handleKeyDown,
    handleActivate,
  } = useTouchBlogSelect(navigateToArticle);

  const latestLead = latestPosts[0];
  const latestSecondary = latestPosts.slice(1, 5);

  const leadStory = storyCards[0];
  const secondaryStories = storyCards.slice(1, 3);

  const criticDisplay = useMemo(() => {
    if (criticTab === 'THE INTERVIEW') {
      const interviews = criticInterviewItems.filter(
        (item) => item.category === 'THE INTERVIEW'
      );
      const rest = criticInterviewItems.filter(
        (item) => item.category !== 'THE INTERVIEW'
      );
      return {
        left: interviews[0] || criticInterviewItems[0],
        center: interviews[1] || interviews[0] || criticInterviewItems[1],
        right: interviews[2] || rest[0] || criticInterviewItems[2],
        bottomRow: [...interviews.slice(3), ...rest].slice(0, 4),
      };
    }

    // Default THE CRITIC layout matching reference editorial composition
    return {
      left: criticInterviewItems[0],
      center: criticInterviewItems[1],
      right: criticInterviewItems[2],
      bottomRow: criticInterviewItems.slice(3, 7),
    };
  }, [criticTab, criticInterviewItems]);

  const allThingsDisplay = useMemo(() => {
    const filtered = allThingsBtsItems.filter(
      (item) => item.category === allThingsTab
    );
    if (filtered.length >= 3) return filtered.slice(0, 3);
    const others = allThingsBtsItems.filter(
      (item) => item.category !== allThingsTab
    );
    return [...filtered, ...others].slice(0, 3);
  }, [allThingsTab, allThingsBtsItems]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    const el = arirangCarouselRef.current;
    if (!el) return;
    const distance = Math.max(280, el.clientWidth * 0.72);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const effectiveSelectedEntry = useMemo(() => {
    if (!selectedEntry) return null;
    if (livePreviewArticle && livePreviewArticle.id === selectedEntry.id) {
      return livePreviewArticle;
    }
    return selectedEntry;
  }, [selectedEntry, livePreviewArticle]);

  const relatedForSelected = useMemo(() => {
    if (!effectiveSelectedEntry) return [];
    return allArchiveItems.filter((item) => item.id !== effectiveSelectedEntry.id);
  }, [allArchiveItems, effectiveSelectedEntry]);

  const liveEditActive = isAdmin && editMode;

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {isAdminRoute ? (
          <motion.div
            key="admin-route-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          >
            <AdminPage
              user={user}
              authReady={authReady}
              siteSettings={siteSettings}
              defaultEntries={defaultArchiveItems}
              onSiteSettingsSaved={setSiteSettings}
              onArticlesUpdated={refreshCmsData}
              onPreviewArticle={navigateToArticle}
              onBackToSite={navigateHome}
              onEnterLiveEditor={() => {
                navigateHome();
                setEditMode(true);
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="public-site-shell"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="min-h-screen bg-white text-[#111111] flex flex-col"
          >
            <Header
              onNavigateHome={() => {
                setArmedId(null);
                navigateHome();
              }}
              onOpenArchive={() =>
                setArchiveModal({
                  title: 'THE STORY — คลังเรื่องราวทั้งหมด',
                  items: allArchiveItems,
                })
              }
              isArticleView={Boolean(effectiveSelectedEntry)}
              navStoryLabel={effectiveSiteSettings.navStoryLabel}
              socialXUrl={effectiveSiteSettings.socialXUrl}
              socialFacebookUrl={effectiveSiteSettings.socialFacebookUrl}
              socialInstagramUrl={effectiveSiteSettings.socialInstagramUrl}
              editMode={liveEditActive}
              onEditHeaderSettings={() => setQuickSettingsTab('nav')}
            />

            <AnimatePresence
              mode="wait"
              onExitComplete={() => {
                window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              }}
            >
              {effectiveSelectedEntry ? (
                <motion.main
                  key={`article-${effectiveSelectedEntry.id}`}
                  initial={{ opacity: 0, y: 18, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.99 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 will-change-transform"
                >
                  <ArticlePage
                    entry={effectiveSelectedEntry}
                    relatedEntries={relatedForSelected}
                    defaultPhotoCredit={effectiveSiteSettings.defaultPhotoCredit}
                    isAdmin={isAdmin}
                    onEditArticle={openArticleQuickEditor}
                    onBack={navigateHome}
                    onSelectEntry={navigateToArticle}
                  />
                </motion.main>
              ) : (
                <motion.main
                  key="home-story-view"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
                  className="flex-1 pt-24 sm:pt-28 will-change-transform"
                >
                  {/* SECTION 1: THE LATEST EDITORIAL HERO + 2x2 GRID */}
                  {liveEditActive && (
                    <AdminSectionBar
                      label="THE LATEST"
                      visible={effectiveSiteSettings.showLatestSection}
                      onToggleVisible={() =>
                        saveInlineSetting({
                          showLatestSection: !effectiveSiteSettings.showLatestSection,
                        })
                      }
                      onAddArticle={() => openNewArticleDrawer('THE LATEST')}
                    />
                  )}
                  {effectiveSiteSettings.showLatestSection && (
                    <section
                      id="latest"
                      aria-label={effectiveSiteSettings.latestHeading}
                      className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pb-14 sm:pb-20"
                    >
                      <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.78, ease: [0.19, 1, 0.22, 1] }}
                        className="flex items-center justify-between gap-4 mb-7"
                      >
                        <InlineTextEditor
                          as="h2"
                          value={effectiveSiteSettings.latestHeading}
                          editMode={liveEditActive}
                          maxLength={80}
                          onSave={(val) => saveInlineSetting({ latestHeading: val })}
                          className="text-2xl sm:text-[30px] font-bold tracking-tight text-[#111111]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setArchiveModal({
                              title: `${effectiveSiteSettings.latestHeading} — อัปเดตล่าสุด`,
                              items: latestPosts,
                            })
                          }
                          className="group inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neutral-200/90 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>ดูทั้งหมด</span>
                          <CurvedArrow className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-stretch">
                {/* Left Tall Featured Card */}
                <motion.article
                  initial={{ opacity: 0, y: 28, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.9, delay: 0.1, ease: [0.19, 1, 0.22, 1] }}
                  data-blog-card-id={latestLead.id}
                  data-armed={armedId === latestLead.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={(e) => {
                    handleKeyDown();
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleActivate(latestLead);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  onClick={() => handleActivate(latestLead)}
                  className="lg:col-span-6 group relative min-h-[460px] lg:min-h-[600px] rounded-[32px] overflow-hidden bg-[#171226] ring-1 ring-black/[0.06] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <div className="absolute inset-0 transition-transform duration-900 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.03] group-data-[armed=true]:scale-[1.03]">
                    <EditorialArtwork
                      image={latestLead.image}
                      alt={latestLead.title}
                      darkSurface
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20"
                  />
                  <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-9 space-y-3.5">
                    {liveEditActive && (
                      <div className="absolute top-5 right-5 z-20">
                        <AdminCardOverlay onEdit={() => openArticleQuickEditor(latestLead)} />
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.14em] uppercase text-white/80">
                      <span>{latestLead.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums normal-case tracking-normal">{latestLead.date}</span>
                    </div>
                    <h1 className="text-xl sm:text-[29px] font-bold text-white leading-[1.38] text-balance max-w-lg">
                      <span className="cc-underline-link">{latestLead.title}</span>
                    </h1>
                    <div className="text-xs text-white/80 font-medium">
                      โดย {latestLead.author}
                    </div>
                  </div>
                </motion.article>

                {/* Right 2x2 Editorial Grid */}
                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8 content-between">
                  {latestSecondary.map((post, idx) => (
                    <motion.article
                      key={post.id}
                      initial={{ opacity: 0, y: 24, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        duration: 0.85,
                        delay: 0.22 + idx * 0.11,
                        ease: [0.19, 1, 0.22, 1],
                      }}
                      data-blog-card-id={post.id}
                      data-armed={armedId === post.id ? 'true' : 'false'}
                      onPointerDown={handlePointerDown}
                      onKeyDown={(e) => {
                        handleKeyDown();
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleActivate(post);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      onClick={() => handleActivate(post)}
                      className="group relative flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[26px]"
                    >
                      <div className="relative aspect-[4/3] w-full rounded-[26px] overflow-hidden bg-neutral-100 ring-1 ring-black/[0.05] mb-3.5">
                        {liveEditActive && (
                          <div className="absolute top-3 right-3 z-20">
                            <AdminCardOverlay compact onEdit={() => openArticleQuickEditor(post)} />
                          </div>
                        )}
                        <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                          <EditorialArtwork image={post.image} alt={post.title} />
                        </div>
                      </div>
                      <div className="space-y-2 flex-1 flex flex-col justify-between px-1">
                        <h3 className="text-[15.5px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors leading-[1.48]">
                          <span className="cc-underline-link">{post.title}</span>
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-neutral-500 pt-0.5">
                          <span>{post.author}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{post.date}</span>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
              </section>
            )}

            {/* SECTION 2: BTS’ ‘ARIRANG’ LYRICS HORIZONTAL CAROUSEL */}
            {liveEditActive && (
              <AdminSectionBar
                label="LYRICS CAROUSEL"
                visible={effectiveSiteSettings.showLyricsSection}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showLyricsSection: !effectiveSiteSettings.showLyricsSection,
                  })
                }
                onAddArticle={() => openNewArticleDrawer('LYRICS')}
              />
            )}
            {effectiveSiteSettings.showLyricsSection && (
              <section
                id="lyrics"
                aria-label={effectiveSiteSettings.lyricsHeading}
                className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 border-t border-neutral-200/75"
              >
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.78, ease: [0.19, 1, 0.22, 1] }}
                  className="flex items-center justify-between gap-4 mb-7"
                >
                  <InlineTextEditor
                    as="h2"
                    value={effectiveSiteSettings.lyricsHeading}
                    editMode={liveEditActive}
                    maxLength={100}
                    onSave={(val) => saveInlineSetting({ lyricsHeading: val })}
                    className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111]"
                  />
                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="hidden sm:flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollCarousel('left')}
                        aria-label="เลื่อนซ้าย"
                        className="w-10 h-10 rounded-full border border-neutral-200/90 bg-white hover:border-[#111111] hover:bg-[#111111] text-neutral-700 hover:text-white active:scale-[0.95] inline-flex items-center justify-center transition-all duration-200 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCarousel('right')}
                        aria-label="เลื่อนขวา"
                        className="w-10 h-10 rounded-full border border-neutral-200/90 bg-white hover:border-[#111111] hover:bg-[#111111] text-neutral-700 hover:text-white active:scale-[0.95] inline-flex items-center justify-center transition-all duration-200 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setArchiveModal({
                          title: `${effectiveSiteSettings.lyricsHeading} — คำแปลเนื้อเพลงทั้งหมด`,
                          items: arirangLyrics,
                        })
                      }
                      className="group inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neutral-200/90 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-200 cursor-pointer whitespace-nowrap"
                    >
                      <span>ดูทั้งหมด</span>
                      <CurvedArrow className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>

                <div
                  ref={arirangCarouselRef}
                  className="flex gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-3"
                >
                  {arirangLyrics.map((track, idx) => (
                    <motion.article
                      key={track.id}
                      initial={{ opacity: 0, y: 26, scale: 0.985 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.05 }}
                      transition={{
                        duration: 0.82,
                        delay: Math.min(idx * 0.1, 0.45),
                        ease: [0.19, 1, 0.22, 1],
                      }}
                      data-blog-card-id={track.id}
                      data-armed={armedId === track.id ? 'true' : 'false'}
                      onPointerDown={handlePointerDown}
                      onKeyDown={(e) => {
                        handleKeyDown();
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleActivate(track);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      onClick={() => handleActivate(track)}
                      className="group relative w-[280px] sm:w-[328px] lg:w-[344px] aspect-[3/3.9] shrink-0 snap-start rounded-[28px] overflow-hidden bg-[#18181B] ring-1 ring-black/[0.06] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                    >
                      <div className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                        <EditorialArtwork
                          image={track.image}
                          alt={track.title}
                          darkSurface
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent"
                      />
                      <div className="relative z-10 h-full flex flex-col justify-end p-6 space-y-2">
                        {liveEditActive && (
                          <div className="absolute top-3.5 right-3.5 z-20">
                            <AdminCardOverlay compact onEdit={() => openArticleQuickEditor(track)} />
                          </div>
                        )}
                        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
                          {track.category}
                        </span>
                        <h3 className="text-base sm:text-[18px] font-bold text-white leading-[1.42]">
                          <span className="cc-underline-link">{track.title}</span>
                        </h3>
                        <div className="text-[11px] text-white/75 tabular-nums pt-0.5">
                          {track.date}
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </section>
            )}

            {/* SECTION 3: WHITE EDITORIAL STORY SECTION WITH SCROLL-REACTIVE OVERLAPPING MARQUEE */}
            {liveEditActive && (
              <AdminSectionBar
                label="THE STORY & MARQUEE"
                visible={effectiveSiteSettings.showStorySection}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showStorySection: !effectiveSiteSettings.showStorySection,
                  })
                }
                onAddArticle={() => openNewArticleDrawer('THE STORY')}
                onEditExtra={() => setQuickSettingsTab('banner')}
                extraLabel="แก้ไข Marquee"
              />
            )}
            {effectiveSiteSettings.showStorySection && (
              <ScrollStoryMarqueeSection
                topText={effectiveSiteSettings.marqueeTopText}
                bottomText="ALWAYS FOR DICE"
                bottomRightPrefix={effectiveSiteSettings.marqueeBottomRightPrefix}
              >
              <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                  {/* Left Column: Large Featured Photo overlapping Marquee + 2 cards underneath */}
                  <div className="lg:col-span-6 space-y-5">
                    <motion.article
                      initial={{ opacity: 0, y: 28, scale: 0.985 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.06 }}
                      transition={{ duration: 0.9, ease: [0.19, 1, 0.22, 1] }}
                      data-blog-card-id={leadStory.id}
                      data-armed={armedId === leadStory.id ? 'true' : 'false'}
                      onPointerDown={handlePointerDown}
                      onKeyDown={(e) => {
                        handleKeyDown();
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleActivate(leadStory);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      onClick={() => handleActivate(leadStory)}
                      className="group relative aspect-[4/4.25] rounded-[32px] overflow-hidden bg-[#171226] ring-1 ring-black/[0.06] shadow-[0_18px_48px_rgba(17,17,17,0.1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                    >
                      <div className="absolute inset-0 transition-transform duration-900 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.03] group-data-[armed=true]:scale-[1.03]">
                        <EditorialArtwork image={leadStory.image} alt={leadStory.title} darkSurface />
                      </div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"
                      />
                      <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-9 space-y-3">
                        {liveEditActive && (
                          <div className="absolute top-5 right-5 z-20">
                            <AdminCardOverlay onEdit={() => openArticleQuickEditor(leadStory)} />
                          </div>
                        )}
                        <h2 className="text-xl sm:text-[26px] font-semibold text-white leading-[1.42] text-balance">
                          <span className="cc-underline-link">{leadStory.title}</span>
                        </h2>
                        <div className="flex items-center gap-2 text-xs text-white/80">
                          <span>{leadStory.author}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{leadStory.date}</span>
                        </div>
                      </div>
                    </motion.article>

                    <div className="grid grid-cols-2 gap-5">
                      {secondaryStories.map((story, idx) => (
                        <motion.article
                          key={story.id}
                          initial={{ opacity: 0, y: 24, scale: 0.985 }}
                          whileInView={{ opacity: 1, y: 0, scale: 1 }}
                          viewport={{ once: true, amount: 0.06 }}
                          transition={{
                            duration: 0.85,
                            delay: 0.14 + idx * 0.12,
                            ease: [0.19, 1, 0.22, 1],
                          }}
                          data-blog-card-id={story.id}
                          data-armed={armedId === story.id ? 'true' : 'false'}
                          onPointerDown={handlePointerDown}
                          onKeyDown={(e) => {
                            handleKeyDown();
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleActivate(story);
                            }
                          }}
                          tabIndex={0}
                          role="button"
                          onClick={() => handleActivate(story)}
                          className="group relative aspect-[4/3.5] rounded-[26px] overflow-hidden bg-[#18181B] ring-1 ring-black/[0.05] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                        >
                          <div className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                            <EditorialArtwork
                              image={story.image}
                              alt={story.title}
                              darkSurface
                            />
                          </div>
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent"
                          />
                          <div className="relative z-10 h-full flex flex-col justify-end p-5 space-y-1.5">
                            {liveEditActive && (
                              <div className="absolute top-3 right-3 z-20">
                                <AdminCardOverlay compact onEdit={() => openArticleQuickEditor(story)} />
                              </div>
                            )}
                            <h3 className="text-xs sm:text-[14px] font-semibold text-white leading-[1.45]">
                              <span className="cc-underline-link">{story.title}</span>
                            </h3>
                            <div className="text-[11px] text-white/75">{story.author}</div>
                          </div>
                        </motion.article>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Clean White Editorial List with Large Right Thumbnails */}
                  <div className="lg:col-span-6 lg:pt-12">
                    <div className="divide-y divide-neutral-200/90 border-b border-neutral-200/90">
                      {storyArchiveList.map((item, idx) => (
                        <motion.div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.05 }}
                          transition={{
                            duration: 0.72,
                            delay: 0.06 + idx * 0.08,
                            ease: [0.19, 1, 0.22, 1],
                          }}
                          data-blog-card-id={item.id}
                          data-armed={armedId === item.id ? 'true' : 'false'}
                          onPointerDown={handlePointerDown}
                          onKeyDown={(e) => {
                            handleKeyDown();
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleActivate(item);
                            }
                          }}
                          onClick={() => handleActivate(item)}
                          className="w-full text-left py-5 group flex items-center justify-between gap-5 cursor-pointer"
                        >
                          <div className="space-y-2 flex-1">
                            <h3 className="text-sm sm:text-[15.5px] font-medium text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors leading-[1.52]">
                              <span className="cc-underline-link">{item.title}</span>
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-neutral-500">
                              <span>{item.author}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{item.date}</span>
                            </div>
                          </div>

                          <div className="relative w-32 sm:w-44 aspect-[4/3] rounded-[20px] overflow-hidden bg-neutral-100 ring-1 ring-black/[0.05] shrink-0">
                            {liveEditActive && (
                              <div className="absolute top-2 right-2 z-20">
                                <AdminCardOverlay compact onEdit={() => openArticleQuickEditor(item)} />
                              </div>
                            )}
                            <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                              <EditorialArtwork
                                image={item.image}
                                alt={item.title}
                              />
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    <div className="pt-7 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          setArchiveModal({
                            title: 'THE STORY — Written by ARMY',
                            items: [...storyCards, ...storyArchiveList],
                          })
                        }
                        className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-200/90 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-200 cursor-pointer"
                      >
                        <span>อ่านเรื่องราวทั้งหมด</span>
                        <CurvedArrow className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollStoryMarqueeSection>
            )}

            {/* SECTION 4: THE CRITIC & INTERVIEW */}
            {liveEditActive && (
              <AdminSectionBar
                label="THE CRITIC & INTERVIEW"
                visible={effectiveSiteSettings.showCriticSection}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showCriticSection: !effectiveSiteSettings.showCriticSection,
                  })
                }
                onAddArticle={() => openNewArticleDrawer('THE CRITIC')}
              />
            )}
            {effectiveSiteSettings.showCriticSection && (
              <section
                id="critic"
                aria-label={effectiveSiteSettings.criticHeading}
                className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 border-t border-neutral-200/75"
              >
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.78, ease: [0.19, 1, 0.22, 1] }}
                  className="flex items-center justify-between gap-4 mb-7"
                >
                  <InlineTextEditor
                    as="h2"
                    value={effectiveSiteSettings.criticHeading}
                    editMode={liveEditActive}
                    maxLength={80}
                    onSave={(val) => saveInlineSetting({ criticHeading: val })}
                    className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setArchiveModal({
                        title: `${effectiveSiteSettings.criticHeading} — บทวิจารณ์และบทสัมภาษณ์`,
                        items: criticInterviewItems,
                      })
                    }
                    className="group inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neutral-200/90 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>ดูทั้งหมด</span>
                    <CurvedArrow className="w-3.5 h-3.5" />
                  </button>
                </motion.div>

              {/* Centered Tactile Rounded Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter Critic & Interview"
                className="flex items-center justify-center gap-2.5 mb-10"
              >
                {(['THE CRITIC', 'THE INTERVIEW'] as const).map((tab) => {
                  const active = criticTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCriticTab(tab)}
                      className={`px-5 py-2.5 rounded-full text-xs tracking-wide uppercase whitespace-nowrap shrink-0 active:scale-[0.97] transition-all duration-200 cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white font-semibold shadow-sm'
                          : 'bg-neutral-100/85 text-neutral-600 font-medium hover:bg-neutral-200/80 hover:text-[#111111]'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={criticTab}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
                >
              {/* Top 3-Column Feature Showcase */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
                {/* Left Side Card */}
                <motion.article
                  initial={{ opacity: 0, y: 24, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{ duration: 0.82, delay: 0.06, ease: [0.19, 1, 0.22, 1] }}
                  data-blog-card-id={criticDisplay.left.id}
                  data-armed={armedId === criticDisplay.left.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={(e) => {
                    handleKeyDown();
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleActivate(criticDisplay.left);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  onClick={() => handleActivate(criticDisplay.left)}
                  className="lg:col-span-3 group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[26px]"
                >
                  <div className="relative aspect-[4/3.2] w-full rounded-[26px] overflow-hidden bg-neutral-100 ring-1 ring-black/[0.05] mb-4">
                    {liveEditActive && (
                      <div className="absolute top-3 right-3 z-20">
                        <AdminCardOverlay compact onEdit={() => openArticleQuickEditor(criticDisplay.left)} />
                      </div>
                    )}
                    <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                      <EditorialArtwork
                        image={criticDisplay.left.image}
                        alt={criticDisplay.left.title}
                      />
                    </div>
                  </div>
                  <div className="px-1 space-y-2">
                    <h3 className="text-[15.5px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors leading-[1.48]">
                      <span className="cc-underline-link">{criticDisplay.left.title}</span>
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span>{criticDisplay.left.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{criticDisplay.left.date}</span>
                    </div>
                  </div>
                </motion.article>

                {/* Center Wide Feature Overlay Card */}
                <motion.article
                  initial={{ opacity: 0, y: 28, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{ duration: 0.9, delay: 0.16, ease: [0.19, 1, 0.22, 1] }}
                  data-blog-card-id={criticDisplay.center.id}
                  data-armed={armedId === criticDisplay.center.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={(e) => {
                    handleKeyDown();
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleActivate(criticDisplay.center);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  onClick={() => handleActivate(criticDisplay.center)}
                  className="lg:col-span-6 group relative min-h-[380px] sm:min-h-[470px] rounded-[32px] overflow-hidden bg-[#171226] ring-1 ring-black/[0.06] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <div className="absolute inset-0 transition-transform duration-900 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.03] group-data-[armed=true]:scale-[1.03]">
                    <EditorialArtwork
                      image={criticDisplay.center.image}
                      alt={criticDisplay.center.title}
                      darkSurface
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20"
                  />
                  <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-9 space-y-2.5">
                    {liveEditActive && (
                      <div className="absolute top-5 right-5 z-20">
                        <AdminCardOverlay onEdit={() => openArticleQuickEditor(criticDisplay.center)} />
                      </div>
                    )}
                    <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
                      {criticDisplay.center.category}
                    </div>
                    <h3 className="text-xl sm:text-[28px] font-bold text-white leading-[1.38] max-w-lg text-balance">
                      <span className="cc-underline-link">{criticDisplay.center.title}</span>
                    </h3>
                    <div className="text-xs text-white/80 tabular-nums">
                      {criticDisplay.center.author} · {criticDisplay.center.date}
                    </div>
                  </div>
                </motion.article>

                {/* Right Side Card */}
                <motion.article
                  initial={{ opacity: 0, y: 24, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{ duration: 0.82, delay: 0.26, ease: [0.19, 1, 0.22, 1] }}
                  data-blog-card-id={criticDisplay.right.id}
                  data-armed={armedId === criticDisplay.right.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={(e) => {
                    handleKeyDown();
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleActivate(criticDisplay.right);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  onClick={() => handleActivate(criticDisplay.right)}
                  className="lg:col-span-3 group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[26px]"
                >
                  <div className="relative aspect-[4/3.2] w-full rounded-[26px] overflow-hidden bg-neutral-100 ring-1 ring-black/[0.05] mb-4">
                    {liveEditActive && (
                      <div className="absolute top-3 right-3 z-20">
                        <AdminCardOverlay compact onEdit={() => openArticleQuickEditor(criticDisplay.right)} />
                      </div>
                    )}
                    <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                      <EditorialArtwork
                        image={criticDisplay.right.image}
                        alt={criticDisplay.right.title}
                      />
                    </div>
                  </div>
                  <div className="px-1 space-y-2">
                    <h3 className="text-[15.5px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors leading-[1.48]">
                      <span className="cc-underline-link">{criticDisplay.right.title}</span>
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span>{criticDisplay.right.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{criticDisplay.right.date}</span>
                    </div>
                  </div>
                </motion.article>
              </div>

              {/* Bottom 4-Column Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-10">
                {criticDisplay.bottomRow.map((item, idx) => (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 24, scale: 0.985 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.05 }}
                    transition={{
                      duration: 0.8,
                      delay: 0.08 + idx * 0.1,
                      ease: [0.19, 1, 0.22, 1],
                    }}
                    data-blog-card-id={item.id}
                    data-armed={armedId === item.id ? 'true' : 'false'}
                    onPointerDown={handlePointerDown}
                    onKeyDown={(e) => {
                      handleKeyDown();
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActivate(item);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    onClick={() => handleActivate(item)}
                    className="group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[26px]"
                  >
                    <div className="relative aspect-[4/3] w-full rounded-[26px] overflow-hidden bg-neutral-100 ring-1 ring-black/[0.05] mb-3.5">
                      {liveEditActive && (
                        <div className="absolute top-3 right-3 z-20">
                          <AdminCardOverlay compact onEdit={() => openArticleQuickEditor(item)} />
                        </div>
                      )}
                      <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                        <EditorialArtwork image={item.image} alt={item.title} />
                      </div>
                    </div>
                    <div className="space-y-2 flex-1 flex flex-col justify-between px-1">
                      <h3 className="text-[15.5px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors leading-[1.48]">
                        <span className="cc-underline-link">{item.title}</span>
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span>{item.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.date}</span>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
                </motion.div>
              </AnimatePresence>
              </section>
            )}

            {/* SECTION 5: ALL THINGS BTS */}
            {liveEditActive && (
              <AdminSectionBar
                label="ALL THINGS BTS"
                visible={effectiveSiteSettings.showAllThingsSection}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showAllThingsSection: !effectiveSiteSettings.showAllThingsSection,
                  })
                }
                onAddArticle={() => openNewArticleDrawer('HOW TO')}
              />
            )}
            {effectiveSiteSettings.showAllThingsSection && (
              <section
                id="all-things"
                aria-label={effectiveSiteSettings.allThingsHeading}
                className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 border-t border-neutral-200/75"
              >
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.78, ease: [0.19, 1, 0.22, 1] }}
                  className="flex items-center justify-between gap-4 mb-7"
                >
                  <InlineTextEditor
                    as="h2"
                    value={effectiveSiteSettings.allThingsHeading}
                    editMode={liveEditActive}
                    maxLength={80}
                    onSave={(val) => saveInlineSetting({ allThingsHeading: val })}
                    className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setArchiveModal({
                        title: `${effectiveSiteSettings.allThingsHeading} — คู่มือและบันทึกทั้งหมด`,
                        items: allThingsBtsItems,
                      })
                    }
                    className="group inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neutral-200/90 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>ดูทั้งหมด</span>
                    <CurvedArrow className="w-3.5 h-3.5" />
                  </button>
                </motion.div>

              {/* Centered Tactile Rounded Category Tabs */}
              <div
                role="tablist"
                aria-label="ALL THINGS BTS Categories"
                className="flex flex-wrap items-center justify-center gap-2.5 mb-10"
              >
                {ALL_THINGS_TABS.map((tab) => {
                  const active = allThingsTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setAllThingsTab(tab)}
                      className={`px-5 py-2.5 rounded-full text-xs tracking-wide uppercase whitespace-nowrap shrink-0 active:scale-[0.97] transition-all duration-200 cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white font-semibold shadow-sm'
                          : 'bg-neutral-100/85 text-neutral-600 font-medium hover:bg-neutral-200/80 hover:text-[#111111]'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>

              {/* 3-Card Asymmetric Grid */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={allThingsTab}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch"
                >
                {/* Left Card */}
                {allThingsDisplay[0] && (
                  <motion.article
                    initial={{ opacity: 0, y: 24, scale: 0.985 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.05 }}
                    transition={{ duration: 0.82, delay: 0.06, ease: [0.19, 1, 0.22, 1] }}
                    data-blog-card-id={allThingsDisplay[0].id}
                    data-armed={armedId === allThingsDisplay[0].id ? 'true' : 'false'}
                    onPointerDown={handlePointerDown}
                    onKeyDown={(e) => {
                      handleKeyDown();
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActivate(allThingsDisplay[0]);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    onClick={() => handleActivate(allThingsDisplay[0])}
                    className="lg:col-span-3 group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[26px]"
                  >
                    <div className="relative aspect-[4/3.2] w-full rounded-[26px] overflow-hidden bg-neutral-100 ring-1 ring-black/[0.05] mb-4">
                      {liveEditActive && (
                        <div className="absolute top-3 right-3 z-20">
                          <AdminCardOverlay compact onEdit={() => openArticleQuickEditor(allThingsDisplay[0])} />
                        </div>
                      )}
                      <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                        <EditorialArtwork
                          image={allThingsDisplay[0].image}
                          alt={allThingsDisplay[0].title}
                        />
                      </div>
                    </div>
                    <div className="px-1 space-y-2">
                      <h3 className="text-[15.5px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors leading-[1.48]">
                        <span className="cc-underline-link">{allThingsDisplay[0].title}</span>
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span>{allThingsDisplay[0].author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{allThingsDisplay[0].date}</span>
                      </div>
                    </div>
                  </motion.article>
                )}

                {/* Center Wide Feature Card */}
                {allThingsDisplay[1] && (
                  <motion.article
                    initial={{ opacity: 0, y: 28, scale: 0.985 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.05 }}
                    transition={{ duration: 0.9, delay: 0.16, ease: [0.19, 1, 0.22, 1] }}
                    data-blog-card-id={allThingsDisplay[1].id}
                    data-armed={armedId === allThingsDisplay[1].id ? 'true' : 'false'}
                    onPointerDown={handlePointerDown}
                    onKeyDown={(e) => {
                      handleKeyDown();
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActivate(allThingsDisplay[1]);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    onClick={() => handleActivate(allThingsDisplay[1])}
                    className="lg:col-span-6 group relative min-h-[380px] sm:min-h-[470px] rounded-[32px] overflow-hidden bg-[#171226] ring-1 ring-black/[0.06] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    <div className="absolute inset-0 transition-transform duration-900 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.03] group-data-[armed=true]:scale-[1.03]">
                      <EditorialArtwork
                        image={allThingsDisplay[1].image}
                        alt={allThingsDisplay[1].title}
                        darkSurface
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20"
                    />
                    <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-9 space-y-2.5">
                      {liveEditActive && (
                        <div className="absolute top-5 right-5 z-20">
                          <AdminCardOverlay onEdit={() => openArticleQuickEditor(allThingsDisplay[1])} />
                        </div>
                      )}
                      <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
                        {allThingsDisplay[1].category}
                      </div>
                      <h3 className="text-xl sm:text-[28px] font-bold text-white leading-[1.38] max-w-lg text-balance">
                        <span className="cc-underline-link">{allThingsDisplay[1].title}</span>
                      </h3>
                      <div className="text-xs text-white/80 tabular-nums">
                        {allThingsDisplay[1].author} · {allThingsDisplay[1].date}
                      </div>
                    </div>
                  </motion.article>
                )}

                {/* Right Card */}
                {allThingsDisplay[2] && (
                  <motion.article
                    initial={{ opacity: 0, y: 24, scale: 0.985 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.05 }}
                    transition={{ duration: 0.82, delay: 0.26, ease: [0.19, 1, 0.22, 1] }}
                    data-blog-card-id={allThingsDisplay[2].id}
                    data-armed={armedId === allThingsDisplay[2].id ? 'true' : 'false'}
                    onPointerDown={handlePointerDown}
                    onKeyDown={(e) => {
                      handleKeyDown();
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActivate(allThingsDisplay[2]);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    onClick={() => handleActivate(allThingsDisplay[2])}
                    className="lg:col-span-3 group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[26px]"
                  >
                    <div className="relative aspect-[4/3.2] w-full rounded-[26px] overflow-hidden bg-neutral-100 ring-1 ring-black/[0.05] mb-4">
                      {liveEditActive && (
                        <div className="absolute top-3 right-3 z-20">
                          <AdminCardOverlay compact onEdit={() => openArticleQuickEditor(allThingsDisplay[2])} />
                        </div>
                      )}
                      <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                        <EditorialArtwork
                          image={allThingsDisplay[2].image}
                          alt={allThingsDisplay[2].title}
                        />
                      </div>
                    </div>
                    <div className="px-1 space-y-2">
                      <h3 className="text-[15.5px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors leading-[1.48]">
                        <span className="cc-underline-link">{allThingsDisplay[2].title}</span>
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span>{allThingsDisplay[2].author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{allThingsDisplay[2].date}</span>
                      </div>
                    </div>
                  </motion.article>
                )}
                </motion.div>
              </AnimatePresence>
              </section>
            )}

            {/* SECTION 6: VERTICAL HAIRLINE + SCROLL-ILLUMINATED MANIFESTO QUOTE */}
            {liveEditActive && (
              <AdminSectionBar
                label="QUOTE หลัก"
                visible={effectiveSiteSettings.showManifestoQuote}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showManifestoQuote: !effectiveSiteSettings.showManifestoQuote,
                  })
                }
                onEditExtra={() => setQuickSettingsTab('banner')}
                extraLabel="แก้ไข Quote"
              />
            )}
            {effectiveSiteSettings.showManifestoQuote && (
              <ManifestoQuoteSection quote={effectiveSiteSettings.manifestoQuote} />
            )}

            {/* SECTION 7: SCROLL-EXPANDING FULL-VIEWPORT BOTTOM BANNER (BACKGROUND-FREE) */}
            {liveEditActive && (
              <AdminSectionBar
                label="แบนเนอร์ขยายเต็มจอด้านล่าง"
                visible={effectiveSiteSettings.showExpandingBanner}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showExpandingBanner: !effectiveSiteSettings.showExpandingBanner,
                  })
                }
                onEditExtra={() => setQuickSettingsTab('banner')}
                extraLabel="แก้ไขข้อความแบนเนอร์"
              />
            )}
            {effectiveSiteSettings.showExpandingBanner && (
              <ExpandingBottomBanner
                kicker={effectiveSiteSettings.bannerKicker}
                lineOne={effectiveSiteSettings.bannerLineOne}
                lineTwoPrefix={effectiveSiteSettings.bannerLineTwoPrefix}
                lineTwoAccent={effectiveSiteSettings.bannerLineTwoAccent}
              />
            )}
          </motion.main>
        )}
      </AnimatePresence>

      {/* FOOTER */}
      <footer className="bg-transparent border-t border-neutral-200/80">
        <div
          className={`max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-10 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-neutral-500 ${
            isAdmin ? 'pb-24 sm:pb-24' : ''
          }`}
        >
          <div>
            <InlineTextEditor
              as="span"
              value={effectiveSiteSettings.footerCopyright}
              editMode={liveEditActive}
              maxLength={140}
              onSave={(val) => saveInlineSetting({ footerCopyright: val })}
              className="text-xs text-neutral-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={() =>
                setArchiveModal({
                  title: 'คลังข้อมูลทั้งหมด — Archive Search',
                  items: allArchiveItems,
                })
              }
              className="hover:text-[#7C3AED] transition-colors cursor-pointer"
            >
              Archive Search
            </button>
            <button
              type="button"
              onClick={() => {
                if (isAdmin) {
                  setEditMode((prev) => !prev);
                } else {
                  setShowAdminAuthModal(true);
                }
              }}
              className={`transition-colors cursor-pointer ${
                liveEditActive
                  ? 'font-semibold text-[#7C3AED]'
                  : 'hover:text-[#7C3AED]'
              }`}
            >
              {isAdmin ? (liveEditActive ? 'Exit Edit Mode' : 'Edit Site') : 'Admin'}
            </button>
            {effectiveSiteSettings.socialXUrl && (
              <a
                href={effectiveSiteSettings.socialXUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#7C3AED] transition-colors"
              >
                X (Twitter)
              </a>
            )}
            {effectiveSiteSettings.socialFacebookUrl && (
              <a
                href={effectiveSiteSettings.socialFacebookUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#7C3AED] transition-colors"
              >
                Facebook
              </a>
            )}
            {effectiveSiteSettings.socialInstagramUrl && (
              <a
                href={effectiveSiteSettings.socialInstagramUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#7C3AED] transition-colors"
              >
                Instagram
              </a>
            )}
          </div>
        </div>
      </footer>

      {/* Interactive Utility Modal */}
      <ArchiveModal
        title={archiveModal?.title || ''}
        items={archiveModal?.items || []}
        isOpen={Boolean(archiveModal)}
        onClose={() => setArchiveModal(null)}
        onSelectEntry={navigateToArticle}
      />

      {/* Live On-Page Admin Floating Bar & Drawers (visible ONLY when signed in with Admin role) */}
      {isAdmin && user && (
        <AdminFloatingBar
          user={user}
          editMode={editMode}
          onToggleEditMode={() => setEditMode((prev) => !prev)}
          onAddArticle={() => openNewArticleDrawer('THE LATEST')}
          onOpenSettings={() => setQuickSettingsTab('nav')}
          onOpenDashboard={navigateToAdmin}
          onSignOut={() => signOutAdmin()}
        />
      )}

      <QuickArticleDrawer
        article={quickEditArticle}
        user={user}
        onClose={() => setQuickEditArticle(null)}
        onSaved={async (saved) => {
          await refreshCmsData();
          if (selectedEntry && selectedEntry.id === saved.id) {
            setSelectedEntry(saved);
          }
        }}
        onDeleted={async () => {
          await refreshCmsData();
        }}
        onPreview={navigateToArticle}
        onDraftChange={setLivePreviewArticle}
      />

      <QuickSiteAndRolesDrawer
        isOpen={quickSettingsTab !== null}
        initialTab={quickSettingsTab || 'nav'}
        user={user}
        siteSettings={siteSettings}
        onClose={() => setQuickSettingsTab(null)}
        onSiteSettingsSaved={setSiteSettings}
        onOpenFullDashboard={navigateToAdmin}
        onDraftChange={setLivePreviewSettings}
      />

      <QuickAdminAuthModal
        isOpen={showAdminAuthModal}
        user={user}
        isAdmin={isAdmin}
        checkingAdmin={checkingAdmin}
        onClose={() => setShowAdminAuthModal(false)}
        onOpenFullDashboard={navigateToAdmin}
      />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
