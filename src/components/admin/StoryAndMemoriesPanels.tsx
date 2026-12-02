import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import type { BirthdayCMSContent, MemoryItem, TimelineChapter } from '../../data/birthdayContent';
import { MediaUploadField } from './MediaUploadField';

interface PanelProps {
  draft: BirthdayCMSContent;
  authToken: string;
  onUpdate: (updater: (prev: BirthdayCMSContent) => BirthdayCMSContent) => void;
}

export const StoryManagerPanel: React.FC<PanelProps> = ({ draft, authToken, onUpdate }) => {
  const chapters = draft.story.chapters;

  const updateChapter = (index: number, patch: Partial<TimelineChapter>) => {
    onUpdate((prev) => {
      const next = [...prev.story.chapters];
      next[index] = { ...next[index], ...patch };
      return { ...prev, story: { ...prev.story, chapters: next } };
    });
  };

  const moveChapter = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= chapters.length) return;
    onUpdate((prev) => {
      const next = [...prev.story.chapters];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      const renumbered = next.map((ch, idx) => ({
        ...ch,
        number: String(idx + 1).padStart(2, '0'),
      }));
      return { ...prev, story: { ...prev.story, chapters: renumbered } };
    });
  };

  const addChapter = () => {
    onUpdate((prev) => {
      const nextNum = String(prev.story.chapters.length + 1).padStart(2, '0');
      const created: TimelineChapter = {
        id: `chapter-${Date.now()}`,
        number: nextNum,
        title: 'New Chapter',
        dateLabel: 'Add a date or moment',
        summary: 'Write the story of this moment here.',
        notePlaceholder: '',
        photo: '',
      };
      return {
        ...prev,
        story: { ...prev.story, chapters: [...prev.story.chapters, created] },
      };
    });
  };

  const deleteChapter = (index: number) => {
    onUpdate((prev) => {
      const next = prev.story.chapters
        .filter((_, idx) => idx !== index)
        .map((ch, idx) => ({ ...ch, number: String(idx + 1).padStart(2, '0') }));
      return { ...prev, story: { ...prev.story, chapters: next } };
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C6A46A]/25 pb-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#493C32]">Our Story Timeline</h2>
            <p className="mt-1 text-sm text-[#726155]">
              Add, edit, reorder, or attach photographs to your timeline chapters.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#493C32]">
              <input
                type="checkbox"
                checked={draft.sectionVisibility.ourStory}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    sectionVisibility: {
                      ...prev.sectionVisibility,
                      ourStory: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-[#96763E]"
              />
              <span>Show on Public Site</span>
            </label>
            <button
              type="button"
              onClick={addChapter}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#493C32] px-5 py-2 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#3A2F27]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Chapter</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Section Kicker
            </label>
            <input
              type="text"
              value={draft.story.kicker}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  story: { ...prev.story, kicker: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Section Heading
            </label>
            <input
              type="text"
              value={draft.story.heading}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  story: { ...prev.story, heading: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Section Subtitle
            </label>
            <textarea
              rows={2}
              value={draft.story.subtitle}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  story: { ...prev.story, subtitle: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {chapters.map((chapter, index) => (
          <div
            key={chapter.id}
            className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C6A46A]/20 pb-3">
              <span className="font-serif text-lg font-medium text-[#96763E]">
                Chapter {chapter.number}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveChapter(index, -1)}
                  disabled={index === 0}
                  aria-label="Move chapter up"
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[#C6A46A]/40 text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveChapter(index, 1)}
                  disabled={index === chapters.length - 1}
                  aria-label="Move chapter down"
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[#C6A46A]/40 text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteChapter(index)}
                  aria-label="Delete chapter"
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] text-[#7F2D2D] hover:bg-[#FAEAEA]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                  Title
                </label>
                <input
                  type="text"
                  value={chapter.title}
                  onChange={(e) => updateChapter(index, { title: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                  Date / Moment Label
                </label>
                <input
                  type="text"
                  value={chapter.dateLabel}
                  onChange={(e) => updateChapter(index, { dateLabel: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={chapter.summary}
                  onChange={(e) => updateChapter(index, { summary: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                  Personal Footnote (Optional)
                </label>
                <input
                  type="text"
                  value={chapter.notePlaceholder}
                  onChange={(e) => updateChapter(index, { notePlaceholder: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                />
              </div>
              <div className="sm:col-span-2">
                <MediaUploadField
                  label="Chapter Photograph (Optional)"
                  value={chapter.photo || ''}
                  onChange={(url) => updateChapter(index, { photo: url })}
                  authToken={authToken}
                  accept="image/*"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const MemoriesManagerPanel: React.FC<PanelProps> = ({ draft, authToken, onUpdate }) => {
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const [batchUploading, setBatchUploading] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);

  const items = draft.memories.items;

  const updateItem = (index: number, patch: Partial<MemoryItem>) => {
    onUpdate((prev) => {
      const next = [...prev.memories.items];
      next[index] = { ...next[index], ...patch };
      return { ...prev, memories: { ...prev.memories, items: next } };
    });
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    onUpdate((prev) => {
      const next = [...prev.memories.items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, memories: { ...prev.memories, items: next } };
    });
  };

  const deleteItem = (index: number) => {
    onUpdate((prev) => ({
      ...prev,
      memories: {
        ...prev.memories,
        items: prev.memories.items.filter((_, idx) => idx !== index),
      },
    }));
  };

  const addBlankFrame = () => {
    onUpdate((prev) => {
      const nextIndex = prev.memories.items.length + 1;
      const newItem: MemoryItem = {
        id: `memory-${Date.now()}`,
        title: `Special Moment ${nextIndex}`,
        caption: 'Add a caption for this memory.',
        dateLabel: `Frame ${String(nextIndex).padStart(2, '0')}`,
        variant: nextIndex % 2 === 1 ? 'polaroid' : 'editorial',
        aspect: 'landscape',
        artMotif: 'botanical',
      };
      return {
        ...prev,
        memories: { ...prev.memories, items: [...prev.memories.items, newItem] },
      };
    });
  };

  const handleMultiUpload = async (fileList: FileList) => {
    if (!fileList || fileList.length === 0) return;
    setBatchError(null);
    setBatchUploading(true);
    try {
      const formData = new FormData();
      Array.from(fileList).forEach((file) => {
        formData.append('files', file);
      });

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setBatchError(data.error || 'Could not upload selected photos.');
        setBatchUploading(false);
        return;
      }

      const uploadedFiles = (data.files || []) as Array<{ url: string; originalName: string }>;
      onUpdate((prev) => {
        const currentCount = prev.memories.items.length;
        const added: MemoryItem[] = uploadedFiles.map((f, idx) => {
          const cleanName = f.originalName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
          const frameNum = currentCount + idx + 1;
          return {
            id: `memory-${Date.now()}-${idx}`,
            title: cleanName || `Memory ${frameNum}`,
            caption: 'A cherished moment together.',
            dateLabel: `Frame ${String(frameNum).padStart(2, '0')}`,
            image: f.url,
            variant: frameNum % 2 === 1 ? 'polaroid' : 'editorial',
            aspect: 'landscape',
          };
        });
        return {
          ...prev,
          memories: {
            ...prev.memories,
            items: [...prev.memories.items, ...added],
          },
        };
      });
    } catch {
      setBatchError('Network error while uploading multiple photos.');
    } finally {
      setBatchUploading(false);
      if (multiInputRef.current) {
        multiInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C6A46A]/25 pb-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#493C32]">Photos &amp; Memories</h2>
            <p className="mt-1 text-sm text-[#726155]">
              Upload multiple photos at once, replace existing frames, edit captions, and reorder.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#493C32]">
              <input
                type="checkbox"
                checked={draft.sectionVisibility.ourMemories}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    sectionVisibility: {
                      ...prev.sectionVisibility,
                      ourMemories: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-[#96763E]"
              />
              <span>Show on Public Site</span>
            </label>
            <input
              ref={multiInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) handleMultiUpload(e.target.files);
              }}
            />
            <button
              type="button"
              onClick={() => multiInputRef.current?.click()}
              disabled={batchUploading}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#493C32] px-5 py-2 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#3A2F27] disabled:opacity-60"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{batchUploading ? 'Uploading...' : 'Upload Multiple Photos'}</span>
            </button>
            <button
              type="button"
              onClick={addBlankFrame}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#FAF7F0] px-4 py-2 text-xs font-medium text-[#493C32] transition-colors hover:bg-[#F3EBDD]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Frame</span>
            </button>
          </div>
        </div>

        {batchError && <p className="mt-3 text-xs text-[#7F2D2D]">{batchError}</p>}

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Section Kicker
            </label>
            <input
              type="text"
              value={draft.memories.kicker}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  memories: { ...prev.memories, kicker: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Section Heading
            </label>
            <input
              type="text"
              value={draft.memories.heading}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  memories: { ...prev.memories, heading: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Section Subtitle
            </label>
            <textarea
              rows={2}
              value={draft.memories.subtitle}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  memories: { ...prev.memories, subtitle: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {items.map((item, index) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#C6A46A]/20 pb-3">
              <span className="font-serif text-lg font-medium text-[#96763E]">
                Memory #{index + 1}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveItem(index, -1)}
                  disabled={index === 0}
                  aria-label="Move photo up"
                  className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#C6A46A]/40 text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(index, 1)}
                  disabled={index === items.length - 1}
                  aria-label="Move photo down"
                  className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#C6A46A]/40 text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteItem(index)}
                  aria-label="Delete memory"
                  className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] text-[#7F2D2D] hover:bg-[#FAEAEA]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-3.5">
              <MediaUploadField
                label="Photograph"
                value={item.image || ''}
                onChange={(url) => updateItem(index, { image: url || undefined })}
                authToken={authToken}
                accept="image/*"
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Title
                  </label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateItem(index, { title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3 py-2 text-sm text-[#493C32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Frame / Date Label
                  </label>
                  <input
                    type="text"
                    value={item.dateLabel}
                    onChange={(e) => updateItem(index, { dateLabel: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3 py-2 text-sm text-[#493C32]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                  Caption
                </label>
                <textarea
                  rows={2}
                  value={item.caption}
                  onChange={(e) => updateItem(index, { caption: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3 py-2 text-sm text-[#493C32]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Frame Style
                  </label>
                  <select
                    value={item.variant}
                    onChange={(e) =>
                      updateItem(index, { variant: e.target.value as 'polaroid' | 'editorial' })
                    }
                    className="mt-1 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3 py-2 text-sm text-[#493C32]"
                  >
                    <option value="polaroid">Polaroid</option>
                    <option value="editorial">Editorial Card</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    Fallback Motif
                  </label>
                  <select
                    value={item.artMotif || 'botanical'}
                    onChange={(e) =>
                      updateItem(index, {
                        artMotif: e.target.value as 'botanical' | 'letters' | 'constellation',
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3 py-2 text-sm text-[#493C32]"
                  >
                    <option value="botanical">Pressed Rose</option>
                    <option value="letters">Love Letter</option>
                    <option value="constellation">Sky Constellation</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
