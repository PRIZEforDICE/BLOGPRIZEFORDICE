import React, { useMemo, useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

interface ManifestoQuoteSectionProps {
  quote?: string;
}

interface QuoteTokenProps {
  text: string;
  index: number;
  total: number;
  scrollYProgress: ReturnType<typeof useScroll>['scrollYProgress'];
}

const QuoteToken: React.FC<QuoteTokenProps> = ({
  text,
  index,
  total,
  scrollYProgress,
}) => {
  // Keep initial tokens crisp dark early, then illuminate remaining words smoothly on scroll
  const initialLitCount = Math.max(2, Math.floor(total * 0.25));
  const isInitiallyLit = index < initialLitCount;

  const progressStart = isInitiallyLit
    ? 0
    : 0.12 + ((index - initialLitCount) / Math.max(1, total - initialLitCount)) * 0.48;
  const progressEnd = Math.min(0.82, progressStart + 0.18);

  const color = useTransform(
    scrollYProgress,
    [0, progressStart, progressEnd],
    isInitiallyLit
      ? ['#111111', '#111111', '#111111']
      : ['#D4D4D8', '#D4D4D8', '#111111']
  );

  return (
    <motion.span style={{ color }} className="transition-colors duration-150">
      {text}
    </motion.span>
  );
};

export const ManifestoQuoteSection: React.FC<ManifestoQuoteSectionProps> = ({
  quote = '“เพราะเราไม่มีช้อยส์ไม่สำเร็จ เราต้องสำเร็จให้ได้สักทาง”',
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 85%', 'center 42%'],
  });

  const tokens = useMemo(() => {
    try {
      const SegmenterCtor = (Intl as unknown as {
        Segmenter?: new (
          locale: string,
          opts: { granularity: 'word' | 'grapheme' }
        ) => { segment: (input: string) => Iterable<{ segment: string }> };
      }).Segmenter;

      if (SegmenterCtor) {
        const segmenter = new SegmenterCtor('th', { granularity: 'word' });
        const segs = Array.from(segmenter.segment(quote), (s) => s.segment);
        if (segs.length > 0) return segs;
      }
    } catch {
      // Fallback to whitespace / phrase splitting
    }
    return quote.split(/(\s+)/).filter(Boolean);
  }, [quote]);

  return (
    <section
      ref={sectionRef}
      aria-label="PRIZE FOR DICE Editorial Statement"
      className="bg-white pt-6 pb-12 sm:pb-20"
    >
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col items-center">
        {/* Centered thin vertical editorial hairline */}
        <div
          aria-hidden="true"
          className="w-px h-24 sm:h-32 bg-[#111111]/75 mb-12 sm:mb-16"
        />

        <blockquote className="max-w-[1040px] mx-auto text-center font-medium text-[clamp(1.55rem,3.4vw,3.15rem)] leading-[1.55] tracking-[-0.015em] text-balance">
          {tokens.map((token, idx) => (
            <QuoteToken
              key={`${idx}-${token}`}
              text={token}
              index={idx}
              total={tokens.length}
              scrollYProgress={scrollYProgress}
            />
          ))}
        </blockquote>
      </div>
    </section>
  );
};
