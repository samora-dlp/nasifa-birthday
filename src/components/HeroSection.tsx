import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDown } from 'lucide-react';
import type { BirthdayCMSContent } from '../data/birthdayContent';

interface HeroSectionProps {
  content: BirthdayCMSContent;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ content }) => {
  const shouldReduceMotion = useReducedMotion();
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [content.hero.heroImage]);

  return (
    <section
      id="hero"
      className="relative overflow-hidden border-b border-[#C6A46A]/25 bg-[#FAF7F0] pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28"
    >
      {content.global.heroBackgroundImage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-12"
          style={{ backgroundImage: `url("${content.global.heroBackgroundImage}")` }}
        />
      )}

      {/* Delicate champagne radial background highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(217,184,176,0.22)_0%,rgba(250,247,240,0)_70%)]"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-between lg:col-span-6"
          >
            <div>
              <p className="text-xs font-medium tracking-[0.24em] text-[#96763E] uppercase">
                A Birthday Gift For
              </p>

              <p
                className="mt-3 text-3xl text-[#96763E] sm:text-4xl"
                style={{ fontFamily: 'var(--font-handwritten)' }}
              >
                {content.hero.nameTag || content.recipient.displayName}
              </p>

              <h1 className="mt-3 font-serif text-4xl leading-[1.1] font-medium tracking-tight text-[#493C32] sm:text-5xl lg:text-[3.5rem]">
                {content.hero.heading}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#726155] sm:text-lg">
                {content.hero.subtitle}
              </p>
            </div>

            {/* Birthday Wish Card */}
            <div className="mt-8 rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs sm:p-7">
              <div className="flex items-center justify-between gap-4 border-b border-[#C6A46A]/25 pb-3">
                <h2 className="font-serif text-xl font-medium text-[#493C32]">
                  {content.hero.wishCard.heading}
                </h2>
                <span className="text-xs tracking-widest text-[#96763E] uppercase">
                  For {content.recipient.nickname}
                </span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#493C32]/90 sm:text-base">
                {content.hero.wishCard.body}
              </p>
              <p
                className="mt-4 text-xl text-[#96763E]"
                style={{ fontFamily: 'var(--font-handwritten)' }}
              >
                {content.hero.wishCard.fromLine}
              </p>
            </div>

            {/* Primary Navigation Anchor */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {content.sectionVisibility.loveLetter && (
                <a
                  href="#letter"
                  className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#493C32] px-7 py-3 text-sm font-medium text-[#FAF7F0] transition-colors duration-200 hover:bg-[#3A2F27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E] whitespace-nowrap shrink-0"
                >
                  <span>Read {content.sender.name}&apos;s Letter</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {content.sectionVisibility.ourStory && (
                <a
                  href="#story"
                  className="inline-flex min-h-[48px] items-center rounded-full border border-[#C6A46A]/55 bg-[#FFFEFA] px-6 py-3 text-sm font-medium text-[#493C32] transition-colors duration-200 hover:border-[#C6A46A] hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E] whitespace-nowrap shrink-0"
                >
                  Our Story
                </a>
              )}
              {!content.sectionVisibility.ourStory &&
                content.sectionVisibility.ourGallery &&
                content.gallery.images.length > 0 && (
                  <a
                    href="#gallery"
                    className="inline-flex min-h-[48px] items-center rounded-full border border-[#C6A46A]/55 bg-[#FFFEFA] px-6 py-3 text-sm font-medium text-[#493C32] transition-colors duration-200 hover:border-[#C6A46A] hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E] whitespace-nowrap shrink-0"
                  >
                    Our Gallery
                  </a>
                )}
            </div>
          </motion.div>

          {/* Right Editorial Visual Frame */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col lg:col-span-6"
          >
            <div className="relative flex-1 overflow-hidden rounded-2xl border border-[#C6A46A]/45 bg-[#F3EBDD] p-2.5 shadow-sm sm:p-3.5">
              <div className="relative h-full min-h-[320px] overflow-hidden rounded-xl sm:min-h-[420px]">
                {!imageFailed && content.hero.heroImage ? (
                  <img
                    src={content.hero.heroImage}
                    alt={content.hero.heroImageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[340px] flex-col items-center justify-center bg-gradient-to-br from-[#F3EBDD] via-[#FAF7F0] to-[#D9B8B0]/35 p-8 text-center">
                    <span className="font-serif text-2xl italic text-[#493C32]">
                      Happy Birthday, {content.recipient.displayName}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <p className="mt-3 text-center text-xs tracking-wide text-[#726155]">
              Made exclusively for {content.recipient.fullName} · With love from{' '}
              {content.sender.name}
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
