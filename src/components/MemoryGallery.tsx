import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { BirthdayCMSContent, MemoryItem } from '../data/birthdayContent';

const ArtMotifPlate: React.FC<{ motif?: MemoryItem['artMotif']; title: string }> = ({
  motif = 'botanical',
  title,
}) => {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F3EBDD] via-[#FAF7F0] to-[#D9B8B0]/30 p-6 text-center">
      <div className="pointer-events-none absolute inset-3 rounded-lg border border-[#C6A46A]/35" />

      {motif === 'botanical' && (
        <svg viewBox="0 0 120 120" className="h-24 w-24 text-[#96763E]" fill="none" aria-hidden="true">
          <path
            d="M60 98C60 72 60 44 60 22"
            stroke="#C6A46A"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M60 72C44 68 35 56 36 44C48 45 57 54 60 68Z"
            fill="#D9B8B0"
            fillOpacity="0.45"
            stroke="#C6A46A"
            strokeWidth="1"
          />
          <path
            d="M60 58C76 54 85 42 84 30C72 31 63 40 60 54Z"
            fill="#D9B8B0"
            fillOpacity="0.45"
            stroke="#C6A46A"
            strokeWidth="1"
          />
          <circle cx="60" cy="22" r="7" fill="#D9B8B0" fillOpacity="0.6" stroke="#C6A46A" strokeWidth="1" />
        </svg>
      )}

      {motif === 'letters' && (
        <svg viewBox="0 0 120 120" className="h-24 w-24" fill="none" aria-hidden="true">
          <rect
            x="22"
            y="34"
            width="76"
            height="52"
            rx="6"
            fill="#FFFEFA"
            stroke="#C6A46A"
            strokeWidth="1.2"
          />
          <path d="M22 36L60 64L98 36" stroke="#C6A46A" strokeWidth="1.2" />
          <circle cx="60" cy="63" r="8" fill="#D9B8B0" stroke="#C6A46A" strokeWidth="1" />
        </svg>
      )}

      {motif === 'constellation' && (
        <svg viewBox="0 0 120 120" className="h-24 w-24" fill="none" aria-hidden="true">
          <path
            d="M26 74L48 44L74 58L94 32"
            stroke="#C6A46A"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle cx="26" cy="74" r="3" fill="#C6A46A" />
          <circle cx="48" cy="44" r="3.5" fill="#D9B8B0" stroke="#C6A46A" strokeWidth="1" />
          <circle cx="74" cy="58" r="3" fill="#C6A46A" />
          <circle cx="94" cy="32" r="4" fill="#D9B8B0" stroke="#C6A46A" strokeWidth="1" />
        </svg>
      )}

      <p className="mt-3 font-serif text-base italic text-[#493C32]">{title}</p>
      <p className="mt-1 text-[11px] tracking-wider text-[#726155] uppercase">
        Memory Frame
      </p>
    </div>
  );
};

interface MemoryGalleryProps {
  content: BirthdayCMSContent;
}

export const MemoryGallery: React.FC<MemoryGalleryProps> = ({ content }) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const shouldReduceMotion = useReducedMotion();

  const items = content.memories.items;
  const activeItem = selectedIndex !== null ? items[selectedIndex] : null;

  useEffect(() => {
    setBrokenImages({});
  }, [items]);

  useEffect(() => {
    if (selectedIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, items.length]);

  const handleImageError = (id: string) => {
    setBrokenImages((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section
      id="memories"
      className="relative border-b border-[#C6A46A]/25 bg-[#FAF7F0] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium tracking-[0.24em] text-[#96763E] uppercase">
            {content.memories.kicker}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#493C32] sm:text-4xl md:text-5xl">
            {content.memories.heading}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#726155] sm:text-base">
            {content.memories.subtitle}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
          {items.map((item, idx) => {
            const hasValidImage = Boolean(item.image) && !brokenImages[item.id];
            const isPolaroid = item.variant === 'polaroid';

            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.55,
                  delay: shouldReduceMotion ? 0 : (idx % 4) * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                aria-label={`Open memory: ${item.title}`}
                className={`group flex flex-col text-left transition-transform duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#96763E] ${
                  isPolaroid
                    ? 'rounded-xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-3.5 pb-5 shadow-xs hover:-translate-y-1 hover:shadow-md'
                    : 'rounded-2xl border border-[#C6A46A]/35 bg-[#FFFEFA] p-3 shadow-xs hover:-translate-y-1 hover:shadow-md'
                }`}
              >
                <div
                  className={`relative w-full overflow-hidden bg-[#F3EBDD] ${
                    isPolaroid ? 'aspect-[4/4] rounded-md' : 'aspect-[4/4] rounded-xl'
                  }`}
                >
                  {hasValidImage ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={() => handleImageError(item.id)}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <ArtMotifPlate motif={item.artMotif} title={item.title} />
                  )}
                </div>

                <div className="mt-3.5 px-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] tracking-wider text-[#96763E] uppercase">
                    <span>{item.dateLabel}</span>
                    <span>View</span>
                  </div>
                  <h3
                    className={`mt-1 text-[#493C32] ${
                      isPolaroid
                        ? 'text-2xl leading-tight'
                        : 'font-serif text-xl font-medium leading-snug'
                    }`}
                    style={
                      isPolaroid ? { fontFamily: 'var(--font-handwritten)' } : undefined
                    }
                  >
                    {item.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#726155]">
                    {item.caption}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {activeItem && selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#493C32]/70 p-4 backdrop-blur-sm sm:p-6"
            onClick={() => setSelectedIndex(null)}
          >
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#C6A46A]/50 bg-[#FFFEFA] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#C6A46A]/25 px-5 py-3.5">
                <div className="flex items-center gap-2 text-xs tracking-wider text-[#96763E] uppercase">
                  <span>{activeItem.dateLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {selectedIndex + 1} / {items.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label="Close memory lightbox"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[#C6A46A]/35 text-[#493C32] transition-colors hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="relative flex max-h-[62vh] min-h-[260px] items-center justify-center overflow-hidden bg-[#F3EBDD]">
                {activeItem.image && !brokenImages[activeItem.id] ? (
                  <img
                    src={activeItem.image}
                    alt={activeItem.title}
                    referrerPolicy="no-referrer"
                    className="max-h-[62vh] w-full object-contain"
                  />
                ) : (
                  <div className="h-72 w-full">
                    <ArtMotifPlate motif={activeItem.artMotif} title={activeItem.title} />
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-4 border-t border-[#C6A46A]/25 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <h3 className="font-serif text-2xl font-medium text-[#493C32]">
                    {activeItem.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#726155]">{activeItem.caption}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((selectedIndex - 1 + items.length) % items.length)
                    }
                    aria-label="Previous memory"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#C6A46A]/45 bg-[#FAF7F0] text-[#493C32] transition-colors hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex((selectedIndex + 1) % items.length)}
                    aria-label="Next memory"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#C6A46A]/45 bg-[#FAF7F0] text-[#493C32] transition-colors hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
