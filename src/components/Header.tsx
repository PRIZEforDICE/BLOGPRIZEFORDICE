import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, Pencil, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface HeaderProps {
  onNavigateHome: () => void;
  onNavigateLatest: () => void;
  onNavigateDiscography: () => void;
  onNavigateCritic: () => void;
  onOpenArchive: () => void;
  isSubView?: boolean;
  isLatestView?: boolean;
  isDiscographyView?: boolean;
  isCriticView?: boolean;
  navStoryLabel?: string;
  socialXUrl?: string;
  socialFacebookUrl?: string;
  socialInstagramUrl?: string;
  editMode?: boolean;
  onEditHeaderSettings?: () => void;
}

const CONTENT_TAGS = new Set([
  'IMG',
  'VIDEO',
  'CANVAS',
  'ARTICLE',
  'BLOCKQUOTE',
  'H1',
  'H2',
  'H3',
  'H4',
  'P',
  'A',
  'BUTTON',
  'INPUT',
  'FIGURE',
  'LI',
  'TABLE',
  'HR',
]);

function isNonWhiteOpaqueBg(bg: string): boolean {
  if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return false;
  const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return false;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] !== undefined ? Number(match[4]) : 1;
  if (a < 0.05) return false;
  return r < 248 || g < 248 || b < 248;
}

function hasDirectText(el: Element): boolean {
  for (let i = 0; i < el.childNodes.length; i += 1) {
    const node = el.childNodes[i];
    if (node.nodeType === Node.TEXT_NODE && node.textContent && node.textContent.trim().length > 0) {
      return true;
    }
  }
  return false;
}

