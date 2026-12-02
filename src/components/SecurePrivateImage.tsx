import React, { useEffect, useState } from 'react';

interface SecurePrivateImageProps {
  mediaUrl: string;
  token?: string | null;
  alt: string;
  width?: number | null;
  height?: number | null;
  loading?: 'lazy' | 'eager';
  className?: string;
  style?: React.CSSProperties;
}

export const SecurePrivateImage: React.FC<SecurePrivateImageProps> = ({
  mediaUrl,
  token,
  alt,
  width,
  height,
  loading = 'lazy',
  className = '',
  style,
}) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setFailed(false);

    const headers: Record<string, string> = {};
    if (token && token !== 'cookie-session') {
      headers.Authorization = `Bearer ${token}`;
    }

    fetch(mediaUrl, {
      headers,
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch(() => {
        if (!active) return;
        setFailed(true);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [mediaUrl, token]);

  const placeholderRatio =
    width && height && width > 0 && height > 0 ? `${width} / ${height}` : '4 / 3';

  if (failed) {
    return (
      <div
        style={{ aspectRatio: placeholderRatio }}
        className="flex w-full items-center justify-center bg-[#F3EBDD] p-6 text-center text-xs text-[#726155]"
      >
        Unable to load private photograph
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div
        style={{ aspectRatio: placeholderRatio }}
        className="w-full animate-pulse bg-[#F3EBDD]"
      />
    );
  }

  return (
    <img
      src={objectUrl}
      alt={alt}
      width={width ?? undefined}
      height={height ?? undefined}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      style={{
        width: '100%',
        height: 'auto',
        objectFit: 'contain',
        ...style,
      }}
      className={className}
    />
  );
};
