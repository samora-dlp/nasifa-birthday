import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { BirthdayCMSContent } from '../data/birthdayContent';

interface WelcomeCurtainProps {
  content: BirthdayCMSContent;
  onOpenSurprise: () => void;
}

export const WelcomeCurtain: React.FC<WelcomeCurtainProps> = ({ content, onOpenSurprise }) => {
  const [isOpening, setIsOpening] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const handleOpen = () => {
    if (isOpening) return;
    setIsOpening(true);
    window.setTimeout(() => {
      onOpenSurprise();
    }, shouldReduceMotion ? 120 : 850);
  };

  return (
    <motion.section
      initial={{ opacity: 1 }}
      animate={{ opacity: isOpening ? 0 : 1 }}
      transition={{ duration: shouldReduceMotion ? 0.15 : 0.7, delay: isOpening ? 0.25 : 0 }}
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FAF7F0] px-6 py-14 text-center"
    >
      {content.global.welcomeBackgroundImage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
          style={{ backgroundImage: `url("${content.global.welcomeBackgroundImage}")` }}
        />
      )}

      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(217,184,176,0.22),rgba(250,247,240,0)_62%)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-xl flex-col items-center">
        {/* Delicate Botanical Wax-Sealed Envelope Visual */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8"
        >
          <div className="relative mx-auto flex h-32 w-44 items-center justify-center">
            <svg
              viewBox="0 0 220 150"
              className="h-full w-full drop-shadow-sm"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M36 42C22 28 16 14 20 8C26 12 34 22 40 36"
                stroke="#C6A46A"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="20" cy="14" r="3" fill="#D9B8B0" fillOpacity="0.8" />
              <circle cx="28" cy="24" r="2.2" fill="#D9B8B0" fillOpacity="0.65" />

              <path
                d="M184 42C198 28 204 14 200 8C194 12 186 22 180 36"
                stroke="#C6A46A"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="200" cy="14" r="3" fill="#D9B8B0" fillOpacity="0.8" />
              <circle cx="192" cy="24" r="2.2" fill="#D9B8B0" fillOpacity="0.65" />

              <rect
                x="26"
                y="34"
                width="168"
                height="102"
                rx="10"
                fill="#FFFEFA"
                stroke="#C6A46A"
                strokeWidth="1.25"
              />

              <motion.g
                animate={isOpening ? { y: -18 } : { y: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                <rect
                  x="38"
                  y="42"
                  width="144"
                  height="74"
                  rx="4"
                  fill="#F3EBDD"
                  stroke="#C6A46A"
                  strokeOpacity="0.45"
                  strokeWidth="0.9"
                />
                <line
                  x1="64"
                  y1="56"
                  x2="156"
                  y2="56"
                  stroke="#96763E"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />
                <line
                  x1="78"
                  y1="66"
                  x2="142"
                  y2="66"
                  stroke="#96763E"
                  strokeOpacity="0.25"
                  strokeWidth="1"
                />
              </motion.g>

              <path
                d="M26 134L110 82L194 134"
                fill="#FAF7F0"
                stroke="#C6A46A"
                strokeOpacity="0.55"
                strokeWidth="1"
              />

              <motion.path
                d="M26 36L110 92L194 36"
                fill="#F3EBDD"
                stroke="#C6A46A"
                strokeWidth="1.25"
                strokeLinejoin="round"
                style={{ transformOrigin: '110px 36px' }}
                animate={isOpening ? { scaleY: -0.45, opacity: 0.85 } : { scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />

              <motion.g
                style={{ transformOrigin: '110px 92px' }}
                animate={isOpening ? { scale: 0.75, opacity: 0 } : { scale: 1, opacity: 1 }}
                transition={{ duration: 0.35 }}
              >
                <circle cx="110" cy="92" r="14" fill="#C6A46A" />
                <circle
                  cx="110"
                  cy="92"
                  r="10.5"
                  fill="none"
                  stroke="#FFFEFA"
                  strokeOpacity="0.55"
                  strokeWidth="0.9"
                />
                <path
                  d="M110 96.5C110 96.5 104.5 92.8 104.5 89.6C104.5 87.9 105.8 86.7 107.3 86.7C108.4 86.7 109.4 87.3 110 88.3C110.6 87.3 111.6 86.7 112.7 86.7C114.2 86.7 115.5 87.9 115.5 89.6C115.5 92.8 110 96.5 110 96.5Z"
                  fill="#FFFEFA"
                />
              </motion.g>
            </svg>
          </div>
        </motion.div>

        <motion.p
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-xs font-medium tracking-[0.26em] text-[#96763E] uppercase"
        >
          {content.welcome.kicker}
        </motion.p>

        <motion.h1
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-4 font-serif text-4xl font-medium tracking-tight text-[#493C32] sm:text-5xl md:text-6xl"
        >
          {content.welcome.fullName || content.recipient.fullName}
        </motion.h1>

        <motion.p
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mt-3 text-3xl text-[#96763E] sm:text-4xl"
          style={{ fontFamily: 'var(--font-handwritten)' }}
        >
          {content.welcome.salutation}
        </motion.p>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.38 }}
          className="my-6 h-px w-24 bg-[#C6A46A]/55"
        />

        <motion.p
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45 }}
          className="max-w-md text-base leading-relaxed text-[#726155] sm:text-lg"
        >
          {content.welcome.subtitle}
        </motion.p>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.55 }}
          className="mt-10"
        >
          <button
            type="button"
            onClick={handleOpen}
            disabled={isOpening}
            className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-[#C6A46A] bg-[#493C32] px-8 py-3.5 text-sm font-medium tracking-wide text-[#FAF7F0] shadow-sm transition-all duration-200 hover:bg-[#3A2F27] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#96763E] disabled:opacity-75 whitespace-nowrap shrink-0"
          >
            {content.welcome.ctaLabel}
          </button>
        </motion.div>
      </div>
    </motion.section>
  );
};
