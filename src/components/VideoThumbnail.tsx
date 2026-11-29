import { useState } from 'react';
import {
  BookOpen,
  Flame,
  GraduationCap,
  HeartPulse,
  Music,
  Newspaper,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import type { LanguageMode, VideoItem } from '../types/sanjog';

interface VideoThumbnailProps {
  video: VideoItem;
  language: LanguageMode;
  resultNumber?: number;
}

const ARTWORK_PALETTES: Record<
  VideoItem['artworkVariant'],
  { bg: string; motif: string; accent: string }
> = {
  story: {
    bg: 'from-[#101B36] via-[#1B2B52] to-[#2B2752]',
    motif: '#CFC4F7',
    accent: '#FAF7F0',
  },
  music: {
    bg: 'from-[#17213B] via-[#26234D] to-[#362C5E]',
    motif: '#DFD6FA',
    accent: '#FAF7F0',
  },
  devotional: {
    bg: 'from-[#121A33] via-[#21264D] to-[#39305C]',
    motif: '#F3DFB8',
    accent: '#FAF7F0',
  },
  education: {
    bg: 'from-[#0E1930] via-[#182B4D] to-[#23395B]',
    motif: '#C9C0F2',
    accent: '#FAF7F0',
  },
  news: {
    bg: 'from-[#0D172B] via-[#1B2A47] to-[#2B3A5E]',
    motif: '#D8D1F5',
    accent: '#FAF7F0',
  },
  cooking: {
    bg: 'from-[#221A2E] via-[#34263D] to-[#4A3248]',
    motif: '#F2DEC0',
    accent: '#FAF7F0',
  },
  entertainment: {
    bg: 'from-[#181B38] via-[#2A2652] to-[#3B3066]',
    motif: '#D5C8FA',
    accent: '#FAF7F0',
  },
  health: {
    bg: 'from-[#122238] via-[#1C334D] to-[#29405E]',
    motif: '#D3E5DC',
    accent: '#FAF7F0',
  },
};

function VariantIcon({ variant }: { variant: VideoItem['artworkVariant'] }) {
  const props = { className: 'h-12 w-12 text-[#FAF7F0]/90', 'aria-hidden': true as const };
  switch (variant) {
    case 'story':
      return <BookOpen {...props} />;
    case 'music':
      return <Music {...props} />;
    case 'devotional':
      return <Flame {...props} />;
    case 'education':
      return <GraduationCap {...props} />;
    case 'news':
      return <Newspaper {...props} />;
    case 'cooking':
      return <UtensilsCrossed {...props} />;
    case 'entertainment':
      return <Sparkles {...props} />;
    case 'health':
      return <HeartPulse {...props} />;
  }
}

export function VideoThumbnail({ video, language, resultNumber }: VideoThumbnailProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const palette = ARTWORK_PALETTES[video.artworkVariant];
  const isBn = language === 'bn';
  const durationText = isBn ? video.durationLabelBn : video.durationLabelEn;

  const showPhoto = Boolean(video.thumbnail) && !imageFailed;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-t-2xl bg-[var(--sanjog-navy-900)]">
      {showPhoto ? (
        <img
          src={video.thumbnail}
          alt={isBn ? video.bengaliTitle : video.englishTitle}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className={`relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${palette.bg} px-6 text-center`}
        >
          {/* Editorial geometric Bengal-inspired arch motif */}
          <svg
            aria-hidden="true"
            viewBox="0 0 320 180"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
            fill="none"
          >
            <circle cx="160" cy="90" r="70" stroke={palette.motif} strokeWidth="1.2" />
            <circle cx="160" cy="90" r="105" stroke={palette.motif} strokeWidth="0.8" strokeDasharray="4 6" />
            <path d="M40 160 Q160 20 280 160" stroke={palette.motif} strokeWidth="1" />
          </svg>
          <div className="relative z-10 flex flex-col items-center gap-2.5">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-xs">
              <VariantIcon variant={video.artworkVariant} />
            </div>
            <p className="max-w-[260px] text-base font-semibold leading-snug text-[#FAF7F0]">
              {isBn ? video.bengaliTitle : video.englishTitle}
            </p>
          </div>
        </div>
      )}

      {/* Measured contrast scrim at bottom for duration legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
      />

      {/* Voice selection ordinal index when in search results */}
      {typeof resultNumber === 'number' && (
        <div className="absolute top-3 left-3 flex h-11 min-w-[44px] items-center justify-center rounded-xl bg-[var(--sanjog-navy-950)]/90 px-3 text-lg font-bold text-[#FAF7F0] shadow-md">
          {isBn
            ? ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'][resultNumber] ?? resultNumber
            : resultNumber}
        </div>
      )}

      {/* Duration label */}
      <div className="font-mono-tabular absolute right-3 bottom-2.5 rounded-lg bg-black/75 px-2.5 py-1 text-sm font-semibold text-[#FAF7F0]">
        {durationText}
      </div>
    </div>
  );
}
