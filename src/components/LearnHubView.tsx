import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Briefcase,
  Camera,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Instagram,
  Laptop,
  Lock,
  MessageCircle,
  PlayCircle,
  Search,
  Share2,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Wallet,
  Youtube,
} from 'lucide-react';
import { LESSON_CATEGORIES, LESSON_CATEGORY_MAP, LESSONS } from '../data/lessons';
import type {
  LanguageMode,
  LessonCategoryId,
  LessonDomainFilter,
  LessonItem,
} from '../types/sanjog';
import { buildGoogleSearchUrl, buildYouTubeSearchUrl } from '../utils/externalHandoffs';
import { searchLessons } from '../utils/lessonSearch';
import { toBengaliDigits } from '../utils/webvtt';

interface LearnHubViewProps {
  language: LanguageMode;
  initialCategory?: LessonCategoryId | null;
  initialQuery?: string;
  lastLesson: LessonItem | null;
  savedLessonIds: string[];
  completedLessonIds: string[];
  onOpenLesson: (lesson: LessonItem) => void;
  onToggleSaveLesson: (lessonId: string) => void;
  onShareLesson: (lesson: LessonItem) => void;
  onOpenSafety: () => void;
  onOpenMeta: () => void;
}

const DOMAIN_FILTERS: Array<{ id: LessonDomainFilter; labelBn: string; labelEn: string }> = [
  { id: 'all', labelBn: 'সব পাঠ', labelEn: 'All' },
  { id: 'beginner', labelBn: 'নতুনদের জন্য', labelEn: 'Beginner' },
  { id: 'intermediate', labelBn: 'মাঝারি', labelEn: 'Intermediate' },
  { id: 'safety', labelBn: 'নিরাপত্তা', labelEn: 'Safety' },
  { id: 'social_media', labelBn: 'সোশ্যাল মিডিয়া', labelEn: 'Social Media' },
  { id: 'business', labelBn: 'ব্যবসা', labelEn: 'Business' },
  { id: 'finance', labelBn: 'অর্থ ও সঞ্চয়', labelEn: 'Finance' },
  { id: 'ai', labelBn: 'এআই (AI)', labelEn: 'AI' },
  { id: 'skills', labelBn: 'দক্ষতা', labelEn: 'Skills' },
];

function LessonCategoryIcon({ id }: { id: LessonCategoryId }) {
  const cls = 'h-7 w-7 shrink-0 text-[var(--sanjog-lavender-600)]';
  switch (id) {
    case 'scam_awareness':
      return <ShieldAlert className="h-7 w-7 shrink-0 text-[#B42318]" aria-hidden="true" />;
    case 'youtube_mastery':
      return <Youtube className={cls} aria-hidden="true" />;
    case 'instagram_mastery':
      return <Instagram className={cls} aria-hidden="true" />;
    case 'whatsapp_business':
      return <MessageCircle className="h-7 w-7 shrink-0 text-[#15803D]" aria-hidden="true" />;
    case 'online_business':
      return <Briefcase className={cls} aria-hidden="true" />;
    case 'money_finance':
      return <Wallet className={cls} aria-hidden="true" />;
    case 'learn_ai':
      return <Cpu className={cls} aria-hidden="true" />;
    case 'digital_confidence':
      return <Smartphone className={cls} aria-hidden="true" />;
    case 'online_skills':
      return <Laptop className={cls} aria-hidden="true" />;
    case 'cybersecurity':
      return <Lock className={cls} aria-hidden="true" />;
    case 'digital_creativity':
      return <Camera className={cls} aria-hidden="true" />;
  }
}

