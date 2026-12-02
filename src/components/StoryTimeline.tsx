import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { BirthdayCMSContent } from '../data/birthdayContent';

interface StoryTimelineProps {
  content: BirthdayCMSContent;
}

export const StoryTimeline: React.FC<StoryTimelineProps> = ({ content }) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="story"
      className="relative border-b border-[#C6A46A]/25 bg-[#F3EBDD]/45 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium tracking-[0.24em] text-[#96763E] uppercase">
            {content.story.kicker}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#493C32] sm:text-4xl md:text-5xl">
            {content.story.heading}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#726155] sm:text-base">
            {content.story.subtitle}
          </p>
        </div>

        <div className="relative mt-14 sm:mt-16">
          <div
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-4 w-px bg-[#C6A46A]/40 md:left-1/2 md:-translate-x-1/2"
          />

          <div className="space-y-10 sm:space-y-12">
            {content.story.chapters.map((chapter, index) => {
              const isLeft = index % 2 === 0;
              return (
                <motion.article
                  key={chapter.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.65,
                    delay: shouldReduceMotion ? 0 : 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative grid grid-cols-1 items-start md:grid-cols-2 md:gap-12"
                >
                  <div
                    aria-hidden="true"
                    className="absolute top-6 left-4 z-10 flex h-3.5 w-3.5 -translate-x-1/2 items-center justify-center rounded-full border border-[#C6A46A] bg-[#FFFEFA] md:left-1/2"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C6A46A]" />
                  </div>

                  <div
                    className={`pl-10 md:pl-0 ${
                      isLeft ? 'md:col-start-1 md:pr-6' : 'md:col-start-2 md:pl-6'
                    }`}
                  >
                    <div className="rounded-2xl border border-[#C6A46A]/35 bg-[#FFFEFA] p-6 shadow-xs transition-colors duration-200 hover:border-[#C6A46A]/70 sm:p-7">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#C6A46A]/20 pb-3">
                        <span className="font-serif text-sm font-medium tracking-wider text-[#96763E] tabular-nums">
                          Chapter {chapter.number}
                        </span>
                        <span className="text-xs italic text-[#726155]">
                          {chapter.dateLabel}
                        </span>
                      </div>

                      {chapter.photo && (
                        <div className="mt-4 overflow-hidden rounded-xl border border-[#C6A46A]/25 bg-[#F3EBDD]">
                          <img
                            src={chapter.photo}
                            alt={chapter.title}
                            referrerPolicy="no-referrer"
                            className="aspect-[16/10] w-full object-cover"
                          />
                        </div>
                      )}

                      <h3 className="mt-4 font-serif text-2xl font-medium text-[#493C32]">
                        {chapter.title}
                      </h3>

                      <p className="mt-2.5 text-sm leading-relaxed text-[#493C32]/85 sm:text-[15px]">
                        {chapter.summary}
                      </p>

                      {chapter.notePlaceholder && (
                        <p className="mt-4 border-t border-dashed border-[#C6A46A]/35 pt-3 text-xs italic text-[#726155]">
                          {chapter.notePlaceholder}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
