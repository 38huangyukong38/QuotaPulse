import { useEffect, useState } from 'react';
import { ImageOff, X } from 'lucide-react';
import { getPhoto } from '../lib/photoStore';

interface PhotoThumbProps {
  photoId: string;
  onPreview: (dataUrl: string) => void;
}

export function PhotoThumb({ photoId, onPreview }: PhotoThumbProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    void getPhoto(photoId).then((url) => {
      if (!active) return;
      if (url) {
        setSrc(url);
        setMissing(false);
      } else {
        setMissing(true);
      }
    });
    return () => {
      active = false;
    };
  }, [photoId]);

  if (missing) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }

  if (!src) {
    return (
      <div className="h-12 w-12 shrink-0 animate-pulse rounded-xl bg-slate-200/70" />
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onPreview(src);
      }}
      className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 transition active:scale-95"
      aria-label="查看记录照片"
    >
      <img
        src={src}
        alt="记录照片"
        className="h-full w-full object-cover"
      />
    </button>
  );
}

interface PhotoLightboxProps {
  src: string;
  caption?: string;
  onClose: () => void;
}

export function PhotoLightbox({ src, caption, onClose }: PhotoLightboxProps) {
  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        aria-label="关闭大图"
      >
        <X className="h-5 w-5" />
      </button>

      <img
        src={src}
        alt={caption || '记录照片'}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[78dvh] max-w-full rounded-2xl object-contain shadow-2xl"
      />

      {caption && (
        <p className="mt-3 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-white/90">
          {caption}
        </p>
      )}
    </div>
  );
}
