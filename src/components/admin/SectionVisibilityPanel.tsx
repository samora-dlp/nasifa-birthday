import React from 'react';
import type { BirthdayCMSContent, SectionVisibilitySettings } from '../../data/birthdayContent';

interface SectionVisibilityPanelProps {
  draft: BirthdayCMSContent;
  onUpdate: (updater: (prev: BirthdayCMSContent) => BirthdayCMSContent) => void;
}

interface VisibilityItemConfig {
  key: keyof SectionVisibilitySettings;
  label: string;
  description: string;
  note?: string;
}

const SECTION_CONFIGS: VisibilityItemConfig[] = [
  {
    key: 'ourStory',
    label: 'Our Story',
    description: 'Relationship timeline chapters and story notes.',
  },
  {
    key: 'ourMemories',
    label: 'Our Memories',
    description: 'Polaroid and editorial memory frames.',
  },
  {
    key: 'ourGallery',
    label: 'Our Gallery',
    description: 'Unified photo gallery with one shared title and caption.',
    note: 'Automatically hidden on the public page until at least 1 photo is uploaded.',
  },
  {
    key: 'myHeartGallery',
    label: 'My Heart Gallery',
    description: 'Password-protected private photo album for Rahat & Nasifa.',
    note: 'Requires the configured private password to unlock.',
  },
  {
    key: 'loveLetter',
    label: 'Love Letter',
    description: 'Wax-sealed envelope and full Bangla + English letter.',
  },
  {
    key: 'celebration',
    label: 'Birthday Celebration',
    description: 'Interactive birthday cake, candle blow-out, and wish reveal.',
  },
  {
    key: 'finalSurprise',
    label: 'Final Surprise',
    description: 'Champagne-gold gift box and final heartfelt message.',
  },
];

export const SectionVisibilityPanel: React.FC<SectionVisibilityPanelProps> = ({
  draft,
  onUpdate,
}) => {
  const toggleSection = (key: keyof SectionVisibilitySettings) => {
    onUpdate((prev) => ({
      ...prev,
      sectionVisibility: {
        ...prev.sectionVisibility,
        [key]: !prev.sectionVisibility[key],
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs sm:p-7">
        <div className="border-b border-[#C6A46A]/25 pb-4">
          <h2 className="font-serif text-2xl font-medium text-[#493C32]">
            Section Visibility Manager
          </h2>
          <p className="mt-1 text-sm text-[#726155]">
            Choose which sections appear on the public website. Disabling a section hides it and
            removes its navigation link without deleting any saved text, photos, or settings.
          </p>
        </div>

        <div className="mt-6 divide-y divide-[#C6A46A]/20">
          {SECTION_CONFIGS.map((item) => {
            const isEnabled = draft.sectionVisibility[item.key];
            return (
              <div
                key={item.key}
                className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="pr-4">
                  <div className="flex items-center gap-3">
                    <h3 className="font-serif text-xl font-medium text-[#493C32]">{item.label}</h3>
                    <span className="text-xs font-medium tracking-wider text-[#96763E] uppercase">
                      {isEnabled ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#726155]">{item.description}</p>
                  {item.note && (
                    <p className="mt-1 text-xs italic text-[#96763E]">{item.note}</p>
                  )}
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isEnabled}
                  aria-label={`Toggle ${item.label} visibility`}
                  onClick={() => toggleSection(item.key)}
                  className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E] ${
                    isEnabled
                      ? 'border-[#96763E] bg-[#493C32]'
                      : 'border-[#C6A46A]/45 bg-[#F3EBDD]'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-[#FFFEFA] shadow-xs transition-transform duration-200 ${
                      isEnabled ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
