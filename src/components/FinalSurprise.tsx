import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { BirthdayCMSContent } from '../data/birthdayContent';

const FLOATING_HEARTS_PETALS = [
  { id: 1, x: -120, y: -95, delay: 0, type: 'heart' as const },
  { id: 2, x: -65, y: -135, delay: 0.1, type: 'petal' as const },
  { id: 3, x: -10, y: -145, delay: 0.15, type: 'heart' as const },
  { id: 4, x: 55, y: -130, delay: 0.08, type: 'petal' as const },
  { id: 5, x: 115, y: -92, delay: 0.2, type: 'heart' as const },
];

interface FinalSurpriseProps {
  content: BirthdayCMSContent;
}

export const FinalSurprise: React.FC<FinalSurpriseProps> = ({ content }) => {
  const [isGiftOpened, setIsGiftOpened] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const animationsOn = content.finalSurprise.animationsEnabled && !shouldReduceMotion;

  return (
    <section
      id="surprise"
      className="relative overflow-hidden bg-[#F3EBDD]/60 py-18 sm:py-28"
    >
      <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
        <p className="text-xs font-medium tracking-[0.24em] text-[#96763E] uppercase">
          {content.finalSurprise.kicker}
        </p>

        <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#493C32] sm:text-4xl md:text-5xl">
          {content.finalSurprise.heading}
        </h2>

        <div className="relative mx-auto mt-12 flex max-w-xl flex-col items-center rounded-2xl border border-[#C6A46A]/45 bg-[#FFFEFA] px-6 py-10 shadow-sm sm:px-10 sm:py-14">
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ opacity: isGiftOpened ? 1 : 0, scale: isGiftOpened ? 1.05 : 0.85 }}
            transition={{ duration: 0.8 }}
            className="pointer-events-none absolute top-10 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(198,164,106,0.34)_0%,rgba(217,184,176,0.18)_45%,rgba(255,254,250,0)_75%)]"
          />

          <AnimatePresence>
            {isGiftOpened && animationsOn && (
              <div aria-hidden="true" className="pointer-events-none absolute top-28 left-1/2 z-20">
                {FLOATING_HEARTS_PETALS.map((item) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
                    animate={{
                      opacity: [0, 0.9, 0],
                      x: item.x,
                      y: item.y,
                      scale: 1,
                    }}
                    transition={{
                      duration: 2.5,
                      delay: item.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="absolute"
                  >
                    {item.type === 'heart' ? (
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M8 14C8 14 2 9.8 2 5.6C2 3.7 3.5 2.3 5.2 2.3C6.4 2.3 7.4 3 8 4C8.6 3 9.6 2.3 10.8 2.3C12.5 2.3 14 3.7 14 5.6C14 9.8 8 14 8 14Z"
                          fill="#D9B8B0"
                        />
                      </svg>
                    ) : (
                      <div className="h-3 w-2 rounded-full bg-[#C6A46A]/80" />
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>

          <div className="relative z-10 w-44 sm:w-52">
            <svg viewBox="0 0 220 190" className="w-full" fill="none" aria-hidden="true">
              <rect
                x="38"
                y="76"
                width="144"
                height="94"
                rx="8"
                fill="#FAF7F0"
                stroke="#C6A46A"
                strokeWidth="1.5"
              />
              <rect
                x="98"
                y="76"
                width="24"
                height="94"
                fill="#D9B8B0"
                fillOpacity="0.65"
                stroke="#C6A46A"
                strokeWidth="0.9"
              />

              <motion.g
                animate={
                  isGiftOpened
                    ? { y: -26, rotate: -6, opacity: 0.9 }
                    : { y: 0, rotate: 0, opacity: 1 }
                }
                transition={{ duration: animationsOn ? 0.65 : 0.15, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: '40px 76px' }}
              >
                <rect
                  x="30"
                  y="54"
                  width="160"
                  height="26"
                  rx="6"
                  fill="#F3EBDD"
                  stroke="#C6A46A"
                  strokeWidth="1.5"
                />
                <rect
                  x="98"
                  y="54"
                  width="24"
                  height="26"
                  fill="#D9B8B0"
                  fillOpacity="0.75"
                  stroke="#C6A46A"
                  strokeWidth="0.9"
                />
                <path
                  d="M110 54C96 34 72 34 74 47C76 56 96 54 110 54Z"
                  fill="#D9B8B0"
                  stroke="#C6A46A"
                  strokeWidth="1.2"
                />
                <path
                  d="M110 54C124 34 148 34 146 47C144 56 124 54 110 54Z"
                  fill="#D9B8B0"
                  stroke="#C6A46A"
                  strokeWidth="1.2"
                />
                <circle cx="110" cy="53" r="5" fill="#C6A46A" />
              </motion.g>
            </svg>
          </div>

          {!isGiftOpened ? (
            <div className="relative z-10 mt-6">
              <button
                type="button"
                onClick={() => setIsGiftOpened(true)}
                className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-[#493C32] px-8 py-3.5 text-sm font-medium tracking-wide text-[#FAF7F0] shadow-sm transition-colors duration-200 hover:bg-[#3A2F27] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#96763E] whitespace-nowrap shrink-0"
              >
                {content.finalSurprise.buttonLabel}
              </button>
            </div>
          ) : (
            <motion.div
              initial={!animationsOn ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 mt-6 w-full border-t border-[#C6A46A]/35 pt-8"
            >
              {content.finalSurprise.surpriseImage && (
                <div className="mx-auto mb-6 max-w-sm overflow-hidden rounded-xl border border-[#C6A46A]/35 bg-[#F3EBDD]">
                  <img
                    src={content.finalSurprise.surpriseImage}
                    alt="Final birthday surprise keepsake"
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-3.5 text-base leading-relaxed text-[#493C32] sm:text-lg">
                {content.finalSurprise.messageLines.map((line, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === content.finalSurprise.messageLines.length - 1
                        ? 'pt-2 font-serif text-xl font-medium text-[#493C32] sm:text-2xl'
                        : undefined
                    }
                  >
                    {line}
                  </p>
                ))}
              </div>

              <div className="mt-8">
                <p
                  className="text-3xl text-[#96763E] sm:text-4xl"
                  style={{ fontFamily: 'var(--font-handwritten)' }}
                >
                  {content.finalSurprise.signatureLine}
                </p>
                <p className="mt-1 font-serif text-base italic text-[#726155]">
                  {content.finalSurprise.senderLine}
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};
