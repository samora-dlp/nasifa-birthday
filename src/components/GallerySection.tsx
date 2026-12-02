import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { BirthdayCMSContent } from '../data/birthdayContent';

interface GallerySectionProps {
  content: BirthdayCMSContent;
}

export const GallerySection: React.FC<GallerySectionProps> = ({ content }) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const shouldReduceMotion = useReducedMotion();

  const images = content.gallery.images;
  const visibleImages = images.filter((img) => Boolean(img.url) && !brokenIds[img.id]);

  useEffect(() => {
    setBrokenIds({});
  }, [images]);

  useEffect(() => {
    if (selectedIndex === null) return;
    if (selectedIndex >= visibleImages.length) {
      setSelectedIndex(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % visibleImages.length
        );
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + visibleImages.length) % visibleImages.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, visibleImages.length]);

  if (!content.sectionVisibility.ourGallery || visibleImages.length === 0) {
    return null;
  }

  const activeImage = selectedIndex !== null ? visibleImages[selectedIndex] : null;

  return (
    <section
      id="gallery"
      className="relative border-b border-[#C6A46A]/25 bg-[#FAF7F0] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Common Gallery Title & One Shared Caption */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium tracking-[0.24em] text-[#96763E] uppercase">
            {content.gallery.kicker || 'Our Gallery'}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#493C32] sm:text-4xl md:text-5xl">
            {content.gallery.title}
          </h2>
          {content.gallery.sharedCaption && (
            <p className="mt-4 text-base leading-relaxed text-[#726155] sm:text-lg">
              {content.gallery.sharedCaption}
            </p>
          )}
        </div>

        {/* Responsive Editorial Masonry Grid (no individual captions) */}
        <div className="mt-12 columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
          {visibleImages.map((img, idx) => (
            <motion.button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.55,
                delay: shouldReduceMotion ? 0 : (idx % 3) * 0.06,
                ease: [0.16, 1, 0.3, 1],
              }}
              aria-label={`View gallery photo ${idx + 1} of ${visibleImages.length}`}
              className="group block w-full break-inside-avoid overflow-hidden rounded-2xl border border-[#C6A46A]/35 bg-[#FFFEFA] p-2.5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C6A46A]/70 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#96763E]"
            >
              <div className="overflow-hidden rounded-xl bg-[#F3EBDD]">
                <img
                  src={img.url}
                  alt={`${content.gallery.title} ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => setBrokenIds((prev) => ({ ...prev, [img.id]: true }))}
                  className="h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {activeImage && selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-label={content.gallery.title}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#241D18]/88 p-4 backdrop-blur-md sm:p-6"
            onClick={() => setSelectedIndex(null)}
          >
            {/* Top Bar */}
            <div
              className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 text-[#FAF7F0]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <span className="font-serif text-lg font-medium">{content.gallery.title}</span>
                <span className="text-xs tracking-wider text-[#D9B8B0] tabular-nums">
                  {selectedIndex + 1} / {visibleImages.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                aria-label="Close gallery lightbox"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#FAF7F0]/25 bg-[#FAF7F0]/10 text-[#FAF7F0] transition-colors hover:bg-[#FAF7F0]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6A46A]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Center Image Viewer */}
            <div
              className="relative mx-auto flex my-auto max-h-[76vh] w-full max-w-5xl items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeImage.id}
                  src={activeImage.url}
                  alt={`${content.gallery.title} ${selectedIndex + 1}`}
                  referrerPolicy="no-referrer"
                  initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="max-h-[76vh] max-w-full rounded-xl object-contain shadow-2xl"
                />
              </AnimatePresence>
            </div>

            {/* Bottom Controls & Shared Caption */}
            <div
              className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-4 sm:flex-row"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-center text-sm text-[#FAF7F0]/85 sm:text-left">
                {content.gallery.sharedCaption}
              </p>
              {visibleImages.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex(
                        (selectedIndex - 1 + visibleImages.length) % visibleImages.length
                      )
                    }
                    aria-label="Previous photo"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#FAF7F0]/25 bg-[#FAF7F0]/10 text-[#FAF7F0] transition-colors hover:bg-[#FAF7F0]/20"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex((selectedIndex + 1) % visibleImages.length)}
                    aria-label="Next photo"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#FAF7F0]/25 bg-[#FAF7F0]/10 text-[#FAF7F0] transition-colors hover:bg-[#FAF7F0]/20"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
