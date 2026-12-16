import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Pencil, Share2 } from 'lucide-react';
import { motion } from 'motion/react';
import { EditorialEntry } from '../data/candycloverData';
import { EditorialArtwork } from './EditorialArtwork';
import { useTouchBlogSelect } from '../hooks/useTouchBlogSelect';
import { renderRichBodyBlocks } from '../utils/richText';

interface ArticlePageProps {
  entry: EditorialEntry;
  relatedEntries: EditorialEntry[];
  defaultPhotoCredit?: string;
  isAdmin?: boolean;
  onEditArticle?: (entry: EditorialEntry) => void;
  onBack: () => void;
  onSelectEntry: (entry: EditorialEntry) => void;
}

export const ArticlePage: React.FC<ArticlePageProps> = ({
  entry,
  relatedEntries,
  defaultPhotoCredit = 'Cr. Unkown',
  isAdmin = false,
  onEditArticle,
  onBack,
  onSelectEntry,
}) => {
  const [scrollY, setScrollY] = useState(0);
  const [copied, setCopied] = useState(false);
  const [heroLoaded, setHeroLoaded] = useState(false);
  const heroImgRef = React.useRef<HTMLImageElement | null>(null);
  const { armedId, handlePointerDown, handleKeyDown, handleActivate } =
    useTouchBlogSelect(onSelectEntry);

  useEffect(() => {
    setScrollY(window.scrollY);
    if (heroImgRef.current?.complete && heroImgRef.current.naturalWidth > 0) {
      setHeroLoaded(true);
    } else {
      setHeroLoaded(false);
    }

    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [entry.id]);

  // Fade hero headline, author & scroll indicator out as user scrolls down
  const fadeProgress = Math.min(1, Math.max(0, scrollY / 360));
  const titleOpacity = Math.max(0, 1 - fadeProgress * 1.18);
  const titleTranslateY = -fadeProgress * 32;
  const bgScale = 1 + fadeProgress * 0.05;

  const heroImage =
    entry.image ||
    entry.inlineImage ||
    '/src/assets/images/story_editorial_portrait_1797353476552.jpg';

  const bodyImage = entry.inlineImage || entry.image;

  const handleShare = () => {
    const shareUrl = window.location.href;
    navigator.clipboard?.writeText(`${entry.title} — PRIZE FOR DICE (${shareUrl})`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className="bg-white text-[#111111]">
      {/* FULLSCREEN HERO BANNER */}
      <section className="relative min-h-[100svh] w-full overflow-hidden flex flex-col items-center justify-center bg-[#121016]">
        {/* Fullscreen Hero Photography Layer with Measured Editorial Contrast Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 transition-transform duration-100 ease-out"
          style={{ transform: `scale(${bgScale})` }}
        >
          <img
            ref={heroImgRef}
            src={heroImage}
            alt={entry.title}
            referrerPolicy="no-referrer"
            onLoad={() => setHeroLoaded(true)}
            className={`w-full h-full object-cover object-center transition-all duration-1000 ease-[cubic-bezier(0.19,1,0.22,1)] ${
              heroLoaded ? 'opacity-85 scale-100' : 'opacity-0 scale-105'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/82" />
        </div>

        {/* Centered Title Block (graceful staggered entrance + fades cleanly on scroll) */}
        <div
          className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 pt-20 pb-12 text-center flex flex-col items-center gap-5 will-change-transform"
          style={{
            opacity: titleOpacity,
            transform: `translate3d(0, ${titleTranslateY}px, 0)`,
            pointerEvents: titleOpacity < 0.08 ? 'none' : 'auto',
          }}
        >
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.19, 1, 0.22, 1] }}
            className="text-xs font-medium tracking-[0.2em] uppercase text-white/80"
          >
            {entry.category}
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.16, ease: [0.19, 1, 0.22, 1] }}
            className="text-2xl sm:text-4xl lg:text-[44px] font-bold text-white leading-[1.3] max-w-3xl text-balance drop-shadow-[0_2px_20px_rgba(0,0,0,0.45)]"
          >
            {entry.title}
          </motion.h1>

          {/* Clean Unboxed Editorial Byline */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.78, delay: 0.26, ease: [0.19, 1, 0.22, 1] }}
            className="flex flex-wrap items-center justify-center gap-2 text-xs text-white/85 pt-2"
          >
            <span className="font-medium text-white">{entry.author}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{entry.date}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.readTime}</span>
          </motion.div>
        </div>

        {/* Bottom-center animated scroll indicator */}
        <button
          type="button"
          onClick={() =>
            document.getElementById('article-body')?.scrollIntoView({ behavior: 'smooth' })
          }
          aria-label="เลื่อนลงเพื่ออ่านเนื้อหา"
          className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 w-6 h-10 rounded-full border border-white/75 flex justify-center pt-2 hover:border-white transition-colors cursor-pointer"
          style={{
            opacity: titleOpacity,
            pointerEvents: titleOpacity < 0.08 ? 'none' : 'auto',
          }}
        >
          <span className="w-1 h-2 rounded-full bg-white animate-bounce" />
        </button>

        {/* Bottom-left rounded editorial back control */}
        <button
          type="button"
          onClick={onBack}
          className="group absolute bottom-6 left-4 sm:left-8 z-20 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-black/50 backdrop-blur-md hover:bg-black/80 border border-white/25 text-xs font-medium text-white active:scale-[0.97] transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
          <span>กลับหน้าหลัก</span>
        </button>

        {isAdmin && onEditArticle && (
          <button
            type="button"
            onClick={() => onEditArticle(entry)}
            className="absolute bottom-6 right-4 sm:right-8 z-20 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#111111]/90 hover:bg-[#7C3AED] border border-white/20 text-white text-xs font-medium shadow-lg active:scale-[0.97] transition-all cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>แก้ไขบทความนี้</span>
          </button>
        )}

        {/* Bottom-right circular share button */}
        <button
          type="button"
          onClick={handleShare}
          aria-label="แชร์บทความ"
          className="fixed bottom-6 right-5 sm:right-8 z-40 inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#111111] hover:bg-[#7C3AED] text-white border border-white/15 shadow-lg active:scale-[0.95] transition-all cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
        </button>
      </section>

      {/* ARTICLE EDITORIAL BODY */}
      <section id="article-body" className="bg-white py-14 sm:py-20">
        <div className="max-w-[760px] mx-auto px-5 sm:px-8 space-y-6">
          {/* Bold Lead Heading */}
          <motion.h2
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="text-xl sm:text-[26px] font-bold text-[#111111] leading-[1.42] tracking-tight text-balance"
          >
            {entry.leadHeading || entry.excerpt}
          </motion.h2>

          {/* First 2 Body Paragraphs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5 text-[15px] sm:text-base text-[#27272A] leading-[1.88]"
          >
            {renderRichBodyBlocks(entry.body.slice(0, 2))}
          </motion.div>

          {/* Bilingual Lyrics Block (if applicable) */}
          {(entry.originalLyrics || entry.thaiLyrics) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 py-3">
              {entry.originalLyrics && (
                <div className="p-5 rounded-lg bg-[#FAF8FF] border border-purple-100 space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Original Lyrics
                  </div>
                  {entry.originalLyrics.map((block, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="text-xs text-[#7C3AED] font-semibold">{block.label}</div>
                      {block.lines.map((line, lIdx) => (
                        <p key={lIdx} className="text-sm text-neutral-800 leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {entry.thaiLyrics && (
                <div className="p-5 rounded-lg bg-[#FAF8FF] border border-purple-100 space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    คำแปลภาษาไทย (PRIZE FOR DICE)
                  </div>
                  {entry.thaiLyrics.map((block, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="text-xs text-[#7C3AED] font-semibold">{block.label}</div>
                      {block.lines.map((line, lIdx) => (
                        <p key={lIdx} className="text-sm text-[#111111] leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Centered Mid-Article Photo + Muted Caption */}
          {bodyImage && (
            <motion.figure
              initial={{ opacity: 0, y: 24, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.85, ease: [0.19, 1, 0.22, 1] }}
              className="my-10 space-y-3"
            >
              <div className="w-full aspect-[4/3] sm:aspect-[16/11] rounded-[28px] overflow-hidden bg-[#F4F4F5] ring-1 ring-black/[0.06]">
                <EditorialArtwork
                  image={bodyImage}
                  alt={entry.inlineCaption || entry.title}
                />
              </div>
              <figcaption className="text-xs text-neutral-500 text-center">
                {entry.inlineCaption || defaultPhotoCredit}
              </figcaption>
            </motion.figure>
          )}

          {/* Remaining Body Paragraphs */}
          {entry.body.length > 2 && (
            <div className="space-y-5 text-[15px] sm:text-base text-[#27272A] leading-[1.88]">
              {renderRichBodyBlocks(entry.body.slice(2))}
            </div>
          )}

          {/* Flat Editorial ICYMI Callout Boxes matching reference article */}
          {entry.callouts?.map((callout, idx) => (
            <div
              key={idx}
              className="my-7 bg-[#F5F2FA] px-5 sm:px-7 py-5 space-y-3"
            >
              <div className="text-sm sm:text-[15px] font-semibold text-[#111111] text-center underline decoration-neutral-400 underline-offset-4">
                {callout.title}
              </div>
              <p className="text-sm sm:text-[15px] text-[#3F3F46] leading-[1.8]">
                {callout.body}
              </p>
            </div>
          ))}

          {/* Plain Editorial Bullet List matching reference */}
          {entry.bulletHighlights && entry.bulletHighlights.length > 0 && (
            <ul className="my-6 space-y-3 pl-5 list-disc marker:text-[#111111] text-[15px] sm:text-base text-[#27272A] leading-[1.85]">
              {entry.bulletHighlights.map((item, idx) => (
                <li key={idx}>
                  <span className="font-semibold text-[#111111] underline decoration-neutral-400 underline-offset-2">
                    {item.bold}
                  </span>{' '}
                  {item.text}
                </li>
              ))}
            </ul>
          )}

          {/* Rounded Tactile Back & Share Controls */}
          <div className="pt-8 mt-10 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBack}
              className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-neutral-200 hover:border-[#111111] hover:bg-neutral-50 text-xs font-medium text-[#111111] active:scale-[0.97] transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              <span>กลับไปหน้าหลัก</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] hover:bg-[#7C3AED] text-xs font-medium text-white active:scale-[0.97] transition-all cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'คัดลอกลิงก์แล้ว' : 'แชร์บทความนี้'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* RELATED STORIES STRIP */}
      {relatedEntries.length > 0 && (
        <section className="bg-[#FAFAFA] border-t border-neutral-200 py-14 sm:py-18">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-7">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-tight text-[#111111]">
                อ่านเรื่องราวถัดไป
              </h3>
              <button
                type="button"
                onClick={onBack}
                className="group inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neutral-200 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all cursor-pointer"
              >
                <span>ดูเรื่องราวทั้งหมด</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedEntries.slice(0, 3).map((rel, idx) => (
                <motion.button
                  key={rel.id}
                  type="button"
                  initial={{ opacity: 0, y: 24, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{
                    duration: 0.8,
                    delay: idx * 0.1,
                    ease: [0.19, 1, 0.22, 1],
                  }}
                  data-blog-card-id={rel.id}
                  data-armed={armedId === rel.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={handleKeyDown}
                  onClick={() => handleActivate(rel)}
                  className="group text-left bg-white rounded-[26px] overflow-hidden border border-neutral-200/80 hover:border-neutral-400 data-[armed=true]:border-neutral-400 transition-colors cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                    <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04] group-data-[armed=true]:scale-[1.04]">
                      <EditorialArtwork
                        image={rel.image}
                        alt={rel.title}
                      />
                    </div>
                  </div>
                  <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                        {rel.category}
                      </div>
                      <h4 className="text-[15px] font-semibold text-[#111111] leading-[1.48]">
                        <span className="cc-underline-link">{rel.title}</span>
                      </h4>
                    </div>
                    <div className="text-[11px] text-neutral-500 pt-1">
                      {rel.author} · {rel.date}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
};
