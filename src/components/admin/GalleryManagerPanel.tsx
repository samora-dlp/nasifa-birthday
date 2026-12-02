import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  ImagePlus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { BirthdayCMSContent, GalleryImageItem } from '../../data/birthdayContent';

interface GalleryManagerPanelProps {
  draft: BirthdayCMSContent;
  authToken: string;
  onUpdate: (updater: (prev: BirthdayCMSContent) => BirthdayCMSContent) => void;
}

export const GalleryManagerPanel: React.FC<GalleryManagerPanelProps> = ({
  draft,
  authToken,
  onUpdate,
}) => {
  const multiUploadRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dropzoneActive, setDropzoneActive] = useState(false);

  const images = draft.gallery.images;

  const uploadFilesToServer = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return [];

    const formData = new FormData();
    files.forEach((file) => {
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
      throw new Error(data.error || 'Failed to upload images.');
    }
    return (data.files || []) as Array<{ url: string }>;
  };

  const handleMultiUpload = async (fileList: FileList | File[]) => {
    setUploadError(null);
    setUploading(true);
    try {
      const uploaded = await uploadFilesToServer(fileList);
      if (uploaded.length > 0) {
        onUpdate((prev) => {
          const added: GalleryImageItem[] = uploaded.map((u, idx) => ({
            id: `gallery-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            url: u.url,
          }));
          return {
            ...prev,
            gallery: {
              ...prev.gallery,
              images: [...prev.gallery.images, ...added],
            },
          };
        });
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (multiUploadRef.current) {
        multiUploadRef.current.value = '';
      }
    }
  };

  const handleReplaceFile = async (file: File) => {
    if (!replaceTargetId) return;
    setUploadError(null);
    setUploading(true);
    try {
      const uploaded = await uploadFilesToServer([file]);
      const nextUrl = uploaded[0]?.url;
      if (nextUrl) {
        const oldItem = images.find((i) => i.id === replaceTargetId);
        if (oldItem?.url.startsWith('/uploads/')) {
          const filename = oldItem.url.replace('/uploads/', '');
          fetch(`/api/admin/upload/${encodeURIComponent(filename)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` },
          }).catch(() => {});
        }
        onUpdate((prev) => ({
          ...prev,
          gallery: {
            ...prev.gallery,
            images: prev.gallery.images.map((item) =>
              item.id === replaceTargetId ? { ...item, url: nextUrl } : item
            ),
          },
        }));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Replace upload failed.');
    } finally {
      setUploading(false);
      setReplaceTargetId(null);
      if (replaceInputRef.current) {
        replaceInputRef.current.value = '';
      }
    }
  };

  const handleDeleteImage = (item: GalleryImageItem) => {
    if (item.url.startsWith('/uploads/')) {
      const filename = item.url.replace('/uploads/', '');
      fetch(`/api/admin/upload/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }

    onUpdate((prev) => ({
      ...prev,
      gallery: {
        ...prev.gallery,
        images: prev.gallery.images.filter((img) => img.id !== item.id),
      },
    }));
  };

  const moveImage = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= images.length ||
      toIndex >= images.length
    ) {
      return;
    }
    onUpdate((prev) => {
      const next = [...prev.gallery.images];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return {
        ...prev,
        gallery: {
          ...prev.gallery,
          images: next,
        },
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Gallery Header, Visibility & Shared Caption */}
      <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#C6A46A]/25 pb-5">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#493C32]">Our Gallery Manager</h2>
            <p className="mt-1 text-sm text-[#726155]">
              Upload multiple photos at once, drag cards to reorder, and set one shared title and
              caption for the entire gallery. When empty, the gallery stays hidden automatically.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#493C32]">
            <input
              type="checkbox"
              checked={draft.sectionVisibility.ourGallery}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  sectionVisibility: {
                    ...prev.sectionVisibility,
                    ourGallery: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 accent-[#96763E]"
            />
            <span>Section Enabled</span>
          </label>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Section Kicker
            </label>
            <input
              type="text"
              value={draft.gallery.kicker}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  gallery: { ...prev.gallery, kicker: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Common Gallery Title
            </label>
            <input
              type="text"
              value={draft.gallery.title}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  gallery: { ...prev.gallery, title: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Shared Gallery Caption (Applies to the entire gallery)
            </label>
            <textarea
              rows={2}
              value={draft.gallery.sharedCaption}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  gallery: { ...prev.gallery, sharedCaption: e.target.value },
                }))
              }
              placeholder="Some moments become memories, and some memories become a part of our hearts. ❤️"
              className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
            />
          </div>
        </div>
      </div>

      {/* Multi-Photo Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDropzoneActive(true);
        }}
        onDragLeave={() => setDropzoneActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDropzoneActive(false);
          if (e.dataTransfer.files?.length) {
            handleMultiUpload(e.dataTransfer.files);
          }
        }}
        className={`rounded-2xl border border-dashed p-8 text-center transition-colors ${
          dropzoneActive
            ? 'border-[#96763E] bg-[#F3EBDD]/70'
            : 'border-[#C6A46A]/55 bg-[#FFFEFA]'
        }`}
      >
        <input
          ref={multiUploadRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleMultiUpload(e.target.files);
          }}
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleReplaceFile(file);
          }}
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C6A46A]/40 bg-[#FAF7F0] text-[#96763E]">
          <ImagePlus className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 font-serif text-xl font-medium text-[#493C32]">
          Upload Gallery Photos
        </h3>
        <p className="mt-1 text-sm text-[#726155]">
          Drag and drop multiple photos here, or select as many images as you like at once.
        </p>

        <div className="mt-5">
          <button
            type="button"
            onClick={() => multiUploadRef.current?.click()}
            disabled={uploading}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#493C32] px-6 py-2.5 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#3A2F27] disabled:opacity-60"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>{uploading ? 'Uploading Photos...' : 'Select Multiple Photos'}</span>
          </button>
        </div>

        {uploadError && <p className="mt-3 text-xs text-[#7F2D2D]">{uploadError}</p>}
      </div>

      {/* Uploaded Photos Grid with Drag-and-Drop Reordering */}
      <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C6A46A]/20 pb-4">
          <h3 className="font-serif text-xl font-medium text-[#493C32]">
            Uploaded Photos ({images.length})
          </h3>
          <span className="text-xs text-[#726155]">
            Drag cards to reorder · No individual captions
          </span>
        </div>

        {images.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-serif text-lg italic text-[#726155]">
              No photos uploaded yet. The Gallery section remains hidden on the public website until
              you upload your first photo.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((item, idx) => {
              const isDropTarget = dragOverIndex === idx && dragIndex !== idx;
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverIndex(idx);
                  }}
                  onDragLeave={() => setDragOverIndex(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null) {
                      moveImage(dragIndex, idx);
                    }
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`group flex flex-col overflow-hidden rounded-xl border bg-[#FAF7F0] p-2.5 transition-all ${
                    isDropTarget
                      ? 'border-[#96763E] ring-2 ring-[#C6A46A]/50'
                      : 'border-[#C6A46A]/35'
                  }`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#F3EBDD]">
                    <img
                      src={item.url}
                      alt={`Gallery item ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#493C32]/75 px-2.5 py-1 text-[11px] font-medium text-[#FAF7F0]">
                      <GripVertical className="h-3 w-3" aria-hidden="true" />
                      <span className="tabular-nums">#{idx + 1}</span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveImage(idx, idx - 1)}
                        disabled={idx === 0}
                        aria-label="Move photo earlier"
                        className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#C6A46A]/40 bg-[#FFFEFA] text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(idx, idx + 1)}
                        disabled={idx === images.length - 1}
                        aria-label="Move photo later"
                        className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#C6A46A]/40 bg-[#FFFEFA] text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                      >
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setReplaceTargetId(item.id);
                          replaceInputRef.current?.click();
                        }}
                        disabled={uploading}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#C6A46A]/45 bg-[#FFFEFA] px-3 py-1 text-xs font-medium text-[#493C32] hover:bg-[#F3EBDD]"
                      >
                        <RefreshCw className="h-3 w-3 text-[#96763E]" aria-hidden="true" />
                        <span>Replace</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteImage(item)}
                        aria-label="Delete gallery photo"
                        className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] text-[#7F2D2D] hover:bg-[#FAEAEA]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