export const Header: React.FC<HeaderProps> = ({
  onNavigateHome,
  onNavigateLatest,
  onNavigateDiscography,
  onNavigateCritic,
  onOpenArchive,
  isSubView = false,
  isLatestView = false,
  isDiscographyView = false,
  isCriticView = false,
  navStoryLabel = 'THE LATEST',
  socialXUrl = 'https://x.com/DICE_SONRAY',
  socialFacebookUrl = 'https://www.facebook.com/DICE.SONRAY',
  socialInstagramUrl = 'https://www.instagram.com/dice.sonray/',
  editMode = false,
  onEditHeaderSettings,
}) => {
  const [isOverContent, setIsOverContent] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const checkOverlap = useCallback(() => {
    const bar = barRef.current;
    const header = headerRef.current;
    if (!bar || !header) return;

    const rect = bar.getBoundingClientRect();
    const sampleXs = [0.1, 0.24, 0.38, 0.5, 0.62, 0.76, 0.9].map(
      (ratio) => rect.left + rect.width * ratio
    );
    const sampleYs = [
      Math.max(2, rect.top + rect.height * 0.4),
      Math.max(2, rect.bottom - 5),
    ];

    let overlapping = false;

    outer: for (const y of sampleYs) {
      for (const x of sampleXs) {
        const stack = document.elementsFromPoint(x, y);
        for (const el of stack) {
          if (header.contains(el)) continue;
          const tag = el.tagName;
          if (tag === 'HTML' || tag === 'BODY' || tag === 'MAIN') continue;
          if (el.id === 'root') continue;

          if (CONTENT_TAGS.has(tag)) {
            overlapping = true;
            break outer;
          }

          if (tag === 'SVG' || tag === 'svg') {
            const svgRect = el.getBoundingClientRect();
            if (svgRect.height > 18 && svgRect.width > 18) {
              overlapping = true;
              break outer;
            }
          }

          if (tag === 'SPAN' && hasDirectText(el)) {
            overlapping = true;
            break outer;
          }

          if (isNonWhiteOpaqueBg(window.getComputedStyle(el).backgroundColor)) {
            overlapping = true;
            break outer;
          }
        }
      }
    }

    setIsOverContent(overlapping);
  }, []);

  useEffect(() => {
    const scheduleCheck = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        checkOverlap();
      });
    };

    scheduleCheck();
    const t1 = window.setTimeout(checkOverlap, 320);
    const t2 = window.setTimeout(checkOverlap, 1200);

    window.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('resize', scheduleCheck, { passive: true });

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('scroll', scheduleCheck);
      window.removeEventListener('resize', scheduleCheck);
    };
  }, [checkOverlap, isSubView, isLatestView, isDiscographyView, isCriticView]);

  const handleLatestClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigateLatest();
  };

  const handleDiscographyClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigateDiscography();
  };

  const handleCriticClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigateCritic();
  };

  const navItemClass =
    'group relative inline-flex items-center px-3 xl:px-3.5 py-1.5 rounded-[8px] text-[12px] xl:text-[13px] font-medium tracking-wide uppercase text-[#18181B] hover:text-[#111111] transition-colors duration-500 whitespace-nowrap shrink-0 cursor-pointer';

  const renderNavUnderline = (active = false) => (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute left-3 right-3 bottom-0.5 h-[1.5px] rounded-full bg-[#111111] transition-all duration-700 ease-[cubic-bezier(0.12,1,0.24,1)] origin-left ${
        active
          ? 'scale-x-100 opacity-100'
          : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100'
      }`}
    />
  );

  const frosted = isOverContent || mobileMenuOpen;

  return (
    <header
      ref={headerRef}
      id="top"
      className="fixed top-2.5 sm:top-3 inset-x-0 z-50 w-full px-3 sm:px-5 lg:px-6 xl:px-7 pointer-events-none"
    >
      <motion.div
        ref={barRef}
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.55, ease: [0.12, 1, 0.24, 1] }}
        className={`pointer-events-auto w-full rounded-[14px] border transition-[background-color,border-color,box-shadow] duration-1000 ease-[cubic-bezier(0.12,1,0.24,1)] px-3.5 sm:px-5 lg:px-6 h-14 sm:h-[60px] flex items-center justify-between gap-4 ${
          frosted
            ? 'bg-white/70 backdrop-blur-xl backdrop-saturate-150 border-black/[0.08] shadow-[0_8px_28px_rgba(17,17,17,0.06)]'
            : 'bg-white/80 backdrop-blur-md border-transparent shadow-none'
        }`}
      >
        {/* Left: Brand Logo + Navigation Links */}
        <div className="flex items-center gap-4 lg:gap-6 xl:gap-9 min-w-0">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              onNavigateHome();
            }}
            aria-label="PRIZE FOR DICE"
            className="inline-flex items-center shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[6px] overflow-hidden h-10 sm:h-11 w-[112px] sm:w-[126px] transition-opacity duration-400 hover:opacity-75"
          >
            <img
              src="/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png"
              alt="PRIZE FOR DICE"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center scale-[1.1]"
            />
          </a>

          <nav aria-label="Main Menu" className="hidden lg:flex items-center gap-1 xl:gap-2">
            <a
              href="/the-latest"
              onClick={handleLatestClick}
              aria-current={isLatestView ? 'page' : undefined}
              className={`${navItemClass} ${
                isLatestView ? 'bg-black/[0.08] font-semibold text-[#111111]' : ''
              }`}
            >
              {!isLatestView && renderNavUnderline(false)}
              <span className="relative z-10">{navStoryLabel}</span>
            </a>
            <a
              href="/discography"
              onClick={handleDiscographyClick}
              aria-current={isDiscographyView ? 'page' : undefined}
              className={`${navItemClass} ${
                isDiscographyView ? 'bg-black/[0.08] font-semibold text-[#111111]' : ''
              }`}
            >
              {!isDiscographyView && renderNavUnderline(false)}
              <span className="relative z-10">DISCOGRAPHY &amp; LYRICS</span>
            </a>
            <a
              href="/the-critic-and-interview"
              onClick={handleCriticClick}
              aria-current={isCriticView ? 'page' : undefined}
              className={`${navItemClass} ${
                isCriticView ? 'bg-black/[0.08] font-semibold text-[#111111]' : ''
              }`}
            >
              {!isCriticView && renderNavUnderline(false)}
              <span className="relative z-10">THE CRITIC &amp; INTERVIEW</span>
            </a>
          </nav>
        </div>

        {/* Right: Minimal Social Icons + Search Trigger */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-0.5 text-[#18181B]">
            {socialXUrl && (
              <a
                href={socialXUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="X (Twitter)"
                className="w-9 h-9 inline-flex items-center justify-center rounded-[6px] hover:bg-black/[0.05] hover:text-[#111111] transition-colors duration-300"
              >
                <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            )}
            {socialFacebookUrl && (
              <a
                href={socialFacebookUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 inline-flex items-center justify-center rounded-[6px] hover:bg-black/[0.05] hover:text-[#111111] transition-colors duration-300"
              >
                <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="currentColor" aria-hidden="true">
                  <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12c-.29-.04-1.3-.12-2.47-.12-2.45 0-4.12 1.49-4.12 4.24v2.36H7.43v3.2h2.77V22h3.3z" />
                </svg>
              </a>
            )}
            {socialInstagramUrl && (
              <a
                href={socialInstagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 inline-flex items-center justify-center rounded-[6px] hover:bg-black/[0.05] hover:text-[#111111] transition-colors duration-300"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-[15px] h-[15px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenArchive();
            }}
            aria-label="ค้นหาบทความ"
            className={`w-9 h-9 inline-flex items-center justify-center rounded-[6px] text-[#18181B] hover:bg-black/[0.06] hover:text-[#111111] active:scale-[0.96] transition-all duration-300 cursor-pointer ${
              frosted ? 'border border-black/[0.08] bg-white/50' : 'border border-transparent'
            }`}
          >
            <Search className="w-[16px] h-[16px]" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
            aria-expanded={mobileMenuOpen}
            className={`lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-[6px] text-[#18181B] hover:bg-black/[0.06] hover:text-[#111111] active:scale-[0.96] transition-all duration-300 cursor-pointer ${
              frosted ? 'border border-black/[0.08] bg-white/50' : 'border border-transparent'
            }`}
          >
            {mobileMenuOpen ? (
              <X className="w-[17px] h-[17px]" />
            ) : (
              <Menu className="w-[17px] h-[17px]" />
            )}
          </button>

          {editMode && onEditHeaderSettings && (
            <button
              type="button"
              onClick={onEditHeaderSettings}
              aria-label="แก้ไขเมนูและโซเชียลบนแถบด้านบน"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-[#111111] text-white text-[11px] font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all duration-300 cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              <span className="hidden md:inline">แก้ไขเมนู</span>
            </button>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            key="mobile-menu-panel"
            aria-label="Mobile Menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.65, ease: [0.12, 1, 0.24, 1] }}
            className="lg:hidden pointer-events-auto w-full mt-2 rounded-[14px] bg-white/82 backdrop-blur-xl backdrop-saturate-150 border border-black/[0.08] shadow-[0_14px_36px_rgba(17,17,17,0.09)] p-2.5 flex flex-col gap-1"
          >
            <a
              href="/the-latest"
              onClick={handleLatestClick}
              aria-current={isLatestView ? 'page' : undefined}
              className={`px-4 py-3 rounded-[8px] text-sm uppercase tracking-wide transition-colors duration-300 ${
                isLatestView
                  ? 'bg-black/[0.08] font-semibold text-[#111111]'
                  : 'font-medium text-[#18181B] hover:bg-black/[0.05]'
              }`}
            >
              {navStoryLabel}
            </a>
            <a
              href="/discography"
              onClick={handleDiscographyClick}
              aria-current={isDiscographyView ? 'page' : undefined}
              className={`px-4 py-3 rounded-[8px] text-sm uppercase tracking-wide transition-colors duration-300 ${
                isDiscographyView
                  ? 'bg-black/[0.08] font-semibold text-[#111111]'
                  : 'font-medium text-[#18181B] hover:bg-black/[0.05]'
              }`}
            >
              DISCOGRAPHY &amp; LYRICS
            </a>
            <a
              href="/the-critic-and-interview"
              onClick={handleCriticClick}
              aria-current={isCriticView ? 'page' : undefined}
              className={`px-4 py-3 rounded-[8px] text-sm uppercase tracking-wide transition-colors duration-300 ${
                isCriticView
                  ? 'bg-black/[0.08] font-semibold text-[#111111]'
                  : 'font-medium text-[#18181B] hover:bg-black/[0.05]'
              }`}
            >
              THE CRITIC &amp; INTERVIEW
            </a>
            {(socialXUrl || socialFacebookUrl || socialInstagramUrl) && (
              <div className="sm:hidden flex items-center gap-4 px-4 pt-2.5 pb-1.5 mt-1 border-t border-black/[0.07] text-xs text-neutral-600">
                {socialXUrl && (
                  <a href={socialXUrl} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
                    X (Twitter)
                  </a>
                )}
                {socialFacebookUrl && (
                  <a href={socialFacebookUrl} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
                    Facebook
                  </a>
                )}
                {socialInstagramUrl && (
                  <a href={socialInstagramUrl} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
                    Instagram
                  </a>
                )}
              </div>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
