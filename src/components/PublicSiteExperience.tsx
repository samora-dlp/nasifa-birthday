import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { BirthdayCMSContent } from '../data/birthdayContent';
import type {
  HeartPlaylistItem,
  HeartSongItem,
  PrivatePhotoItem,
} from '../types/heartGallery';
import { AmbientPetals } from './AmbientPetals';
import { CakeCelebration } from './CakeCelebration';
import { FinalSurprise } from './FinalSurprise';
import { GallerySection } from './GallerySection';
import { HeroSection } from './HeroSection';
import { LetterSection } from './LetterSection';
import { MemoryGallery } from './MemoryGallery';
import { MusicPlayer, useRomanticAudio } from './MusicPlayer';
import { MyHeartGallerySection } from './MyHeartGallerySection';
import { StoryTimeline } from './StoryTimeline';
import { WelcomeCurtain } from './WelcomeCurtain';

interface PublicSiteExperienceProps {
  content: BirthdayCMSContent;
  isPreview?: boolean;
  previewToken?: string;
  previewHeartPhotos?: PrivatePhotoItem[];
  previewHeartSongs?: HeartSongItem[];
  previewHeartPlaylists?: HeartPlaylistItem[];
  previewHeartDefaultPlaylistId?: string;
  onTriggerHiddenAdmin?: () => void;
}

const HEADING_FONT_MAP = {
  cormorant: '"Cormorant Garamond", "Noto Serif Bengali", Georgia, serif',
  playfair: '"Playfair Display", "Noto Serif Bengali", Georgia, serif',
  fraunces: '"Fraunces", "Noto Serif Bengali", Georgia, serif',
};

const BODY_FONT_MAP = {
  jakarta: '"Plus Jakarta Sans", "Noto Serif Bengali", system-ui, sans-serif',
  lora: '"Lora", "Noto Serif Bengali", Georgia, serif',
};

const THEME_PRESET_CLASSES = {
  'ivory-champagne': 'bg-[#FAF7F0] text-[#493C32]',
  'blush-pearl': 'bg-[#FBF6F4] text-[#493C32]',
  'warm-parchment': 'bg-[#F6EFE4] text-[#3F3329]',
};

