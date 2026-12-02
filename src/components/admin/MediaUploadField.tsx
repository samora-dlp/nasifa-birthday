import React, { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';

interface MediaUploadFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string, originalName?: string) => void;
  authToken: string;
  accept: 'image/*' | 'audio/*';
  helperText?: string;
}

export const MediaUploadField: React.FC<MediaUploadFieldProps> = ({
  label,
  value,
  onChange,
  authToken,
  accept,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('files', file);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Upload failed.');
        setUploading(false);
        return;
      }
      const first = data.files?.[0];
      if (first?.url) {
        onChange(first.url, first.originalName);
      }
    } catch {
      setError('Network error while uploading file.');
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-medium tracking-wider text-[#726155] uppercase">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleUpload(file);
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#FAF7F0] px-3.5 py-1.5 text-xs font-medium text-[#493C32] transition-colors hover:bg-[#F3EBDD] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
            <span>{uploading ? 'Uploading...' : value ? 'Replace File' : 'Upload File'}</span>
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label={`Remove ${label}`}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] px-3 py-1.5 text-xs font-medium text-[#7F2D2D] transition-colors hover:bg-[#FAEAEA]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {accept === 'image/*' && value && (
        <div className="overflow-hidden rounded-xl border border-[#C6A46A]/35 bg-[#F3EBDD]">
          <img
            src={value}
            alt={label}
            referrerPolicy="no-referrer"
            className="h-44 w-full object-cover"
          />
        </div>
      )}

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={accept === 'audio/*' ? '/assets/music/romantic.mp3 or uploaded URL' : 'Image URL or upload above'}
        className="w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-xs text-[#493C32] placeholder:text-[#726155]/60 focus:border-[#96763E] focus:outline-none"
      />

      {helperText && <p className="text-[11px] text-[#726155]">{helperText}</p>}
      {error && <p className="text-xs text-[#7F2D2D]">{error}</p>}
    </div>
  );
};