export function LearnHubView({
  language,
  initialCategory = null,
  initialQuery = '',
  lastLesson,
  savedLessonIds,
  completedLessonIds,
  onOpenLesson,
  onToggleSaveLesson,
  onShareLesson,
  onOpenSafety,
  onOpenMeta,
}: LearnHubViewProps) {
  const isBn = language === 'bn';
  const [selectedCategory, setSelectedCategory] = useState<LessonCategoryId | null>(initialCategory);
  const [domainFilter, setDomainFilter] = useState<LessonDomainFilter>('all');
  const [query, setQuery] = useState(initialQuery);

  const filteredLessons = useMemo(
    () =>
      searchLessons({
        query: query.trim() || undefined,
        categoryId: selectedCategory ?? undefined,
        filter: domainFilter,
      }),
    [query, selectedCategory, domainFilter],
  );

  const beginnerRecommendations = useMemo(
    () =>
      LESSONS.filter(
        (l) =>
          l.id === 'scam-upi-otp-kyc' ||
          l.id === 'ai-basics-prompts' ||
          l.id === 'meta-whatsapp-business-mastery' ||
          l.id === 'fin-budget-saving',
      ),
    [],
  );

  const isFilteredView = Boolean(selectedCategory || query.trim() || domainFilter !== 'all');
  const activeCatMeta = selectedCategory ? LESSON_CATEGORY_MAP[selectedCategory] : null;

  return (
    <div className="space-y-10">
      {/* Hero Header */}
      <section className="sanjog-navy-panel rounded-3xl bg-gradient-to-br from-[#0B1326] via-[#131F3E] to-[#1D2D59] p-6 text-[#FAF7F0] shadow-xl sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-base font-semibold text-[#D6CCFA]">
              {isBn ? 'শিখুন ও এগিয়ে চলুন · Learn & Grow' : 'Learn & Grow · শিখুন ও এগিয়ে চলুন'}
            </p>
            <h1 className="sanjog-display mt-2 text-3xl font-bold leading-tight text-[#FAF7F0] sm:text-4xl">
              {isBn ? 'শিখুন, জানুন, এগিয়ে চলুন।' : 'Learn, Know, and Move Forward.'}
            </h1>
            <p className="mt-3 text-lg leading-relaxed text-[#E6E0D3] sm:text-xl">
              {isBn
                ? 'প্রতিদিন নতুন কিছু শিখুন। প্রযুক্তির সঙ্গে থাকুন, নিরাপদে থাকুন। প্রতিটি পাঠে রয়েছে সহজ বাংলা ব্যাখ্যা, শুনে শেখার ব্যবস্থা ও ছোট কুইজ।'
                : 'Learn something practical every day. Stay confident and safe online with easy Bengali-first lessons, read-aloud audio, and short quizzes.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenSafety}
              className="inline-flex min-h-[50px] items-center gap-2 rounded-2xl bg-[#B42318] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#912018]"
            >
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'প্রতারিত হলে সাহায্য (১৯৩০)' : 'Scam Help (1930)'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenMeta}
              className="inline-flex min-h-[50px] items-center gap-2 rounded-2xl border border-[#9E8CE2]/60 bg-white/10 px-5 py-3 text-base font-bold text-[#FAF7F0] transition-colors hover:bg-white/20"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'সামাজিক যোগাযোগ (Meta)' : 'Meta Connect'}</span>
            </button>
          </div>
        </div>

        {/* Unified Lesson Search (Wispr Flow / Voice Typing Compatible) */}
        <div className="mt-7">
          <label htmlFor="learn-search-input" className="sr-only">
            {isBn ? 'পাঠ বা বিষয় খুঁজুন' : 'Search lessons or topics'}
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#475467]"
                aria-hidden="true"
              />
              <input
                id="learn-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isBn
                    ? 'খুঁজুন: সাইবার প্রতারণা, UPI, ইউটিউব, ইনস্টাগ্রাম, AI, টাকা সঞ্চয়...'
                    : 'Search: OTP fraud, YouTube, Instagram, AI, saving money, WhatsApp Business...'
                }
                aria-describedby="learn-search-hint"
                className="min-h-[54px] w-full rounded-2xl border-2 border-transparent bg-[#FAF7F0] py-3 pr-4 pl-12 text-lg text-[#0B1326] placeholder:text-[#5B6476] focus:border-[#B6A4F2]"
              />
            </div>
            {(query || selectedCategory || domainFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory(null);
                  setDomainFilter('all');
                }}
                className="min-h-[54px] rounded-2xl border border-white/25 bg-white/10 px-5 py-3 text-base font-semibold text-[#FAF7F0] hover:bg-white/20"
              >
                {isBn ? 'ফিল্টার সরান' : 'Clear filters'}
              </button>
            )}
          </div>
          <p id="learn-search-hint" className="mt-2 text-sm text-[#CFC4F7]">
            {isBn
              ? 'বাংলা, ইংরেজি বা মিশ্র ভাষায় লিখুন—ডিভাইসের ভয়েস টাইপিং বা Wispr Flow-ও কাজ করবে।'
              : 'Type in Bengali, English, or Banglish—compatible with device voice typing and Wispr Flow.'}
          </p>
        </div>

        {/* Filter Chips */}
        <div
          className="mt-5 flex flex-wrap gap-2"
          role="group"
          aria-label={isBn ? 'পাঠের ফিল্টার' : 'Lesson filters'}
        >
          {DOMAIN_FILTERS.map((f) => {
            const active = domainFilter === f.id && !selectedCategory;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedCategory(null);
                  setDomainFilter(f.id);
                }}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-base font-semibold transition-colors ${
                  active
                    ? 'bg-[#D6CCFA] text-[#0B1326]'
                    : 'border border-white/20 bg-white/10 text-[#FAF7F0] hover:bg-white/20'
                }`}
              >
                {isBn ? f.labelBn : f.labelEn}
              </button>
            );
          })}
        </div>
      </section>

      {/* Continue Learning & Progress Bar */}
      {(lastLesson || completedLessonIds.length > 0 || savedLessonIds.length > 0) && (
        <section
          aria-labelledby="continue-learning-heading"
          className="sanjog-card rounded-3xl border border-[var(--sanjog-lavender-500)] bg-[var(--sanjog-surface)] p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="continue-learning-heading"
                className="text-xl font-bold text-[var(--sanjog-ink-primary)] sm:text-2xl"
              >
                {isBn ? 'শেখা চালিয়ে যান' : 'Continue Learning'}
              </h2>
              <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
                {isBn
                  ? `সম্পন্ন পাঠ: ${toBengaliDigits(completedLessonIds.length)}/${toBengaliDigits(LESSONS.length)} · সংরক্ষিত পাঠ: ${toBengaliDigits(savedLessonIds.length)}`
                  : `Completed: ${completedLessonIds.length}/${LESSONS.length} · Saved lessons: ${savedLessonIds.length}`}
              </p>
            </div>
            {lastLesson && (
              <button
                type="button"
                onClick={() => onOpenLesson(lastLesson)}
                className="sanjog-primary-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[var(--sanjog-navy-900)] px-5 py-3 text-base font-bold text-[#FAF7F0]"
              >
                <PlayCircle className="h-5 w-5" aria-hidden="true" />
                <span>{isBn ? lastLesson.titleBn : lastLesson.titleEn}</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Filtered / Searched Lesson Results */}
      {isFilteredView ? (
        <section aria-labelledby="filtered-lessons-heading" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="filtered-lessons-heading"
                className="text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
              >
                {activeCatMeta
                  ? isBn
                    ? activeCatMeta.titleBn
                    : activeCatMeta.titleEn
                  : query.trim()
                    ? isBn
                      ? `"${query.trim()}"-এর পাঠের ফলাফল`
                      : `Lesson results for "${query.trim()}"`
                    : isBn
                      ? 'নির্বাচিত পাঠসমূহ'
                      : 'Filtered Lessons'}
              </h2>
              <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
                {isBn
                  ? `${toBengaliDigits(filteredLessons.length)}টি সংযোগ পাঠ পাওয়া গেছে`
                  : `${filteredLessons.length} Sanjog lessons found`}
              </p>
            </div>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="sanjog-secondary-btn min-h-[46px] rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2 text-base font-semibold text-[var(--sanjog-ink-primary)]"
              >
                {isBn ? 'সব বিভাগ দেখুন' : 'All Categories'}
              </button>
            )}
          </div>

          {filteredLessons.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {filteredLessons.map((lesson) => {
                const isSaved = savedLessonIds.includes(lesson.id);
                const isDone = completedLessonIds.includes(lesson.id);
                const cat = LESSON_CATEGORY_MAP[lesson.categoryId];
                return (
                  <article
                    key={lesson.id}
                    className="sanjog-card flex flex-col justify-between rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                        <span className="rounded-lg bg-[var(--sanjog-lavender-200)] px-3 py-1 text-[var(--sanjog-navy-900)]">
                          {lesson.contentType === 'official_guide'
                            ? isBn
                              ? 'অফিশিয়াল গাইড'
                              : 'Official Guide'
                            : isBn
                              ? 'সংযোগ পাঠ'
                              : 'Sanjog Lesson'}
                        </span>
                        <span className="text-[var(--sanjog-ink-secondary)]">
                          {lesson.level === 'beginner'
                            ? isBn
                              ? 'নতুনদের জন্য'
                              : 'Beginner'
                            : isBn
                              ? 'মাঝারি'
                              : 'Intermediate'}{' '}
                          · {isBn ? lesson.durationBn : lesson.durationEn}
                        </span>
                      </div>

                      <h3 className="sanjog-display mt-3 text-xl font-bold leading-snug text-[var(--sanjog-ink-primary)]">
                        {isBn ? lesson.titleBn : lesson.titleEn}
                      </h3>
                      <p className="sanjog-muted-text mt-1 text-sm font-medium text-[var(--sanjog-lavender-600)]">
                        {isBn ? cat?.titleBn : cat?.titleEn}
                      </p>
                      <p className="sanjog-muted-text mt-3 text-base leading-relaxed text-[var(--sanjog-ink-secondary)]">
                        {isBn ? lesson.introBn : lesson.introEn}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sanjog-border)] pt-4">
                      <button
                        type="button"
                        onClick={() => onOpenLesson(lesson)}
                        className="sanjog-primary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--sanjog-navy-900)] px-5 py-2.5 text-base font-bold text-[#FAF7F0]"
                      >
                        <BookOpen className="h-5 w-5" aria-hidden="true" />
                        <span>{isDone ? (isBn ? 'আবার পড়ুন' : 'Review Lesson') : isBn ? 'শেখা শুরু করুন' : 'Start Lesson'}</span>
                      </button>

                      <div className="flex items-center gap-2">
                        {isDone && (
                          <span
                            className="inline-flex items-center gap-1 rounded-xl bg-[#ECF8EF] px-3 py-2 text-sm font-bold text-[#154C26]"
                            title={isBn ? 'সম্পন্ন' : 'Completed'}
                          >
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>{isBn ? 'সম্পন্ন' : 'Done'}</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleSaveLesson(lesson.id)}
                          aria-label={
                            isSaved
                              ? isBn
                                ? 'সংরক্ষণ সরান'
                                : 'Remove bookmark'
                              : isBn
                                ? 'পাঠ সংরক্ষণ করুন'
                                : 'Bookmark lesson'
                          }
                          className="sanjog-secondary-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)]"
                        >
                          <Bookmark
                            className={`h-5 w-5 ${isSaved ? 'fill-current text-[var(--sanjog-lavender-600)]' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onShareLesson(lesson)}
                          aria-label={isBn ? 'হোয়াটসঅ্যাপে পাঠ শেয়ার করুন' : 'Share lesson on WhatsApp'}
                          className="sanjog-secondary-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)]"
                        >
                          <Share2 className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-8 text-center">
              <p className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn
                  ? 'সংযোগের স্থানীয় পাঠে সরাসরি মিল পাওয়া যায়নি।'
                  : 'No direct match found in Sanjog’s local lessons.'}
              </p>
              <p className="sanjog-muted-text mt-2 text-base text-[var(--sanjog-ink-secondary)]">
                {isBn
                  ? 'আপনি চাইলে নিচের বাহ্যিক লিংকের মাধ্যমে YouTube বা Google-এ খুঁজতে পারেন (স্পষ্টভাবে বাহ্যিক হ্যান্ডঅফ)।'
                  : 'You can search externally on YouTube or Google using the labelled handoffs below.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <a
                  href={buildYouTubeSearchUrl(query)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-5 py-2.5 text-base font-semibold text-[var(--sanjog-ink-primary)]"
                >
                  <span>{isBn ? 'YouTube-এ খুঁজুন (বাহ্যিক)' : 'Search on YouTube (External)'}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={buildGoogleSearchUrl(query)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-5 py-2.5 text-base font-semibold text-[var(--sanjog-ink-primary)]"
                >
                  <span>{isBn ? 'Google-এ খুঁজুন (বাহ্যিক)' : 'Search on Google (External)'}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Recommended Beginner Lessons First */}
          <section aria-labelledby="recommended-beginner-heading">
            <div className="mb-5 flex items-center gap-2.5">
              <Sparkles className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
              <h2
                id="recommended-beginner-heading"
                className="text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
              >
                {isBn ? 'নতুনদের জন্য সেরা শুরু' : 'Recommended Beginner Lessons'}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {beginnerRecommendations.map((lesson) => (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => onOpenLesson(lesson)}
                  className="sanjog-card flex items-start justify-between gap-4 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--sanjog-lavender-500)]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--sanjog-lavender-600)]">
                      <span>{isBn ? 'সংযোগ পাঠ' : 'Sanjog Lesson'}</span>
                      <span>·</span>
                      <span>{isBn ? lesson.durationBn : lesson.durationEn}</span>
                    </div>
                    <h3 className="sanjog-display mt-1.5 text-xl font-bold text-[var(--sanjog-ink-primary)]">
                      {isBn ? lesson.titleBn : lesson.titleEn}
                    </h3>
                    <p className="sanjog-muted-text mt-1.5 line-clamp-2 text-base text-[var(--sanjog-ink-secondary)]">
                      {isBn ? lesson.introBn : lesson.introEn}
                    </p>
                  </div>
                  <ArrowRight
                    className="mt-2 h-6 w-6 shrink-0 text-[var(--sanjog-lavender-600)]"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </section>

          {/* All 11 Learn & Grow Categories */}
          <section aria-labelledby="learn-categories-heading">
            <div className="mb-6">
              <h2
                id="learn-categories-heading"
                className="text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
              >
                {isBn ? 'শেখার বিভাগসমূহ (১১টি বিষয়)' : 'Learning Categories (11 Topics)'}
              </h2>
              <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
                {isBn
                  ? 'প্রতিটি বিভাগে সহজ বাংলায় লেখা বাস্তব পাঠ, উদাহরণ ও কুইজ আছে।'
                  : 'Every category contains genuine beginner-friendly lessons, Indian examples, and interactive quizzes.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {LESSON_CATEGORIES.map((category) => {
                const count = LESSONS.filter((l) => l.categoryId === category.id).length;
                return (
                  <article
                    key={category.id}
                    className="sanjog-card flex flex-col justify-between rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--sanjog-surface-soft)]">
                          <LessonCategoryIcon id={category.id} />
                        </div>
                        <span className="rounded-lg bg-[var(--sanjog-surface-soft)] px-3 py-1 text-sm font-semibold text-[var(--sanjog-ink-secondary)]">
                          {category.level === 'beginner'
                            ? isBn
                              ? 'নতুনদের জন্য'
                              : 'Beginner'
                            : isBn
                              ? 'মাঝারি'
                              : 'Intermediate'}
                        </span>
                      </div>

                      <h3 className="sanjog-display mt-4 text-xl font-bold text-[var(--sanjog-ink-primary)]">
                        {isBn ? category.titleBn : category.titleEn}
                      </h3>
                      <p className="text-sm font-medium text-[var(--sanjog-ink-secondary)]">
                        {isBn ? category.titleEn : category.titleBn}
                      </p>
                      <p className="sanjog-muted-text mt-2.5 text-base leading-relaxed text-[var(--sanjog-ink-secondary)]">
                        {isBn ? category.descriptionBn : category.descriptionEn}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--sanjog-border)] pt-4">
                      <span className="text-sm font-semibold text-[var(--sanjog-ink-secondary)]">
                        {isBn
                          ? `${toBengaliDigits(count)}টি পাঠ · ${category.estimatedTimeBn}`
                          : `${count} lessons · ${category.estimatedTimeEn}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(category.id)}
                        className="sanjog-primary-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--sanjog-navy-900)] px-4 py-2 text-base font-bold text-[#FAF7F0]"
                      >
                        <span>{isBn ? 'শিখুন' : 'Start'}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
