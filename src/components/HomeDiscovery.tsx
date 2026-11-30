import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calculator,
  Clock,
  Flame,
  GraduationCap,
  Headphones,
  HeartPulse,
  MessageCircle,
  Music,
  Newspaper,
  PlayCircle,
  ShieldAlert,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { VIDEOS } from '../data/videos';
import type { CategoryId, LanguageMode, LessonItem, VideoItem } from '../types/sanjog';
import { toBengaliDigits } from '../utils/webvtt';
import { VideoCard } from './VideoCard';

interface HomeDiscoveryProps {
  language: LanguageMode;
  popularVideos: VideoItem[];
  recentVideos: VideoItem[];
  lastLesson: LessonItem | null;
  favoriteCount: number;
  isFavorite: (videoId: string) => boolean;
  onToggleFavorite: (video: VideoItem) => void;
  onSelectCategory: (categoryId: CategoryId) => void;
  onSelectVideo: (video: VideoItem) => void;
  onOpenFavorites: () => void;
  onBrowseAll: () => void;
  onOpenLearn: () => void;
  onOpenScamLessons: () => void;
  onOpenMetaConnect: () => void;
  onOpenSafety: () => void;
  onOpenListen: () => void;
  onOpenTools: () => void;
  onOpenLesson: (lesson: LessonItem) => void;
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
  lastLesson,
  favoriteCount,
  isFavorite,
  onToggleFavorite,
  onSelectCategory,
  onSelectVideo,
  onOpenFavorites,
  onBrowseAll,
  onOpenLearn,
  onOpenScamLessons,
  onOpenMetaConnect,
  onOpenSafety,
  onOpenListen,
  onOpenTools,
  onOpenLesson,
}: HomeDiscoveryProps) {
  const isBn = language === 'bn';

  return (
    <div className="space-y-14">
      {/* Digital Independence Shortcuts: Learn & Grow, Scam Awareness, Meta Connect, Help & Safety */}
      <section aria-labelledby="companion-hubs-heading">
        <div className="mb-5">
          <h2
            id="companion-hubs-heading"
            className="text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
          >
            {isBn ? 'শিখুন, যোগাযোগ করুন ও নিরাপদ থাকুন' : 'Learn, Connect & Stay Safe'}
          </h2>
          <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
            {isBn
              ? 'দৈনন্দিন ডিজিটাল দক্ষতা, হোয়াটসঅ্যাপ সহায়তা এবং জরুরি নিরাপত্তা এক জায়গায়'
              : 'Everyday digital skills, WhatsApp family connection, and verified safety guidance in one place'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={onOpenLearn}
            className="sanjog-card flex flex-col justify-between rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--sanjog-lavender-500)]"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)]">
                <GraduationCap className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="sanjog-display mt-3 text-xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'শিখুন ও এগিয়ে চলুন' : 'Learn & Grow'}
              </h3>
              <p className="sanjog-muted-text mt-1 text-sm text-[var(--sanjog-ink-secondary)]">
                {isBn
                  ? 'ইউটিউব, ইনস্টাগ্রাম, AI, সঞ্চয় ও অনলাইন ব্যবসা (১১টি বিভাগ)'
                  : 'YouTube, Instagram, AI, finance & online business (11 topics)'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[var(--sanjog-lavender-600)]">
              <span>{isBn ? 'শেখা শুরু করুন' : 'Open Learning Hub'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenScamLessons}
            className="sanjog-card flex flex-col justify-between rounded-2xl border border-[#F2B8B5] bg-[#FEF3F2]/55 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#B42318]"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCE8E6] text-[#B42318]">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="sanjog-display mt-3 text-xl font-bold text-[#7A271A]">
                {isBn ? 'প্রতারণা সচেতনতা' : 'Scam Awareness'}
              </h3>
              <p className="mt-1 text-sm text-[#7A271A]/90">
                {isBn
                  ? 'OTP, UPI, ডিজিটাল অ্যারেস্ট ও ডিপফেক থেকে বাঁচার বাংলা পাঠ'
                  : 'Recognise OTP, UPI, digital arrest & deepfake scams'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#B42318]">
              <span>{isBn ? 'সতর্ক হোন' : 'Read Safety Lessons'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMetaConnect}
            className="sanjog-card flex flex-col justify-between rounded-2xl border border-[#B8D8C0] bg-[#ECF8EF]/65 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#166534]"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
                <MessageCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="sanjog-display mt-3 text-xl font-bold text-[#154C26]">
                {isBn ? 'সামাজিক যোগাযোগ' : 'Meta Connect'}
              </h3>
              <p className="mt-1 text-sm text-[#154C26]/90">
                {isBn
                  ? 'হোয়াটসঅ্যাপ শেয়ার, আমার আপনজন ও ফেসবুক-ইনস্টাগ্রাম গাইড'
                  : 'WhatsApp sharing, Trusted Circle & Meta learning guides'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#166534]">
              <span>{isBn ? 'খুলুন' : 'Open Meta Connect'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSafety}
            className="sanjog-card flex flex-col justify-between rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--sanjog-navy-900)]"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--sanjog-navy-900)] text-[#FAF7F0]">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="sanjog-display mt-3 text-xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'সাহায্য ও নিরাপত্তা' : 'Help & Safety'}
              </h3>
              <p className="sanjog-muted-text mt-1 text-sm text-[var(--sanjog-ink-secondary)]">
                {isBn
                  ? '১৯৩০ সাইবার হেল্পলাইন, ১১২ জরুরি কল ও Google Maps/Translate'
                  : '1930 cyber helpline, 112 emergency & Google service handoffs'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[var(--sanjog-navy-900)]">
              <span>{isBn ? 'সাহায্য নিন' : 'Open Safety Hub'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
        </div>

        {/* Quick Everyday Utilities & Listen Audio Row */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={onOpenTools}
            className="sanjog-card flex items-center justify-between gap-4 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--sanjog-lavender-500)]"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--sanjog-navy-900)] text-[#FAF7F0]">
                <Calculator className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="sanjog-display text-xl font-bold text-[var(--sanjog-ink-primary)]">
                  {isBn ? 'দৈনন্দিন সরঞ্জাম: ক্যালকুলেটর ও ভারতীয় ঘড়ি' : 'Everyday Tools: Calculator & India Clock (IST)'}
                </h3>
                <p className="sanjog-muted-text mt-1 text-sm text-[var(--sanjog-ink-secondary)]">
                  {isBn
                    ? 'শতাংশ, GST, সঠিক ভারতীয় সময় (IST) এবং SMS, ইমেইল ও DigiLocker'
                    : 'Percentage, GST, live Asia/Kolkata time & date, SMS, email & DigiLocker'}
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenListen}
            className="sanjog-card flex items-center justify-between gap-4 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--sanjog-lavender-500)]"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)]">
                <Headphones className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="sanjog-display text-xl font-bold text-[var(--sanjog-ink-primary)]">
                  {isBn ? 'শুনুন: বাংলা সুর, শ্বাসব্যায়াম ও অডিও' : 'Listen: Raga Melodies, Breathing & Audio'}
                </h3>
                <p className="sanjog-muted-text mt-1 text-sm text-[var(--sanjog-ink-secondary)]">
                  {isBn
                    ? 'চোখের বিশ্রামের জন্য ৮টি আলাদা স্টিরিও অডিও ও স্পষ্ট বিবরণ'
                    : '8 distinct stereo audio tracks with clear Bengali & English transcripts'}
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
          </button>
        </div>

        {lastLesson && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--sanjog-lavender-500)]/60 bg-[var(--sanjog-surface)] px-5 py-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--sanjog-lavender-600)]">
                {isBn ? 'শেখা চালিয়ে যান' : 'Continue Learning'}
              </p>
              <p className="text-lg font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? lastLesson.titleBn : lastLesson.titleEn}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenLesson(lastLesson)}
              className="sanjog-primary-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--sanjog-navy-900)] px-4 py-2 text-base font-bold text-[#FAF7F0]"
            >
              <PlayCircle className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'পাঠ খুলুন' : 'Resume'}</span>
            </button>
          </div>
        )}
      </section>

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
              {isBn ? 'ভিডিও বিভাগ বেছে নিন' : 'Browse Bengali Video Categories'}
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
