import {
  Bookmark,
  BookOpen,
  Clock,
  Flame,
  GraduationCap,
  HeartPulse,
  Music,
  Newspaper,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { VIDEOS } from '../data/videos';
import type { CategoryId, LanguageMode, VideoItem } from '../types/sanjog';
import { toBengaliDigits } from '../utils/webvtt';
import { VideoCard } from './VideoCard';

interface HomeDiscoveryProps {
  language: LanguageMode;
  popularVideos: VideoItem[];
  recentVideos: VideoItem[];
  favoriteCount: number;
  isFavorite: (videoId: string) => boolean;
  onToggleFavorite: (video: VideoItem) => void;
  onSelectCategory: (categoryId: CategoryId) => void;
  onSelectVideo: (video: VideoItem) => void;
  onOpenFavorites: () => void;
  onBrowseAll: () => void;
}

function CategoryIcon({ id }: { id: CategoryId }) {
  const cls = 'h-7 w-7 shrink-0 text-[var(--sanjog-lavender-600)]';
  switch (id) {
    case 'bengali_stories':
      return <BookOpen className={cls} aria-hidden="true" />;
    case 'rabindra_sangeet':
      return <Music className={cls} aria-hidden="true" />;
    case 'devotional':
      return <Flame className={cls} aria-hidden="true" />;
    case 'educational':
      return <GraduationCap className={cls} aria-hidden="true" />;
    case 'news':
      return <Newspaper className={cls} aria-hidden="true" />;
    case 'cooking':
      return <UtensilsCrossed className={cls} aria-hidden="true" />;
    case 'entertainment':
      return <Sparkles className={cls} aria-hidden="true" />;
    case 'health_lifestyle':
      return <HeartPulse className={cls} aria-hidden="true" />;
  }
}

export function HomeDiscovery({
  language,
  popularVideos,
  recentVideos,
  favoriteCount,
  isFavorite,
  onToggleFavorite,
  onSelectCategory,
  onSelectVideo,
  onOpenFavorites,
  onBrowseAll,
}: HomeDiscoveryProps) {
  const isBn = language === 'bn';

  return (
    <div className="space-y-14">
      {/* Recently Watched quick-resume shelf — only shown once the user has watched a video */}
      {recentVideos.length > 0 && (
        <section aria-labelledby="recent-heading">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
              <h2
                id="recent-heading"
                className="text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
              >
                {isBn ? 'সম্প্রতি দেখেছেন' : 'Continue Watching'}
              </h2>
            </div>
            <p className="sanjog-muted-text text-base text-[var(--sanjog-ink-secondary)]">
              {isBn ? 'এক চাপে আবার শুরু করুন' : 'Jump right back in with one tap'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentVideos.slice(0, 3).map((video) => (
              <button
                key={video.id}
                type="button"
                onClick={() => onSelectVideo(video)}
                className="sanjog-card flex min-h-[84px] items-center gap-4 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-[var(--sanjog-lavender-500)]"
              >
                {video.thumbnail && (
                  <img
                    src={video.thumbnail}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-16 w-24 shrink-0 rounded-xl object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-lg font-bold leading-snug text-[var(--sanjog-ink-primary)]">
                    {isBn ? video.bengaliTitle : video.englishTitle}
                  </div>
                  <div className="sanjog-muted-text mt-1 text-sm font-medium text-[var(--sanjog-ink-secondary)]">
                    {isBn ? video.durationLabelBn : video.durationLabelEn} ·{' '}
                    {isBn ? 'আবার দেখুন' : 'Watch again'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 8 Bengali Video Categories */}
      <section aria-labelledby="categories-heading">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="categories-heading"
              className="text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
            >
              {isBn ? 'বিভাগ বেছে নিন' : 'Browse Bengali Categories'}
            </h2>
            <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'যেকোনো একটিতে চাপ দিন অথবা নাম বলুন'
                : 'Tap any category or speak its name'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {favoriteCount > 0 && (
              <button
                type="button"
                onClick={onOpenFavorites}
                className="sanjog-secondary-btn inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--sanjog-lavender-500)] bg-[var(--sanjog-lavender-200)]/60 px-4 py-2 text-base font-semibold text-[var(--sanjog-ink-primary)] transition-colors hover:bg-[var(--sanjog-lavender-200)]"
              >
                <Bookmark className="h-5 w-5 fill-current text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
                <span>
                  {isBn
                    ? `পছন্দের তালিকা (${toBengaliDigits(favoriteCount)})`
                    : `Saved (${favoriteCount})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onBrowseAll}
              className="sanjog-secondary-btn inline-flex min-h-[46px] items-center whitespace-nowrap rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2 text-base font-semibold text-[var(--sanjog-ink-primary)] transition-colors hover:bg-[var(--sanjog-surface-soft)]"
            >
              {isBn
                ? `সব ${toBengaliDigits(VIDEOS.length)}টি ভিডিও দেখুন`
                : `Browse all ${VIDEOS.length} videos`}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category) => {
            const count = VIDEOS.filter((v) => v.category === category.id).length;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(category.id)}
                className="sanjog-card flex min-h-[104px] items-start gap-4 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--sanjog-lavender-500)]"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--sanjog-surface-soft)]">
                  <CategoryIcon id={category.id} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="sanjog-display text-xl font-bold leading-snug text-[var(--sanjog-ink-primary)]">
                    {isBn ? category.labelBn : category.labelEn}
                  </div>
                  <div className="sanjog-muted-text mt-1 text-sm leading-snug text-[var(--sanjog-ink-secondary)]">
                    {isBn ? category.subtitleBn : category.subtitleEn}
                  </div>
                  <div className="sanjog-muted-text mt-2 text-sm font-semibold text-[var(--sanjog-lavender-600)]">
                    {isBn
                      ? `${toBengaliDigits(count)}টি ভিডিও`
                      : `${count} ${count === 1 ? 'video' : 'videos'}`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Video Suggestions */}
      <section aria-labelledby="popular-heading">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="popular-heading"
              className="text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
            >
              {isBn ? 'জনপ্রিয় ভিডিও' : 'Popular Suggestions'}
            </h2>
            <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'এক চাপে দেখুন — বাংলা সাবটাইটেল সহ'
                : 'Ready to watch with Bengali captions'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {popularVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              language={language}
              isFavorite={isFavorite(video.id)}
              onToggleFavorite={onToggleFavorite}
              onSelect={onSelectVideo}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
