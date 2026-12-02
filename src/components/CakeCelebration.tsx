import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { BirthdayCMSContent } from '../data/birthdayContent';

const CELEBRATION_PETALS = [
  { id: 1, x: -110, y: -70, rotate: -25, color: '#D9B8B0' },
  { id: 2, x: -75, y: -110, rotate: 20, color: '#C6A46A' },
  { id: 3, x: -30, y: -125, rotate: -15, color: '#D9B8B0' },
  { id: 4, x: 28, y: -120, rotate: 30, color: '#C6A46A' },
  { id: 5, x: 78, y: -105, rotate: -20, color: '#D9B8B0' },
  { id: 6, x: 112, y: -68, rotate: 18, color: '#C6A46A' },
];

interface CakeCelebrationProps {
  content: BirthdayCMSContent;
}

export const CakeCelebration: React.FC<CakeCelebrationProps> = ({ content }) => {
  const [candlesLit, setCandlesLit] = useState(true);
  const [wishMade, setWishMade] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const animationsOn = content.celebration.animationsEnabled && !shouldReduceMotion;

  const candlePositions = useMemo(() => {
    const count = Math.max(1, Math.min(7, Number(content.celebration.candleCount) || 5));
    if (count === 1) return [150];
    const span = 104;
    const start = 150 - span / 2;
    const step = span / (count - 1);
    return Array.from({ length: count }, (_, idx) => Math.round(start + idx * step));
  }, [content.celebration.candleCount]);

  const handleMakeWish = () => {
    if (!candlesLit) {
      setCandlesLit(true);
      setWishMade(false);
      return;
    }
    setCandlesLit(false);
    setWishMade(true);
  };

  return (
    <section
      id="celebration"
      className="relative overflow-hidden border-b border-[#C6A46A]/25 bg-[#FAF7F0] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
        <p className="text-xs font-medium tracking-[0.24em] text-[#96763E] uppercase">
          {content.celebration.kicker}
        </p>
        <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#493C32] sm:text-4xl md:text-5xl">
          {content.celebration.heading}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#726155] sm:text-base">
          {content.celebration.subtitle}
        </p>

        <div className="relative mx-auto mt-12 flex max-w-lg flex-col items-center rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] px-6 py-10 shadow-xs sm:px-10 sm:py-12">
          <AnimatePresence>
            {wishMade && animationsOn && (
              <div aria-hidden="true" className="pointer-events-none absolute top-28 left-1/2 z-20">
                {CELEBRATION_PETALS.map((p) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
                    animate={{
                      opacity: [0, 0.9, 0],
                      x: p.x,
                      y: p.y,
                      rotate: p.rotate,
                      scale: 1,
                    }}
                    transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute h-3 w-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                ))}
              </div>
            )}
          </AnimatePresence>

          {content.celebration.celebrationImage ? (
            <div className="mb-4 w-full max-w-[300px] overflow-hidden rounded-xl border border-[#C6A46A]/35 bg-[#F3EBDD]">
              <img
                src={content.celebration.celebrationImage}
                alt={content.celebration.cakeLabel || 'Birthday celebration'}
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          ) : (
            <div className="w-full max-w-[300px]">
              <svg viewBox="0 0 300 245" className="w-full" fill="none" aria-label="Birthday cake with candles">
                {candlesLit && (
                  <ellipse cx="150" cy="54" rx="82" ry="28" fill="#C6A46A" fillOpacity="0.14" />
                )}

                {candlePositions.map((cx, index) => (
                  <g key={cx}>
                    <rect
                      x={cx - 4}
                      y="62"
                      width="8"
                      height="34"
                      rx="3"
                      fill="#F3EBDD"
                      stroke="#C6A46A"
                      strokeWidth="1"
                    />
                    <line x1={cx} y1="57" x2={cx} y2="62" stroke="#493C32" strokeWidth="1.2" />

                    {candlesLit ? (
                      <g
                        className={animationsOn ? 'animate-candle-flicker' : undefined}
                        style={{
                          transformOrigin: `${cx}px 57px`,
                          animationDelay: `${index * 0.25}s`,
                        }}
                      >
                        <path
                          d={`M${cx} 39C${cx + 4.5} 45 ${cx + 5} 53 ${cx} 57C${cx - 5} 53 ${cx - 4.5} 45 ${cx} 39Z`}
                          fill="#E8B968"
                        />
                        <path
                          d={`M${cx} 45C${cx + 2.2} 48.5 ${cx + 2.5} 53 ${cx} 56C${cx - 2.5} 53 ${cx - 2.2} 48.5 ${cx} 45Z`}
                          fill="#FFF7DC"
                        />
                      </g>
                    ) : (
                      <motion.path
                        initial={!animationsOn ? false : { opacity: 0.7, y: 0 }}
                        animate={{ opacity: 0, y: -14 }}
                        transition={{ duration: 1.4, delay: index * 0.06 }}
                        d={`M${cx} 55C${cx - 3} 49 ${cx + 3} 44 ${cx} 37`}
                        stroke="#726155"
                        strokeOpacity="0.45"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                ))}

                <rect
                  x="82"
                  y="96"
                  width="136"
                  height="46"
                  rx="10"
                  fill="#FAF7F0"
                  stroke="#C6A46A"
                  strokeWidth="1.25"
                />
                <path
                  d="M82 110C94 118 106 118 118 110C130 118 142 118 154 110C166 118 178 118 190 110C202 118 210 116 218 110"
                  stroke="#D9B8B0"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="98" cy="96" r="4" fill="#D9B8B0" />
                <circle cx="204" cy="96" r="4" fill="#D9B8B0" />

                <rect
                  x="56"
                  y="142"
                  width="188"
                  height="56"
                  rx="12"
                  fill="#F3EBDD"
                  stroke="#C6A46A"
                  strokeWidth="1.35"
                />
                <path
                  d="M56 160C72 169 88 169 104 160C120 169 136 169 152 160C168 169 184 169 200 160C216 169 230 167 244 160"
                  stroke="#C6A46A"
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <circle cx="104" cy="178" r="2.2" fill="#C6A46A" />
                <circle cx="150" cy="178" r="2.5" fill="#D9B8B0" />
                <circle cx="196" cy="178" r="2.2" fill="#C6A46A" />

                <path
                  d="M36 198H264C264 205 256 208 244 208H56C44 208 36 205 36 198Z"
                  fill="#FFFEFA"
                  stroke="#C6A46A"
                  strokeWidth="1.3"
                />
                <path
                  d="M134 208H166L174 230H126L134 208Z"
                  fill="#F3EBDD"
                  stroke="#C6A46A"
                  strokeWidth="1.2"
                />
                <ellipse
                  cx="150"
                  cy="232"
                  rx="44"
                  ry="5"
                  fill="#FFFEFA"
                  stroke="#C6A46A"
                  strokeWidth="1.2"
                />
              </svg>
            </div>
          )}

          {content.celebration.cakeLabel && (
            <p
              className="mt-2 text-2xl text-[#96763E]"
              style={{ fontFamily: 'var(--font-handwritten)' }}
            >
              {content.celebration.cakeLabel}
            </p>
          )}

          <div className="mt-5">
            <button
              type="button"
              onClick={handleMakeWish}
              className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-[#493C32] px-8 py-3 text-sm font-medium tracking-wide text-[#FAF7F0] shadow-sm transition-colors duration-200 hover:bg-[#3A2F27] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#96763E] whitespace-nowrap shrink-0"
            >
              {candlesLit
                ? content.celebration.wishButton
                : content.celebration.relightButton}
            </button>
          </div>

          <AnimatePresence mode="wait">
            {wishMade && (
              <motion.div
                initial={!animationsOn ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="mt-7 border-t border-[#C6A46A]/30 pt-6"
              >
                <h3 className="font-serif text-2xl font-medium text-[#493C32]">
                  {content.celebration.wishGrantedTitle}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#726155] sm:text-base">
                  {content.celebration.wishGrantedMessage}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
