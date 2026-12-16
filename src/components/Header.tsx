import React, { useEffect, useRef, useState } from 'react';
import { Pencil, Search } from 'lucide-react';
import { motion } from 'motion/react';

interface HeaderProps {
  onNavigateHome: () => void;
  onOpenArchive: () => void;
  isArticleView?: boolean;
  navStoryLabel?: string;
  socialXUrl?: string;
  socialFacebookUrl?: string;
  socialInstagramUrl?: string;
  editMode?: boolean;
  onEditHeaderSettings?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onNavigateHome,
  onOpenArchive,
  isArticleView = false,
  navStoryLabel = 'THE STORY',
  socialXUrl = 'https://x.com/_candyclover',
  socialFacebookUrl = 'https://www.facebook.com/bts.candyclover',
  socialInstagramUrl = 'https://www.instagram.com/_candyclover/',
  editMode = false,
  onEditHeaderSettings,
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY.current;

      setIsScrolled(currentY > 24);

      if (currentY < 56) {
        setIsVisible(true);
      } else if (delta > 5 && currentY > 88) {
        setIsVisible(false);
      } else if (delta < -5) {
        setIsVisible(true);
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleStoryClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isArticleView) {
      onNavigateHome();
      setTimeout(() => {
        document.getElementById('story')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      document.getElementById('story')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navItemClass =
    'group relative inline-flex items-center px-3.5 py-1.5 rounded-full text-[13px] font-medium tracking-wide text-[#18181B] hover:text-[#111111] transition-colors duration-300 whitespace-nowrap shrink-0 cursor-pointer';

  const navHoverDecor = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-3.5 right-3.5 bottom-0.5 h-[1.5px] rounded-full bg-[#111111] scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100 transition-all duration-400 ease-[cubic-bezier(0.19,1,0.22,1)] origin-left"
    />
  );

  return (
    <header
      id="top"
      className={`fixed top-3 sm:top-4 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.19,1,0.22,1)] ${
        isVisible ? 'translate-y-0 opacity-100' : '-translate-y-[145%] opacity-0'
      }`}
    >
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, ease: [0.19, 1, 0.22, 1] }}
        className={`pointer-events-auto max-w-[1280px] mx-auto rounded-full backdrop-blur-xl border transition-all duration-300 px-4 sm:px-7 h-14 sm:h-[62px] flex items-center justify-between gap-4 ${
          isScrolled
            ? 'bg-white/88 border-neutral-200/90 shadow-[0_10px_32px_rgba(17,17,17,0.07)]'
            : 'bg-white/80 border-neutral-200/70 shadow-[0_6px_24px_rgba(17,17,17,0.05)]'
        }`}
      >
        {/* Left: Brand Logo + Story Link */}
        <div className="flex items-center gap-4 sm:gap-7 min-w-0">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            aria-label="PRIZE FOR DICE"
            className="inline-flex items-center shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-full overflow-hidden h-10 sm:h-11 w-[112px] sm:w-[126px] transition-opacity duration-300 hover:opacity-80"
          >
            <img
              src="/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png"
              alt="PRIZE FOR DICE"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center scale-[1.1]"
            />
          </a>

          <nav aria-label="Main Menu" className="flex items-center">
            <a href="#story" onClick={handleStoryClick} className={navItemClass}>
              {navHoverDecor}
              <span className="relative z-10">{navStoryLabel}</span>
            </a>
          </nav>
        </div>

        {/* Right: Minimal Social Icons + Search Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1 text-[#18181B]">
            {socialXUrl && (
              <a
                href={socialXUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="X (Twitter)"
                className="w-9 h-9 inline-flex items-center justify-center rounded-full hover:bg-neutral-100 hover:text-[#111111] transition-colors duration-200"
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
                className="w-9 h-9 inline-flex items-center justify-center rounded-full hover:bg-neutral-100 hover:text-[#111111] transition-colors duration-200"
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
                className="w-9 h-9 inline-flex items-center justify-center rounded-full hover:bg-neutral-100 hover:text-[#111111] transition-colors duration-200"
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
            onClick={onOpenArchive}
            aria-label="ค้นหาบทความ"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-neutral-200/80 bg-white/70 text-[#18181B] hover:border-[#111111] hover:bg-[#111111] hover:text-white active:scale-[0.96] transition-all duration-200 cursor-pointer"
          >
            <Search className="w-[15px] h-[15px]" />
          </button>

          {editMode && onEditHeaderSettings && (
            <button
              type="button"
              onClick={onEditHeaderSettings}
              aria-label="แก้ไขเมนูและโซเชียลบนแถบด้านบน"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111111] text-white text-[11px] font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              <span className="hidden md:inline">แก้ไขเมนู</span>
            </button>
          )}
        </div>
      </motion.div>
    </header>
  );
};
