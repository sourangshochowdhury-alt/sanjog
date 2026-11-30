import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  HeartHandshake,
  PlayCircle,
} from 'lucide-react';
import type { LanguageMode, LessonItem, VideoItem } from '../types/sanjog';
import { toBengaliDigits } from '../utils/webvtt';
import { VideoCard } from './VideoCard';

interface LibraryViewProps {
  language: LanguageMode;
  favoriteVideos: VideoItem[];
  recentVideos: VideoItem[];
  savedLessons: LessonItem[];
  completedLessons: LessonItem[];
  lastLesson: LessonItem | null;
  trustedContactCount: number;
  isFavoriteVideo: (videoId: string) => boolean;
  onToggleFavoriteVideo: (video: VideoItem) => void;
  onSelectVideo: (video: VideoItem) => void;
  onOpenLesson: (lesson: LessonItem) => void;
  onBrowseVideos: () => void;
  onOpenLearn: () => void;
  onOpenMeta: () => void;
}

export function LibraryView({
  language,
  favoriteVideos,
  recentVideos,
  savedLessons,
  completedLessons,
  lastLesson,
  trustedContactCount,
  isFavoriteVideo,
  onToggleFavoriteVideo,
  onSelectVideo,
  onOpenLesson,
  onBrowseVideos,
  onOpenLearn,
  onOpenMeta,
}: LibraryViewProps) {
  const isBn = language === 'bn';

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="sanjog-navy-panel rounded-3xl bg-gradient-to-br from-[#0B1326] to-[#1D2D59] p-6 text-[#FAF7F0] shadow-xl sm:p-10">
        <p className="text-base font-semibold text-[#D6CCFA]">
          {isBn ? 'আমার সংগ্রহ · My Library' : 'My Library · আমার সংগ্রহ'}
        </p>
        <h1 className="sanjog-display mt-2 text-3xl font-bold text-[#FAF7F0] sm:text-4xl">
          {isBn ? 'আপনার পছন্দের ভিডিও ও শেখার অগ্রগতি' : 'Your Saved Videos & Learning Progress'}
        </h1>
        <p className="mt-2 max-w-2xl text-lg text-[#E6E0D3]">
          {isBn
            ? 'কোনো অ্যাকাউন্ট বা লগইন ছাড়াই আপনার পছন্দের ভিডিও ও পাঠগুলি নিরাপদে এই ডিভাইসেই সংরক্ষিত থাকে।'
            : 'Saved locally on this device—no login or personal data collection required.'}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
            <p className="text-sm text-[#D6CCFA]">{isBn ? 'পছন্দের ভিডিও' : 'Saved Videos'}</p>
            <p className="mt-1 text-3xl font-extrabold">
              {isBn ? toBengaliDigits(favoriteVideos.length) : favoriteVideos.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
            <p className="text-sm text-[#D6CCFA]">{isBn ? 'সম্প্রতি দেখা' : 'Recently Watched'}</p>
            <p className="mt-1 text-3xl font-extrabold">
              {isBn ? toBengaliDigits(recentVideos.length) : recentVideos.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
            <p className="text-sm text-[#D6CCFA]">{isBn ? 'সংরক্ষিত পাঠ' : 'Saved Lessons'}</p>
            <p className="mt-1 text-3xl font-extrabold">
              {isBn ? toBengaliDigits(savedLessons.length) : savedLessons.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
            <p className="text-sm text-[#D6CCFA]">{isBn ? 'সম্পন্ন পাঠ' : 'Completed Lessons'}</p>
            <p className="mt-1 text-3xl font-extrabold">
              {isBn ? toBengaliDigits(completedLessons.length) : completedLessons.length}
            </p>
          </div>
        </div>
      </section>

      {/* Continue Learning Banner */}
      {lastLesson && (
        <section className="sanjog-card flex flex-col gap-4 rounded-3xl border border-[var(--sanjog-lavender-500)] bg-[var(--sanjog-surface)] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-[var(--sanjog-lavender-600)]">
              {isBn ? 'শেষ খোলা পাঠ' : 'Continue Learning'}
            </p>
            <h2 className="sanjog-display mt-1 text-2xl font-bold text-[var(--sanjog-ink-primary)]">
              {isBn ? lastLesson.titleBn : lastLesson.titleEn}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenLesson(lastLesson)}
            className="sanjog-primary-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[var(--sanjog-navy-900)] px-6 py-3 text-base font-bold text-[#FAF7F0]"
          >
            <PlayCircle className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'শেখা চালিয়ে যান' : 'Resume Lesson'}</span>
          </button>
        </section>
      )}

      {/* Saved Lessons */}
      <section aria-labelledby="lib-saved-lessons">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
            <h2 id="lib-saved-lessons" className="text-2xl font-bold text-[var(--sanjog-ink-primary)]">
              {isBn ? 'সংরক্ষিত ও সম্পন্ন পাঠ' : 'Saved & Completed Lessons'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenLearn}
            className="sanjog-secondary-btn min-h-[44px] rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2 text-base font-semibold"
          >
            {isBn ? 'আরও পাঠ খুঁজুন' : 'Explore Lessons'}
          </button>
        </div>

        {savedLessons.length === 0 && completedLessons.length === 0 ? (
          <div className="sanjog-card rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 text-center text-lg text-[var(--sanjog-ink-secondary)]">
            {isBn
              ? 'এখনও কোনো পাঠ সংরক্ষণ বা সম্পন্ন করা হয়নি। "শিখুন ও এগিয়ে চলুন" থেকে যেকোনো পাঠ শুরু করুন।'
              : 'No saved or completed lessons yet. Start any lesson from Learn & Grow.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from(new Map([...savedLessons, ...completedLessons].map((l) => [l.id, l])).values()).map(
              (lesson) => {
                const isDone = completedLessons.some((c) => c.id === lesson.id);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onOpenLesson(lesson)}
                    className="sanjog-card flex items-start justify-between gap-3 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-5 text-left hover:border-[var(--sanjog-lavender-500)]"
                  >
                    <div>
                      <h3 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                        {isBn ? lesson.titleBn : lesson.titleEn}
                      </h3>
                      <p className="mt-1 text-sm text-[var(--sanjog-ink-secondary)]">
                        {isBn ? lesson.durationBn : lesson.durationEn}
                      </p>
                    </div>
                    {isDone && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#ECF8EF] px-3 py-1 text-sm font-bold text-[#154C26]">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>{isBn ? 'সম্পন্ন' : 'Done'}</span>
                      </span>
                    )}
                  </button>
                );
              },
            )}
          </div>
        )}
      </section>

      {/* Saved Favorite Videos */}
      <section aria-labelledby="lib-fav-videos">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bookmark className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
            <h2 id="lib-fav-videos" className="text-2xl font-bold text-[var(--sanjog-ink-primary)]">
              {isBn ? 'পছন্দের ভিডিও' : 'Saved Favourite Videos'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onBrowseVideos}
            className="sanjog-secondary-btn min-h-[44px] rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2 text-base font-semibold"
          >
            {isBn ? 'সব ভিডিও দেখুন' : 'Browse All Videos'}
          </button>
        </div>

        {favoriteVideos.length === 0 ? (
          <div className="sanjog-card rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 text-center text-lg text-[var(--sanjog-ink-secondary)]">
            {isBn
              ? 'এখনও কোনো ভিডিও পছন্দে রাখা হয়নি। ভিডিওর বুকমার্ক বোতামে চাপ দিয়ে সংরক্ষণ করুন।'
              : 'No saved videos yet. Tap the bookmark button on any video to keep it here.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {favoriteVideos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                language={language}
                isFavorite={isFavoriteVideo(video.id)}
                onToggleFavorite={onToggleFavoriteVideo}
                onSelect={onSelectVideo}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recently Watched Videos */}
      {recentVideos.length > 0 && (
        <section aria-labelledby="lib-recent-videos">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
            <h2 id="lib-recent-videos" className="text-2xl font-bold text-[var(--sanjog-ink-primary)]">
              {isBn ? 'সম্প্রতি দেখা ভিডিও' : 'Recently Watched Videos'}
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recentVideos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                language={language}
                isFavorite={isFavoriteVideo(video.id)}
                onToggleFavorite={onToggleFavoriteVideo}
                onSelect={onSelectVideo}
              />
            ))}
          </div>
        </section>
      )}

      {/* Session Trusted Circle Shortcut */}
      <section className="sanjog-card flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6">
        <div className="flex items-center gap-3">
          <HeartHandshake className="h-7 w-7 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
          <div>
            <h2 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
              {isBn
                ? `আমার আপনজন (${toBengaliDigits(trustedContactCount)}জন সেশনে যুক্ত)`
                : `Trusted Circle (${trustedContactCount} added in session)`}
            </h2>
            <p className="text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'নিরাপত্তার জন্য আপনজনের নম্বর শুধু বর্তমান সেশনেই থাকে।'
                : 'For privacy, trusted family phone numbers remain session-only.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenMeta}
          className="sanjog-primary-btn min-h-[48px] rounded-xl bg-[var(--sanjog-navy-900)] px-5 py-2.5 text-base font-bold text-[#FAF7F0]"
        >
          {isBn ? 'সামাজিক যোগাযোগ খুলুন' : 'Open Meta Connect'}
        </button>
      </section>
    </div>
  );
}
