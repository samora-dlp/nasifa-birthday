import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Cake,
  Check,
  Eye,
  EyeOff,
  FileHeart,
  Gift,
  Globe,
  Heart,
  History,
  Images,
  LayoutGrid,
  LogOut,
  Music,
  Plus,
  Save,
  Send,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BirthdayCMSContent,
  BodyFontChoice,
  HeadingFontChoice,
  ThemePreset,
} from '../../data/birthdayContent';
import type {
  HeartGalleryMetaState,
  HeartPlaylistItem,
  HeartSongItem,
  PrivatePhotoItem,
} from '../../types/heartGallery';
import { PublicSiteExperience } from '../PublicSiteExperience';
import { GalleryManagerPanel } from './GalleryManagerPanel';
import { MediaUploadField } from './MediaUploadField';
import { MusicManagerPanel } from './MusicManagerPanel';
import { MyHeartGalleryManagerPanel } from './MyHeartGalleryManagerPanel';
import { SectionVisibilityPanel } from './SectionVisibilityPanel';
import { MemoriesManagerPanel, StoryManagerPanel } from './StoryAndMemoriesPanels';

type AdminTabId =
  | 'visibility'
  | 'hero'
  | 'gallery'
  | 'heartGallery'
  | 'letter'
  | 'story'
  | 'memories'
  | 'music'
  | 'celebration'
  | 'surprise'
  | 'global'
  | 'security';

interface AdminDashboardProps {
  authToken: string;
  expiresAt: number;
  envControlled: boolean;
  onSessionExpired: () => void;
  onLogout: () => void;
  onExitToPublic: () => void;
  onPublishedUpdate: (published: BirthdayCMSContent) => void;
}

