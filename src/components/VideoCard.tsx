import { Bookmark, Play } from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import type { LanguageMode, VideoItem } from '../types/sanjog';
import { VideoThumbnail } from './VideoThumbnail';

interface VideoCardProps {
  video: VideoItem;
  language: LanguageMode;
  resultNumber?: number;
  isFavorite?: boolean;
  onToggleFavorite?: (video: VideoItem) => void;
  onSelect: (video: VideoItem) => void;
}

export function VideoCard({
  video,
  language,
  resultNumber,
  isFavorite = false,
  onToggleFavorite,
  onSelect,
}: VideoCardProps) {
  const isBn = language === 'bn';
  const category = CATEGORY_MAP[video.category];
  const categoryLabel = isBn ? category?.labelBn : category?.labelEn;
  const durationLabel = isBn ? video.durationLabelBn : video.durationLabelEn;
  const captionLabel = video.hasCaptions
    ? isBn
      ? 'বাংলা সাবটাইটেল আছে'
      : 'Bengali captions'
    : isBn
      ? 'সাবটাইটেল নেই'
      : 'No captions';

  return (
    <article className="sanjog-card group flex flex-col overflow-hidden rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] transition-transform duration-200 hover:-translate-y-0.5">
      <VideoThumbnail video={video} language={language} resultNumber={resultNumber} />

      <div className="flex flex-1 flex-col justify-between gap-5 p-5 sm:p-6">
        <div className="space-y-2.5">
          {/* Clean unboxed metadata with typographic separators */}
          <div className="sanjog-muted-text flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-[var(--sanjog-ink-secondary)]">
            <span className="font-semibold text-[var(--sanjog-lavender-600)]">{categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{durationLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{captionLabel}</span>
          </div>

          <h3 className="text-xl leading-snug font-bold text-[var(--sanjog-ink-primary)] sm:text-2xl">
            {isBn ? video.bengaliTitle : video.englishTitle}
          </h3>

          {isBn && (
            <p className="sanjog-muted-text text-sm leading-snug text-[var(--sanjog-ink-secondary)]">
              {video.englishTitle}
            </p>
          )}

          <p className="sanjog-muted-text line-clamp-2 text-base leading-relaxed text-[var(--sanjog-ink-secondary)]">
            {isBn ? video.descriptionBn : video.descriptionEn}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSelect(video)}
            aria-label={
              isBn
                ? `${video.bengaliTitle} ভিডিওটি চালু করুন`
                : `Play ${video.englishTitle}`
            }
            className="sanjog-primary-btn inline-flex min-h-[52px] flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-[var(--sanjog-navy-900)] px-5 py-3 text-lg font-semibold text-[#FAF7F1] transition-colors hover:bg-[var(--sanjog-navy-700)]"
          >
            <Play className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
            <span>{isBn ? 'ভিডিও দেখুন' : 'Play Video'}</span>
          </button>

          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(video)}
              aria-pressed={isFavorite}
              aria-label={
                isFavorite
                  ? isBn
                    ? `${video.bengaliTitle} পছন্দের তালিকা থেকে সরান`
                    : `Remove ${video.englishTitle} from favourites`
                  : isBn
                    ? `${video.bengaliTitle} পছন্দের তালিকায় রাখুন`
                    : `Save ${video.englishTitle} to favourites`
              }
              title={
                isFavorite
                  ? isBn
                    ? 'পছন্দে সংরক্ষিত'
                    : 'Saved to favourites'
                  : isBn
                    ? 'পছন্দে রাখুন'
                    : 'Save to favourites'
              }
              className={`sanjog-secondary-btn inline-flex min-h-[52px] min-w-[52px] shrink-0 items-center justify-center rounded-xl border transition-colors ${
                isFavorite
                  ? 'border-[var(--sanjog-lavender-600)] bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)]'
                  : 'border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)] hover:bg-[var(--sanjog-ivory-200)]'
              }`}
            >
              <Bookmark
                className={`h-5 w-5 ${isFavorite ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
