import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import type { MediaAttachment } from '../types/diary';
import { getMediaUrl } from '../utils/mediaStorage';

interface MediaItemViewProps {
  attachment: MediaAttachment;
  mode: 'thumbnail' | 'full';
  className?: string;
}

export function MediaItemView({
  attachment,
  mode,
  className = '',
}: MediaItemViewProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMediaUrl(attachment.id, attachment.path).then((resolved) => {
      if (active) setUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, [attachment.id, attachment.path]);

  if (!url) {
    return (
      <div
        className={`animate-pulse rounded-2xl ${className}`}
        style={{ backgroundColor: 'var(--bg-muted)' }}
      />
    );
  }

  if (attachment.type === 'video') {
    if (mode === 'thumbnail') {
      return (
        <div className={`relative overflow-hidden bg-black/90 ${className}`}>
          <video
            src={url}
            muted
            playsInline
            preload="metadata"
            className="w-full h-full object-cover opacity-85"
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-8 h-8 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center text-white">
              <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
            </span>
          </span>
        </div>
      );
    }

    return (
      <video
        src={url}
        controls
        playsInline
        preload="metadata"
        className={`w-full rounded-2xl bg-black max-h-[420px] ${className}`}
      />
    );
  }

  return (
    <img
      src={url}
      alt={attachment.name}
      loading="lazy"
      className={
        mode === 'thumbnail'
          ? `w-full h-full object-cover ${className}`
          : `w-full rounded-2xl object-cover max-h-[480px] ${className}`
      }
    />
  );
}