export const PublicSiteExperience: React.FC<PublicSiteExperienceProps> = ({
  content,
  isPreview = false,
  previewToken,
  previewHeartPhotos,
  previewHeartSongs,
  previewHeartPlaylists,
  previewHeartDefaultPlaylistId,
  onTriggerHiddenAdmin,
}) => {
  const [hasOpened, setHasOpened] = useState(isPreview);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(content.music.defaultVolume);
  const shouldReduceMotion = useReducedMotion();

  const armedUntilRef = useRef<number>(0);
  const sequenceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setVolume(content.music.defaultVolume);
  }, [content.music.defaultVolume]);

  useEffect(() => {
    if (!isPreview && content.global.siteTitle) {
      document.title = content.global.siteTitle;
    }
  }, [content.global.siteTitle, isPreview]);

  useEffect(() => {
    return () => {
      if (sequenceTimerRef.current !== null) {
        window.clearTimeout(sequenceTimerRef.current);
      }
    };
  }, []);

  useRomanticAudio(
    content.music.audioSrc,
    content.music.enabled && !isPreview,
    isPlaying,
    volume
  );

  const handleOpenSurprise = () => {
    setHasOpened(true);
    if (!isPreview && content.music.enabled) {
      setIsPlaying(true);
    }
    if (!isPreview) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleCopyrightTap = () => {
    if (isPreview || !onTriggerHiddenAdmin) return;
    if (sequenceTimerRef.current !== null) {
      window.clearTimeout(sequenceTimerRef.current);
    }
    armedUntilRef.current = Date.now() + 10000;
    sequenceTimerRef.current = window.setTimeout(() => {
      armedUntilRef.current = 0;
      sequenceTimerRef.current = null;
    }, 10000);
  };

  const handleRegisteredTap = () => {
    if (isPreview || !onTriggerHiddenAdmin) return;
    if (Date.now() > armedUntilRef.current) {
      armedUntilRef.current = 0;
      return;
    }
    if (sequenceTimerRef.current !== null) {
      window.clearTimeout(sequenceTimerRef.current);
      sequenceTimerRef.current = null;
    }
    armedUntilRef.current = 0;
    onTriggerHiddenAdmin();
  };

  const vis = content.sectionVisibility;
  const hasGalleryPhotos = content.gallery.images.some((img) => Boolean(img.url));
  const showGallerySection = vis.ourGallery && hasGalleryPhotos;

  const navLinks = [
    vis.ourStory ? { href: '#story', label: 'Story' } : null,
    vis.ourMemories ? { href: '#memories', label: 'Memories' } : null,
    showGallerySection ? { href: '#gallery', label: 'Gallery' } : null,
    vis.myHeartGallery ? { href: '#heart-gallery', label: 'My Heart' } : null,
    vis.loveLetter ? { href: '#letter', label: 'Letter' } : null,
    vis.celebration ? { href: '#celebration', label: 'Wish' } : null,
    vis.finalSurprise ? { href: '#surprise', label: 'Surprise' } : null,
  ].filter(Boolean) as Array<{ href: string; label: string }>;

  const themeClass =
    THEME_PRESET_CLASSES[content.global.themePreset] || THEME_PRESET_CLASSES['ivory-champagne'];
  const headingFont =
    HEADING_FONT_MAP[content.global.headingFont] || HEADING_FONT_MAP.cormorant;
  const bodyFont = BODY_FONT_MAP[content.global.bodyFont] || BODY_FONT_MAP.jakarta;

  return (
    <div
      className={`relative min-h-screen ${themeClass}`}
      style={
        {
          '--font-serif': headingFont,
          '--font-sans': bodyFont,
          fontFamily: bodyFont,
        } as React.CSSProperties
      }
    >
      {!isPreview && <AmbientPetals active />}

      <AnimatePresence mode="wait">
        {!hasOpened ? (
          <motion.div key="welcome-stage">
            <WelcomeCurtain content={content} onOpenSurprise={handleOpenSurprise} />
          </motion.div>
        ) : (
          <motion.div
            key="main-experience"
            initial={shouldReduceMotion || isPreview ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 flex min-h-screen flex-col"
          >
            {/* Clean 3-Zone Top Navigation Bar (reflecting active sections only) */}
            <header className="sticky top-0 z-40 h-14 border-b border-[#C6A46A]/30 bg-[#FAF7F0]/90 backdrop-blur-md">
              <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-8">
                <a
                  href="#hero"
                  className="font-serif text-xl font-medium tracking-tight text-[#493C32] whitespace-nowrap shrink-0"
                >
                  {content.recipient.fullName.split(' ')[0] || 'Nasifa'}
                </a>

                <nav
                  aria-label="Birthday sections"
                  className="hidden items-center gap-6 text-sm font-medium text-[#726155] md:flex"
                >
                  {navLinks.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="transition-colors hover:text-[#493C32] whitespace-nowrap shrink-0"
                    >
                      {link.label}
                    </a>
                  ))}
                </nav>

                <div className="shrink-0">
                  <MusicPlayer
                    trackTitle={content.music.trackTitle}
                    enabled={content.music.enabled}
                    isPlaying={isPlaying}
                    onTogglePlay={() => setIsPlaying((prev) => !prev)}
                    volume={volume}
                    onVolumeChange={setVolume}
                  />
                </div>
              </div>
            </header>

            <main className="flex-1">
              <HeroSection content={content} />
              {vis.ourStory && <StoryTimeline content={content} />}
              {vis.ourMemories && <MemoryGallery content={content} />}
              {showGallerySection && <GallerySection content={content} />}
              {vis.myHeartGallery && (
                <MyHeartGallerySection
                  content={content}
                  isPreview={isPreview}
                  previewToken={previewToken}
                  previewPhotos={previewHeartPhotos}
                  previewSongs={previewHeartSongs}
                  previewPlaylists={previewHeartPlaylists}
                  previewDefaultPlaylistId={previewHeartDefaultPlaylistId}
                  onUserMusicPlay={() => setIsPlaying(false)}
                />
              )}
              {vis.loveLetter && <LetterSection content={content} />}
              {vis.celebration && <CakeCelebration content={content} />}
              {vis.finalSurprise && <FinalSurprise content={content} />}
            </main>

            <footer className="border-t border-[#C6A46A]/25 bg-[#FAF7F0] py-8 text-center">
              <div className="mx-auto max-w-5xl px-5 sm:px-8">
                <p className="font-serif text-base italic text-[#726155]">
                  {content.global.footerText}
                </p>

                {/* Discreet hidden admin entry sequence: tap © then ® within 10s */}
                <div className="mt-3 flex items-center justify-center gap-2 text-xs text-[#726155]/75 select-none">
                  <button
                    type="button"
                    onClick={handleCopyrightTap}
                    aria-label="Copyright 2026"
                    className="cursor-default px-1 py-0.5 transition-opacity duration-200 active:opacity-50 focus:outline-none"
                  >
                    © 2026
                  </button>
                  <span aria-hidden="true">|</span>
                  <button
                    type="button"
                    onClick={handleRegisteredTap}
                    aria-label="Registered mark"
                    className="cursor-default px-1 py-0.5 transition-opacity duration-200 active:opacity-50 focus:outline-none"
                  >
                    ®
                  </button>
                </div>
              </div>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
