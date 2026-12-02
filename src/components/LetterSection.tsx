import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import type { BirthdayCMSContent } from '../data/birthdayContent';

interface LetterSectionProps {
  content: BirthdayCMSContent;
}

export const LetterSection: React.FC<LetterSectionProps> = ({ content }) => {
  const [isOpeningEnvelope, setIsOpeningEnvelope] = useState(false);
  const [isLetterOpen, setIsLetterOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const handleOpenLetter = () => {
    if (isOpeningEnvelope || isLetterOpen) return;
    setIsOpeningEnvelope(true);
    window.setTimeout(() => {
      setIsLetterOpen(true);
      setIsOpeningEnvelope(false);
    }, shouldReduceMotion ? 80 : 520);
  };

  useEffect(() => {
    if (!isLetterOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLetterOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isLetterOpen]);

  return (
    <section
      id="letter"
      className="relative border-b border-[#C6A46A]/25 bg-[#F3EBDD]/55 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-xs font-medium tracking-[0.24em] text-[#96763E] uppercase">
            {content.letter.kicker}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#493C32] sm:text-4xl md:text-5xl">
            {content.letter.envelopeHeading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#726155] sm:text-base">
            {content.letter.envelopeSubtext}
          </p>
        </div>

        {/* Sealed Envelope Showcase */}
        <div className="mx-auto mt-12 max-w-lg">
          <div className="relative overflow-hidden rounded-2xl border border-[#C6A46A]/50 bg-[#FFFEFA] p-6 text-center shadow-sm sm:p-10">
            <div className="mx-auto mb-6 w-56 sm:w-64">
              <svg viewBox="0 0 260 170" className="w-full drop-shadow-xs" fill="none" aria-hidden="true">
                <rect
                  x="16"
                  y="30"
                  width="228"
                  height="126"
                  rx="10"
                  fill="#FAF7F0"
                  stroke="#C6A46A"
                  strokeWidth="1.4"
                />

                <motion.g
                  animate={isOpeningEnvelope || isLetterOpen ? { y: -22 } : { y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                >
                  <rect
                    x="32"
                    y="40"
                    width="196"
                    height="96"
                    rx="4"
                    fill="#FFFEFA"
                    stroke="#C6A46A"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                  <line x1="58" y1="60" x2="202" y2="60" stroke="#96763E" strokeOpacity="0.3" />
                  <line x1="74" y1="74" x2="186" y2="74" stroke="#96763E" strokeOpacity="0.22" />
                </motion.g>

                <path
                  d="M16 154L130 88L244 154"
                  fill="#F3EBDD"
                  stroke="#C6A46A"
                  strokeOpacity="0.6"
                  strokeWidth="1.1"
                />

                <motion.path
                  d="M16 32L130 104L244 32"
                  fill="#F3EBDD"
                  stroke="#C6A46A"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                  style={{ transformOrigin: '130px 32px' }}
                  animate={
                    isOpeningEnvelope || isLetterOpen
                      ? { scaleY: -0.4, opacity: 0.85 }
                      : { scaleY: 1, opacity: 1 }
                  }
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                />

                <motion.g
                  style={{ transformOrigin: '130px 104px' }}
                  animate={
                    isOpeningEnvelope || isLetterOpen
                      ? { scale: 0.7, opacity: 0 }
                      : { scale: 1, opacity: 1 }
                  }
                  transition={{ duration: 0.3 }}
                >
                  <circle cx="130" cy="104" r="18" fill="#C6A46A" />
                  <circle
                    cx="130"
                    cy="104"
                    r="13.5"
                    fill="none"
                    stroke="#FFFEFA"
                    strokeOpacity="0.6"
                    strokeWidth="1"
                  />
                  <text
                    x="130"
                    y="109"
                    textAnchor="middle"
                    fill="#FFFEFA"
                    fontSize="12"
                    fontFamily="Cormorant Garamond, serif"
                    fontStyle="italic"
                  >
                    {content.sender.name.slice(0, 1).toUpperCase() || 'R'}
                  </text>
                </motion.g>
              </svg>
            </div>

            <p
              className="text-2xl text-[#96763E] sm:text-3xl"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            >
              For {content.recipient.displayName}
            </p>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleOpenLetter}
                className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-[#493C32] px-8 py-3 text-sm font-medium tracking-wide text-[#FAF7F0] shadow-sm transition-colors duration-200 hover:bg-[#3A2F27] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#96763E] whitespace-nowrap shrink-0"
              >
                {content.letter.openButton}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Unfolded Letter Sanctuary Overlay */}
      <AnimatePresence>
        {isLetterOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.15 : 0.35 }}
            role="dialog"
            aria-modal="true"
            aria-label={content.letter.envelopeHeading}
            className="fixed inset-0 z-50 overflow-y-auto bg-[#493C32]/30 px-4 py-8 backdrop-blur-md sm:px-6 sm:py-12"
            onClick={() => setIsLetterOpen(false)}
          >
            <div className="mx-auto flex min-h-full max-w-2xl items-center justify-center">
              <motion.article
                initial={shouldReduceMotion ? false : { opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full rounded-2xl border border-[#C6A46A]/55 bg-[#FFFEFA] px-6 py-8 shadow-2xl sm:px-12 sm:py-12"
              >
                <button
                  type="button"
                  onClick={() => setIsLetterOpen(false)}
                  aria-label="Close letter"
                  className="absolute top-4 right-4 inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full border border-[#C6A46A]/40 bg-[#FAF7F0] text-[#493C32] transition-colors hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E] sm:top-6 sm:right-6"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>

                <header className="border-b border-[#C6A46A]/30 pb-6 pr-10">
                  <p className="text-xs font-medium tracking-[0.22em] text-[#96763E] uppercase">
                    {content.letter.kicker}
                  </p>
                  <h3 className="mt-2 font-serif text-3xl font-medium text-[#493C32] sm:text-4xl">
                    {content.letter.envelopeHeading}
                  </h3>
                </header>

                <div
                  className="mt-7 space-y-5 text-[15.5px] leading-[1.92] text-[#493C32] sm:text-[17px]"
                  style={{ fontFamily: 'var(--font-bengali)' }}
                >
                  {content.letter.paragraphs.map((paragraph, index) => (
                    <motion.p
                      key={index}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.45,
                        delay: shouldReduceMotion ? 0 : Math.min(0.08 + index * 0.055, 0.9),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="whitespace-pre-line"
                    >
                      {paragraph}
                    </motion.p>
                  ))}
                </div>

                <footer className="mt-10 flex flex-col items-start justify-between gap-6 border-t border-[#C6A46A]/30 pt-7 sm:flex-row sm:items-end">
                  <div>
                    <p
                      className="text-3xl text-[#96763E] sm:text-4xl"
                      style={{ fontFamily: 'var(--font-handwritten)' }}
                    >
                      {content.letter.closingSignature}
                    </p>
                    <p className="mt-1 text-sm text-[#726155]">— {content.sender.name}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsLetterOpen(false)}
                    className="inline-flex min-h-[44px] items-center rounded-full border border-[#C6A46A]/55 bg-[#FAF7F0] px-6 py-2 text-sm font-medium text-[#493C32] transition-colors hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E] whitespace-nowrap shrink-0"
                  >
                    {content.letter.closeButton}
                  </button>
                </footer>
              </motion.article>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