const NAV_ITEMS: Array<{ id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'visibility', label: 'Section Visibility', icon: SlidersHorizontal },
  { id: 'hero', label: 'Hero & Welcome', icon: Sparkles },
  { id: 'gallery', label: 'Our Gallery', icon: LayoutGrid },
  { id: 'heartGallery', label: 'My Heart Gallery', icon: Heart },
  { id: 'letter', label: 'Love Letter', icon: FileHeart },
  { id: 'story', label: 'Our Story', icon: History },
  { id: 'memories', label: 'Our Memories', icon: Images },
  { id: 'music', label: 'Music Manager', icon: Music },
  { id: 'celebration', label: 'Celebration', icon: Cake },
  { id: 'surprise', label: 'Final Surprise', icon: Gift },
  { id: 'global', label: 'Global Settings', icon: Globe },
  { id: 'security', label: 'Security & Setup', icon: Shield },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  authToken,
  expiresAt,
  envControlled,
  onSessionExpired,
  onLogout,
  onExitToPublic,
  onPublishedUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabId>('hero');
  const [draft, setDraft] = useState<BirthdayCMSContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [remainingMinutes, setRemainingMinutes] = useState<number>(30);

  // My Heart Gallery Private State
  const [heartImagesDraft, setHeartImagesDraft] = useState<PrivatePhotoItem[]>([]);
  const [heartSongsDraft, setHeartSongsDraft] = useState<HeartSongItem[]>([]);
  const [heartPlaylistsDraft, setHeartPlaylistsDraft] = useState<HeartPlaylistItem[]>([]);
  const [heartDefaultPlaylistId, setHeartDefaultPlaylistId] = useState<string>('playlist-default');
  const [heartMeta, setHeartMeta] = useState<HeartGalleryMetaState>({
    configured: false,
    envControlled: false,
    sessionTtlMinutes: 60,
    rahatBirthdayDate: '',
    nasifaBirthdayDate: '',
  });

  // Change Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPwdFields, setShowPwdFields] = useState(false);
  const [pwdStatus, setPwdStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    const checkExpiry = () => {
      const diff = expiresAt - Date.now();
      if (diff <= 0) {
        onSessionExpired();
        return;
      }
      setRemainingMinutes(Math.max(1, Math.ceil(diff / 60000)));
    };
    checkExpiry();
    const interval = window.setInterval(checkExpiry, 15000);
    return () => window.clearInterval(interval);
  }, [expiresAt, onSessionExpired]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/admin/content', {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
      fetch('/api/admin/heart-gallery', {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    ])
      .then(async ([contentRes, heartRes]) => {
        if (contentRes.status === 401 || heartRes.status === 401) {
          onSessionExpired();
          return;
        }
        const contentData = await contentRes.json();
        const heartData = heartRes.ok ? await heartRes.json() : null;
        if (!active) return;
        setDraft(contentData.draft || contentData.published);
        if (heartData) {
          setHeartImagesDraft(heartData.draftImages || []);
          setHeartSongsDraft(heartData.songs || []);
          setHeartPlaylistsDraft(heartData.playlists || []);
          setHeartDefaultPlaylistId(heartData.defaultPlaylistId || 'playlist-default');
          setHeartMeta({
            configured: Boolean(heartData.configured),
            envControlled: Boolean(heartData.envControlled),
            sessionTtlMinutes:
              typeof heartData.sessionTtlMinutes === 'number' ? heartData.sessionTtlMinutes : 60,
            rahatBirthdayDate: heartData.rahatBirthdayDate || '',
            nasifaBirthdayDate: heartData.nasifaBirthdayDate || '',
          });
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setErrorMessage('Failed to load website content.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authToken, onSessionExpired]);

  const updateDraft = (updater: (prev: BirthdayCMSContent) => BirthdayCMSContent) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return updater(prev);
    });
    setHasUnsavedChanges(true);
    setStatusMessage(null);
  };

  const updateHeartImages = (updater: (prev: PrivatePhotoItem[]) => PrivatePhotoItem[]) => {
    setHeartImagesDraft((prev) => updater(prev));
    setHasUnsavedChanges(true);
    setStatusMessage(null);
  };

  const updateHeartSongs = (updater: (prev: HeartSongItem[]) => HeartSongItem[]) => {
    setHeartSongsDraft((prev) => updater(prev));
    setHasUnsavedChanges(true);
    setStatusMessage(null);
  };

  const updateHeartPlaylists = (
    updater: (prev: HeartPlaylistItem[]) => HeartPlaylistItem[]
  ) => {
    setHeartPlaylistsDraft((prev) => updater(prev));
    setHasUnsavedChanges(true);
    setStatusMessage(null);
  };

  const handleSetDefaultPlaylistId = (id: string) => {
    setHeartDefaultPlaylistId(id);
    setHasUnsavedChanges(true);
    setStatusMessage(null);
  };

  const handleSave = async (publish: boolean) => {
    if (!draft || saving) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const [contentRes, heartRes, musicRes] = await Promise.all([
        fetch('/api/admin/content', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ draft, publish }),
        }),
        fetch('/api/admin/heart-gallery/images', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            draftImages: heartImagesDraft.map((img) => ({
              id: img.id,
              filename: img.filename,
              width: img.width ?? undefined,
              height: img.height ?? undefined,
              aspectRatio: img.aspectRatio ?? undefined,
              aspectLabel: img.aspectLabel ?? undefined,
            })),
            publish,
          }),
        }),
        fetch('/api/admin/heart-gallery/music', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            songs: heartSongsDraft,
            playlists: heartPlaylistsDraft,
            defaultPlaylistId: heartDefaultPlaylistId,
          }),
        }),
      ]);

      if (contentRes.status === 401 || heartRes.status === 401 || musicRes.status === 401) {
        onSessionExpired();
        return;
      }

      const data = await contentRes.json();
      if (!contentRes.ok || !heartRes.ok || !musicRes.ok) {
        setErrorMessage(data.error || 'Could not save changes.');
        setSaving(false);
        return;
      }

      const heartData = await heartRes.json();
      const musicData = await musicRes.json();
      setDraft(data.draft);
      if (heartData?.draftImages) {
        setHeartImagesDraft(heartData.draftImages);
      }
      if (musicData?.songs) {
        setHeartSongsDraft(musicData.songs);
      }
      if (musicData?.playlists) {
        setHeartPlaylistsDraft(musicData.playlists);
      }
      if (musicData?.defaultPlaylistId) {
        setHeartDefaultPlaylistId(musicData.defaultPlaylistId);
      }
      if (publish && data.published) {
        onPublishedUpdate(data.published);
      }
      setHasUnsavedChanges(false);
      setStatusMessage(
        publish ? 'Published live to the public website.' : 'Draft saved on server.'
      );
    } catch {
      setErrorMessage('Network error while saving content.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdStatus(null);
    if (newPassword.length < 8) {
      setPwdStatus({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwdStatus({ type: 'err', text: 'New passwords do not match.' });
      return;
    }

    setChangingPwd(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (res.status === 401 && res.headers.get('content-type')?.includes('json')) {
        const data = await res.json();
        setPwdStatus({ type: 'err', text: data.error || 'Current password is incorrect.' });
        setChangingPwd(false);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setPwdStatus({ type: 'err', text: data.error || 'Failed to update password.' });
      } else {
        setPwdStatus({ type: 'ok', text: 'Admin password updated successfully.' });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      }
    } catch {
      setPwdStatus({ type: 'err', text: 'Network error while updating password.' });
    } finally {
      setChangingPwd(false);
    }
  };

  if (loading || !draft) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F0] text-[#493C32]">
        <p className="font-serif text-xl italic">Loading private studio...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#493C32]">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#C6A46A]/35 bg-[#FFFEFA]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitToPublic}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#C6A46A]/45 bg-[#FAF7F0] px-3.5 py-1.5 text-xs font-medium text-[#493C32] transition-colors hover:bg-[#F3EBDD]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
              <span>View Public Site</span>
            </button>
            <div>
              <h1 className="font-serif text-lg font-medium text-[#493C32] sm:text-xl">
                Private CMS Studio
              </h1>
              <p className="text-[11px] text-[#726155]">
                {hasUnsavedChanges ? 'Unsaved draft edits' : 'All changes synced'} · Session expires
                in ~{remainingMinutes}m
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#FFFEFA] px-4 py-1.5 text-xs font-medium text-[#493C32] transition-colors hover:bg-[#F3EBDD]"
            >
              <Eye className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={saving}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#FAF7F0] px-4 py-1.5 text-xs font-medium text-[#493C32] transition-colors hover:bg-[#F3EBDD] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={saving}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#493C32] px-5 py-1.5 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#3A2F27] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Publishing...' : 'Save & Publish'}</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] px-3.5 py-1.5 text-xs font-medium text-[#7F2D2D] transition-colors hover:bg-[#FAEAEA]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {(statusMessage || errorMessage) && (
          <div className="border-t border-[#C6A46A]/20 bg-[#FAF7F0] px-4 py-2 text-center text-xs sm:px-6">
            {statusMessage && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#3C6A46]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {statusMessage}
              </span>
            )}
            {errorMessage && <span className="font-medium text-[#7F2D2D]">{errorMessage}</span>}
          </div>
        )}
      </header>

      {/* Main Layout */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-7 sm:px-6 lg:grid-cols-12 lg:gap-8">
        {/* Navigation Sidebar */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="CMS Sections"
            className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-4 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border border-[#C6A46A]/55 bg-[#FFFEFA] text-[#493C32] shadow-xs'
                      : 'text-[#726155] hover:bg-[#F3EBDD]/70 hover:text-[#493C32]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-[#96763E]' : 'text-[#726155]'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Section Editor */}
        <main className="lg:col-span-9">
          {activeTab === 'visibility' && (
            <SectionVisibilityPanel draft={draft} onUpdate={updateDraft} />
          )}

          {activeTab === 'gallery' && (
            <GalleryManagerPanel draft={draft} authToken={authToken} onUpdate={updateDraft} />
          )}

          {activeTab === 'heartGallery' && (
            <MyHeartGalleryManagerPanel
              draft={draft}
              authToken={authToken}
              images={heartImagesDraft}
              songs={heartSongsDraft}
              playlists={heartPlaylistsDraft}
              defaultPlaylistId={heartDefaultPlaylistId}
              meta={heartMeta}
              onUpdateContent={updateDraft}
              onUpdateImages={updateHeartImages}
              onUpdateSongs={updateHeartSongs}
              onUpdatePlaylists={updateHeartPlaylists}
              onSetDefaultPlaylistId={handleSetDefaultPlaylistId}
              onMetaUpdated={(next) => setHeartMeta((prev) => ({ ...prev, ...next }))}
              onPublishAll={() => handleSave(true)}
              saving={saving}
            />
          )}

          {activeTab === 'hero' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
                <h2 className="font-serif text-2xl font-medium text-[#493C32]">
                  Birthday Hero Section
                </h2>
                <p className="mt-1 text-sm text-[#726155]">
                  Update the hero headline, recipient name, nickname, image, and birthday wish card.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Recipient Full Name
                    </label>
                    <input
                      type="text"
                      value={draft.recipient.fullName}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          recipient: { ...prev.recipient, fullName: e.target.value },
                          welcome: { ...prev.welcome, fullName: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Nickname / Hero Name Tag
                    </label>
                    <input
                      type="text"
                      value={draft.hero.nameTag}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, nameTag: e.target.value },
                          recipient: { ...prev.recipient, displayName: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Main Hero Heading
                    </label>
                    <input
                      type="text"
                      value={draft.hero.heading}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, heading: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Hero Subtitle
                    </label>
                    <textarea
                      rows={2}
                      value={draft.hero.subtitle}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, subtitle: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <MediaUploadField
                      label="Hero Photograph"
                      value={draft.hero.heroImage}
                      onChange={(url) =>
                        updateDraft((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, heroImage: url },
                        }))
                      }
                      authToken={authToken}
                      accept="image/*"
                    />
                  </div>
                </div>

                <div className="mt-6 border-t border-[#C6A46A]/25 pt-5">
                  <h3 className="font-serif text-lg font-medium text-[#493C32]">
                    Birthday Wish Card
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                        Card Title
                      </label>
                      <input
                        type="text"
                        value={draft.hero.wishCard.heading}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              wishCard: { ...prev.hero.wishCard, heading: e.target.value },
                            },
                          }))
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                        Signed From Line
                      </label>
                      <input
                        type="text"
                        value={draft.hero.wishCard.fromLine}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              wishCard: { ...prev.hero.wishCard, fromLine: e.target.value },
                            },
                          }))
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                        Birthday Wish Message
                      </label>
                      <textarea
                        rows={3}
                        value={draft.hero.wishCard.body}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              wishCard: { ...prev.hero.wishCard, body: e.target.value },
                            },
                          }))
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Opening Welcome Curtain Fields */}
              <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
                <h2 className="font-serif text-2xl font-medium text-[#493C32]">
                  Opening Welcome Screen
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Opening Kicker
                    </label>
                    <input
                      type="text"
                      value={draft.welcome.kicker}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          welcome: { ...prev.welcome, kicker: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Handwritten Salutation
                    </label>
                    <input
                      type="text"
                      value={draft.welcome.salutation}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          welcome: { ...prev.welcome, salutation: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Opening Subtitle
                    </label>
                    <input
                      type="text"
                      value={draft.welcome.subtitle}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          welcome: { ...prev.welcome, subtitle: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Opening Button Label
                    </label>
                    <input
                      type="text"
                      value={draft.welcome.ctaLabel}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          welcome: { ...prev.welcome, ctaLabel: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'letter' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C6A46A]/25 pb-4">
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-[#493C32]">
                      Love Letter Manager
                    </h2>
                    <p className="mt-1 text-sm text-[#726155]">
                      Full Bangla, English, and emoji preservation. Edit existing paragraphs, add new
                      ones, or reorder cleanly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        letter: {
                          ...prev.letter,
                          paragraphs: [...prev.letter.paragraphs, ''],
                        },
                      }))
                    }
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#493C32] px-5 py-2 text-xs font-medium text-[#FAF7F0] hover:bg-[#3A2F27]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Paragraph</span>
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Letter Title
                    </label>
                    <input
                      type="text"
                      value={draft.letter.envelopeHeading}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          letter: { ...prev.letter, envelopeHeading: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Closing Signature
                    </label>
                    <input
                      type="text"
                      value={draft.letter.closingSignature}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          letter: { ...prev.letter, closingSignature: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Section Kicker
                    </label>
                    <input
                      type="text"
                      value={draft.letter.kicker}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          letter: { ...prev.letter, kicker: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Envelope Button Label
                    </label>
                    <input
                      type="text"
                      value={draft.letter.openButton}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          letter: { ...prev.letter, openButton: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Envelope Subtext
                    </label>
                    <input
                      type="text"
                      value={draft.letter.envelopeSubtext}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          letter: { ...prev.letter, envelopeSubtext: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {draft.letter.paragraphs.map((para, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-5 shadow-xs"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium tracking-wider text-[#96763E] uppercase">
                        Paragraph {idx + 1}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            updateDraft((prev) => {
                              const next = [...prev.letter.paragraphs];
                              const [moved] = next.splice(idx, 1);
                              next.splice(idx - 1, 0, moved);
                              return { ...prev, letter: { ...prev.letter, paragraphs: next } };
                            })
                          }
                          aria-label="Move paragraph up"
                          className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full border border-[#C6A46A]/40 text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.letter.paragraphs.length - 1}
                          onClick={() =>
                            updateDraft((prev) => {
                              const next = [...prev.letter.paragraphs];
                              const [moved] = next.splice(idx, 1);
                              next.splice(idx + 1, 0, moved);
                              return { ...prev, letter: { ...prev.letter, paragraphs: next } };
                            })
                          }
                          aria-label="Move paragraph down"
                          className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full border border-[#C6A46A]/40 text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              letter: {
                                ...prev.letter,
                                paragraphs: prev.letter.paragraphs.filter((_, i) => i !== idx),
                              },
                            }))
                          }
                          aria-label="Delete paragraph"
                          className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] text-[#7F2D2D] hover:bg-[#FAEAEA]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={Math.max(2, Math.min(7, Math.ceil(para.length / 80)))}
                      value={para}
                      onChange={(e) =>
                        updateDraft((prev) => {
                          const next = [...prev.letter.paragraphs];
                          next[idx] = e.target.value;
                          return { ...prev, letter: { ...prev.letter, paragraphs: next } };
                        })
                      }
                      style={{ fontFamily: 'var(--font-bengali)' }}
                      className="w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-4 py-3 text-[15px] leading-relaxed text-[#493C32]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'story' && (
            <StoryManagerPanel draft={draft} authToken={authToken} onUpdate={updateDraft} />
          )}

          {activeTab === 'memories' && (
            <MemoriesManagerPanel draft={draft} authToken={authToken} onUpdate={updateDraft} />
          )}

          {activeTab === 'music' && (
            <MusicManagerPanel draft={draft} authToken={authToken} onUpdate={updateDraft} />
          )}

          {activeTab === 'celebration' && (
            <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C6A46A]/25 pb-4">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-[#493C32]">
                    Birthday Celebration Manager
                  </h2>
                  <p className="mt-1 text-sm text-[#726155]">
                    Customize the cake text, birthday wishes, visual style, and celebration animations.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#493C32]">
                  <input
                    type="checkbox"
                    checked={draft.celebration.animationsEnabled}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        celebration: { ...prev.celebration, animationsEnabled: e.target.checked },
                      }))
                    }
                    className="h-4 w-4 accent-[#96763E]"
                  />
                  <span>Enable Animations</span>
                </label>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={draft.celebration.heading}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        celebration: { ...prev.celebration, heading: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Cake Inscription Text
                  </label>
                  <input
                    type="text"
                    value={draft.celebration.cakeLabel}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        celebration: { ...prev.celebration, cakeLabel: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Celebration Subtitle
                  </label>
                  <textarea
                    rows={2}
                    value={draft.celebration.subtitle}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        celebration: { ...prev.celebration, subtitle: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Number of Candles (1–7)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={draft.celebration.candleCount}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        celebration: {
                          ...prev.celebration,
                          candleCount: Math.max(1, Math.min(7, Number(e.target.value) || 5)),
                        },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Wish Button Label
                  </label>
                  <input
                    type="text"
                    value={draft.celebration.wishButton}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        celebration: { ...prev.celebration, wishButton: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Wish Revealed Title
                  </label>
                  <input
                    type="text"
                    value={draft.celebration.wishGrantedTitle}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        celebration: { ...prev.celebration, wishGrantedTitle: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Birthday Wish Message
                  </label>
                  <textarea
                    rows={3}
                    value={draft.celebration.wishGrantedMessage}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        celebration: { ...prev.celebration, wishGrantedMessage: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <MediaUploadField
                    label="Custom Celebration Visual (Optional — replaces SVG cake)"
                    value={draft.celebration.celebrationImage}
                    onChange={(url) =>
                      updateDraft((prev) => ({
                        ...prev,
                        celebration: { ...prev.celebration, celebrationImage: url },
                      }))
                    }
                    authToken={authToken}
                    accept="image/*"
                    helperText="Leave empty to keep the interactive animated birthday cake with candles."
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'surprise' && (
            <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C6A46A]/25 pb-4">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-[#493C32]">
                    Final Surprise Manager
                  </h2>
                  <p className="mt-1 text-sm text-[#726155]">
                    Edit the gift box title, closing message, signature, surprise image, and
                    animations.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#493C32]">
                  <input
                    type="checkbox"
                    checked={draft.finalSurprise.animationsEnabled}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        finalSurprise: {
                          ...prev.finalSurprise,
                          animationsEnabled: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 accent-[#96763E]"
                  />
                  <span>Enable Animations</span>
                </label>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Gift Box Heading
                  </label>
                  <input
                    type="text"
                    value={draft.finalSurprise.heading}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        finalSurprise: { ...prev.finalSurprise, heading: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Button Label
                  </label>
                  <input
                    type="text"
                    value={draft.finalSurprise.buttonLabel}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        finalSurprise: { ...prev.finalSurprise, buttonLabel: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Final Surprise Message (one line per paragraph)
                  </label>
                  <textarea
                    rows={5}
                    value={draft.finalSurprise.messageLines.join('\n')}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        finalSurprise: {
                          ...prev.finalSurprise,
                          messageLines: e.target.value.split('\n'),
                        },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm leading-relaxed text-[#493C32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Closing Signature
                  </label>
                  <input
                    type="text"
                    value={draft.finalSurprise.signatureLine}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        finalSurprise: { ...prev.finalSurprise, signatureLine: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Sender Line
                  </label>
                  <input
                    type="text"
                    value={draft.finalSurprise.senderLine}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        finalSurprise: { ...prev.finalSurprise, senderLine: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <MediaUploadField
                    label="Final Surprise Keepsake Image (Optional)"
                    value={draft.finalSurprise.surpriseImage}
                    onChange={(url) =>
                      updateDraft((prev) => ({
                        ...prev,
                        finalSurprise: { ...prev.finalSurprise, surpriseImage: url },
                      }))
                    }
                    authToken={authToken}
                    accept="image/*"
                    helperText="Displayed softly inside the opened gift box above your final message."
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'global' && (
            <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
              <h2 className="font-serif text-2xl font-medium text-[#493C32]">
                Global Website Settings
              </h2>
              <p className="mt-1 text-sm text-[#726155]">
                Configure website title, recipient &amp; sender identity, luxury theme preset,
                typography, background images, and footer text.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Browser Website Title
                  </label>
                  <input
                    type="text"
                    value={draft.global.siteTitle}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        global: { ...prev.global, siteTitle: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Recipient Full Name
                  </label>
                  <input
                    type="text"
                    value={draft.recipient.fullName}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        recipient: { ...prev.recipient, fullName: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Recipient Nickname
                  </label>
                  <input
                    type="text"
                    value={draft.recipient.nickname}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        recipient: { ...prev.recipient, nickname: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Sender Name
                  </label>
                  <input
                    type="text"
                    value={draft.sender.name}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        sender: { ...prev.sender, name: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Theme Palette
                  </label>
                  <select
                    value={draft.global.themePreset}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        global: { ...prev.global, themePreset: e.target.value as ThemePreset },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  >
                    <option value="ivory-champagne">Warm Ivory &amp; Champagne Gold</option>
                    <option value="blush-pearl">Blush Rose &amp; Pearl</option>
                    <option value="warm-parchment">Warm Parchment &amp; Antique Bronze</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Editorial Heading Font
                  </label>
                  <select
                    value={draft.global.headingFont}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        global: {
                          ...prev.global,
                          headingFont: e.target.value as HeadingFontChoice,
                        },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  >
                    <option value="cormorant">Cormorant Garamond</option>
                    <option value="playfair">Playfair Display</option>
                    <option value="fraunces">Fraunces</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Body Typography
                  </label>
                  <select
                    value={draft.global.bodyFont}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        global: { ...prev.global, bodyFont: e.target.value as BodyFontChoice },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  >
                    <option value="jakarta">Plus Jakarta Sans</option>
                    <option value="lora">Lora Serif</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Footer Text
                  </label>
                  <input
                    type="text"
                    value={draft.global.footerText}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        global: { ...prev.global, footerText: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <MediaUploadField
                    label="Welcome Screen Subtle Backdrop (Optional)"
                    value={draft.global.welcomeBackgroundImage}
                    onChange={(url) =>
                      updateDraft((prev) => ({
                        ...prev,
                        global: { ...prev.global, welcomeBackgroundImage: url },
                      }))
                    }
                    authToken={authToken}
                    accept="image/*"
                  />
                </div>

                <div className="sm:col-span-2">
                  <MediaUploadField
                    label="Hero Section Subtle Backdrop (Optional)"
                    value={draft.global.heroBackgroundImage}
                    onChange={(url) =>
                      updateDraft((prev) => ({
                        ...prev,
                        global: { ...prev.global, heroBackgroundImage: url },
                      }))
                    }
                    authToken={authToken}
                    accept="image/*"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
                <h2 className="font-serif text-2xl font-medium text-[#493C32]">
                  Change Admin Password
                </h2>
                <p className="mt-1 text-sm text-[#726155]">
                  Passwords are hashed with scrypt on the server and never stored in plain text.
                </p>

                {envControlled ? (
                  <div className="mt-5 rounded-xl border border-[#C6A46A]/35 bg-[#FAF7F0] p-4 text-sm text-[#493C32]">
                    Your admin password is currently controlled by the{' '}
                    <code className="font-mono text-xs">ADMIN_PASSWORD</code> environment secret. To
                    update it, edit <code className="font-mono text-xs">ADMIN_PASSWORD</code> in
                    your hosting Environment Secrets panel and restart the server.
                  </div>
                ) : (
                  <form onSubmit={handleChangePassword} className="mt-5 max-w-md space-y-4">
                    <div>
                      <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                        Current Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          type={showPwdFields ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] py-2.5 pr-10 pl-3.5 text-sm text-[#493C32]"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwdFields((prev) => !prev)}
                          aria-label={showPwdFields ? 'Hide passwords' : 'Show passwords'}
                          className="absolute top-1/2 right-2 -translate-y-1/2 p-1.5 text-[#726155]"
                        >
                          {showPwdFields ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                        New Password (min 8 chars)
                      </label>
                      <input
                        type={showPwdFields ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                        Confirm New Password
                      </label>
                      <input
                        type={showPwdFields ? 'text' : 'password'}
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                        required
                      />
                    </div>

                    {pwdStatus && (
                      <p
                        className={`text-xs font-medium ${
                          pwdStatus.type === 'ok' ? 'text-[#3C6A46]' : 'text-[#7F2D2D]'
                        }`}
                      >
                        {pwdStatus.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={changingPwd}
                      className="inline-flex min-h-[44px] items-center rounded-full bg-[#493C32] px-6 py-2.5 text-xs font-medium text-[#FAF7F0] hover:bg-[#3A2F27] disabled:opacity-60"
                    >
                      {changingPwd ? 'Updating...' : 'Update Password'}
                    </button>
                  </form>
                )}
              </div>

              <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
                <h3 className="font-serif text-xl font-medium text-[#493C32]">
                  Authentication &amp; Persistence Setup Guide
                </h3>
                <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#726155]">
                  <p>
                    <strong className="text-[#493C32]">1. Hidden Entry:</strong> Tap{' '}
                    <code className="font-mono text-xs">© 2026</code> in the website footer, then
                    tap <code className="font-mono text-xs">®</code> within 10 seconds.
                  </p>
                  <p>
                    <strong className="text-[#493C32]">2. Environment Variables:</strong> Set{' '}
                    <code className="font-mono text-xs">ADMIN_PASSWORD</code> in your environment
                    secrets (optional) to override the in-app password, and optionally{' '}
                    <code className="font-mono text-xs">ADMIN_SESSION_SECRET</code> for stable
                    signing keys across server restarts.
                  </p>
                  <p>
                    <strong className="text-[#493C32]">3. Persistent Storage:</strong> All published
                    text, draft edits, and uploaded photos or MP3 files are persisted on the server
                    under <code className="font-mono text-xs">data/cms-content.json</code> and{' '}
                    <code className="font-mono text-xs">data/uploads/</code> so changes remain
                    live across refreshes and devices.
                  </p>
                  <p>
                    <strong className="text-[#493C32]">4. Session &amp; Rate Limiting:</strong>{' '}
                    Admin sessions expire automatically after 30 minutes and failed login attempts
                    are rate-limited after 5 tries.
                  </p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Live Full-Site Draft Preview Overlay */}
      {showPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Live Draft Preview"
          className="fixed inset-0 z-50 flex flex-col bg-[#FAF7F0]"
        >
          <div className="flex items-center justify-between border-b border-[#C6A46A]/40 bg-[#FFFEFA] px-5 py-3 shadow-xs">
            <span className="font-serif text-lg font-medium text-[#493C32]">
              Live Draft Preview (Unpublished edits included)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSave(true);
                  setShowPreview(false);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#493C32] px-4 py-1.5 text-xs font-medium text-[#FAF7F0] hover:bg-[#3A2F27]"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Publish Now</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                aria-label="Close preview"
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[#C6A46A]/40 text-[#493C32] hover:bg-[#F3EBDD]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            <PublicSiteExperience
              content={draft}
              isPreview
              previewToken={authToken}
              previewHeartPhotos={heartImagesDraft}
              previewHeartSongs={heartSongsDraft}
              previewHeartPlaylists={heartPlaylistsDraft}
              previewHeartDefaultPlaylistId={heartDefaultPlaylistId}
            />
          </div>
        </div>
      )}
    </div>
  );
};
