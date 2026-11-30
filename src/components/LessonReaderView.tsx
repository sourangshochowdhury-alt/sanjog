import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LESSON_CATEGORY_MAP, LESSONS } from '../data/lessons';
import type { AccessibilitySettings, LessonItem } from '../types/sanjog';
import { toBengaliDigits } from '../utils/webvtt';

export interface LessonVoiceSignal {
  id: number;
  action: 'LESSON_READ_ALOUD' | 'LESSON_SIMPLER' | 'LESSON_QUIZ' | 'LESSON_REPEAT';
}

interface LessonReaderViewProps {
  lesson: LessonItem;
  settings: AccessibilitySettings;
  isSaved: boolean;
  isCompleted: boolean;
  voiceSignal: LessonVoiceSignal | null;
  isSpeaking: boolean;
  isPaused: boolean;
  onSpeak: (text: string, locale: 'bn-IN' | 'en-IN') => void;
  onPauseSpeaking: () => void;
  onResumeSpeaking: () => void;
  onStopSpeaking: () => void;
  onToggleSave: (lessonId: string) => void;
  onToggleComplete: (lessonId: string) => void;
  onShareLesson: (lesson: LessonItem) => void;
  onQuickToggleFontSize: () => void;
  onBackToLearn: () => void;
  onOpenLesson: (lesson: LessonItem) => void;
  onOpenSafety: () => void;
}

export function LessonReaderView({
  lesson,
  settings,
  isSaved,
  isCompleted,
  voiceSignal,
  isSpeaking,
  isPaused,
  onSpeak,
  onPauseSpeaking,
  onResumeSpeaking,
  onStopSpeaking,
  onToggleSave,
  onToggleComplete,
  onShareLesson,
  onQuickToggleFontSize,
  onBackToLearn,
  onOpenLesson,
  onOpenSafety,
}: LessonReaderViewProps) {
  const isBn = settings.language === 'bn';
  const [simplerMode, setSimplerMode] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const quizSectionRef = useRef<HTMLElement>(null);
  const lastSignalIdRef = useRef<number>(0);

  const category = LESSON_CATEGORY_MAP[lesson.categoryId];

  const { prevLesson, nextLesson } = useMemo(() => {
    const idx = LESSONS.findIndex((l) => l.id === lesson.id);
    return {
      prevLesson: idx > 0 ? LESSONS[idx - 1] : null,
      nextLesson: idx >= 0 && idx < LESSONS.length - 1 ? LESSONS[idx + 1] : null,
    };
  }, [lesson.id]);

  // Reset quiz & simpler mode when changing lessons
  useEffect(() => {
    setSimplerMode(false);
    setSelectedAnswers({});
    onStopSpeaking();
  }, [lesson.id, onStopSpeaking]);

  const buildReadAloudText = (useSimple: boolean) => {
    if (isBn) {
      if (useSimple) {
        return `${lesson.titleBn}। সহজ ব্যাখ্যা: ${lesson.simpleSummaryBn}। বাস্তব উদাহরণ: ${lesson.exampleBn}`;
      }
      return `${lesson.titleBn}। ${lesson.introBn}। ${lesson.contentBn.join(' ')}। করণীয় ধাপসমূহ: ${lesson.stepsBn.join(' ')}`;
    }
    if (useSimple) {
      return `${lesson.titleEn}. Simple summary: ${lesson.simpleSummaryEn}. Example: ${lesson.exampleEn}`;
    }
    return `${lesson.titleEn}. ${lesson.introEn}. ${lesson.contentEn.join(' ')}`;
  };

  // Handle voice commands inside the lesson reader
  useEffect(() => {
    if (!voiceSignal || voiceSignal.id === lastSignalIdRef.current) return;
    lastSignalIdRef.current = voiceSignal.id;

    switch (voiceSignal.action) {
      case 'LESSON_READ_ALOUD':
      case 'LESSON_REPEAT':
        onSpeak(buildReadAloudText(simplerMode), isBn ? 'bn-IN' : 'en-IN');
        break;
      case 'LESSON_SIMPLER':
        setSimplerMode(true);
        onSpeak(buildReadAloudText(true), isBn ? 'bn-IN' : 'en-IN');
        break;
      case 'LESSON_QUIZ':
        quizSectionRef.current?.scrollIntoView({
          behavior: settings.reducedMotion ? 'auto' : 'smooth',
        });
        break;
    }
  });

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = lesson.quiz.reduce((acc, q) => {
    return acc + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            onStopSpeaking();
            onBackToLearn();
          }}
          className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] px-5 py-2.5 text-lg font-semibold text-[var(--sanjog-ink-primary)]"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{isBn ? 'শিখুন ও এগিয়ে চলুন-এ ফিরুন' : 'Back to Learn & Grow'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onQuickToggleFontSize}
            className="sanjog-secondary-btn inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] px-4 py-2 text-base font-semibold text-[var(--sanjog-ink-primary)]"
          >
            <Type className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'অক্ষরের মাপ' : 'Text Size'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(lesson.id)}
            aria-pressed={isSaved}
            className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl border px-4 py-2 text-base font-semibold ${
              isSaved
                ? 'border-[var(--sanjog-lavender-600)] bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)]'
                : 'border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] text-[var(--sanjog-ink-primary)]'
            }`}
          >
            <Bookmark className={`h-5 w-5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
            <span>{isSaved ? (isBn ? 'সংরক্ষিত' : 'Saved') : isBn ? 'সংরক্ষণ করুন' : 'Bookmark'}</span>
          </button>

          <button
            type="button"
            onClick={() => onShareLesson(lesson)}
            className="sanjog-secondary-btn inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#166534]/40 bg-[#ECF8EF] px-4 py-2 text-base font-semibold text-[#154C26]"
          >
            <Share2 className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'হোয়াটসঅ্যাপে পাঠান' : 'Share on WhatsApp'}</span>
          </button>
        </div>
      </div>

      {/* Lesson Hero Header */}
      <article className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-2.5 text-sm font-bold">
          <span className="rounded-lg bg-[var(--sanjog-lavender-200)] px-3 py-1 text-[var(--sanjog-navy-900)]">
            {lesson.contentType === 'official_guide'
              ? isBn
                ? 'অফিশিয়াল গাইড'
                : 'Official Guide'
              : isBn
                ? 'সংযোগ পাঠ'
                : 'Sanjog Lesson'}
          </span>
          <span className="rounded-lg bg-[var(--sanjog-surface-soft)] px-3 py-1 text-[var(--sanjog-ink-secondary)]">
            {isBn ? category?.titleBn : category?.titleEn}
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

        <h1 className="sanjog-display mt-4 text-3xl font-bold leading-snug text-[var(--sanjog-ink-primary)] sm:text-4xl">
          {isBn ? lesson.titleBn : lesson.titleEn}
        </h1>
        <p className="sanjog-muted-text mt-1 text-base font-medium text-[var(--sanjog-ink-secondary)]">
          {isBn ? lesson.titleEn : lesson.titleBn}
        </p>

        <p className="mt-4 text-xl leading-relaxed text-[var(--sanjog-ink-primary)]">
          {isBn ? lesson.introBn : lesson.introEn}
        </p>

        {/* Primary Lesson Audio & Simplicity Controls */}
        <div className="mt-6 flex flex-wrap gap-3">
          {isSpeaking ? (
            <>
              <button
                type="button"
                onClick={isPaused ? onResumeSpeaking : onPauseSpeaking}
                className="sanjog-secondary-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-5 py-3 text-lg font-bold text-[var(--sanjog-ink-primary)]"
              >
                {isPaused ? (
                  <>
                    <Play className="h-5 w-5" aria-hidden="true" />
                    <span>{isBn ? 'আবার চালু করুন' : 'Resume'}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-5 w-5" aria-hidden="true" />
                    <span>{isBn ? 'বিরতি দিন' : 'Pause'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onSpeak(buildReadAloudText(simplerMode), isBn ? 'bn-IN' : 'en-IN')}
                className="sanjog-secondary-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-5 py-3 text-lg font-bold text-[var(--sanjog-ink-primary)]"
              >
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
                <span>{isBn ? 'আবার শোনাও' : 'Repeat'}</span>
              </button>
              <button
                type="button"
                onClick={onStopSpeaking}
                className="inline-flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-[#B42318] px-6 py-3 text-lg font-bold text-white"
              >
                <VolumeX className="h-5 w-5" aria-hidden="true" />
                <span>{isBn ? 'শোনা বন্ধ করুন' : 'Stop Reading'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onSpeak(buildReadAloudText(simplerMode), isBn ? 'bn-IN' : 'en-IN')}
              className="sanjog-primary-btn inline-flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-[var(--sanjog-navy-900)] px-6 py-3 text-lg font-bold text-[#FAF7F0]"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'পাঠটি শুনে শিখুন (Read Aloud)' : 'Read Lesson Aloud'}</span>
            </button>
          )}

          <button
            type="button"
            aria-pressed={simplerMode}
            onClick={() => setSimplerMode((prev) => !prev)}
            className={`inline-flex min-h-[52px] items-center gap-2 rounded-2xl border px-5 py-3 text-lg font-bold transition-colors ${
              simplerMode
                ? 'border-[var(--sanjog-lavender-600)] bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)]'
                : 'border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)]'
            }`}
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            <span>
              {simplerMode
                ? isBn
                  ? 'সম্পূর্ণ ব্যাখ্যা দেখুন'
                  : 'Show Full Lesson'
                : isBn
                  ? 'আরও সহজ করে বোঝাও'
                  : 'Explain More Simply'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              quizSectionRef.current?.scrollIntoView({
                behavior: settings.reducedMotion ? 'auto' : 'smooth',
              })
            }
            className="sanjog-secondary-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-5 py-3 text-lg font-semibold text-[var(--sanjog-ink-primary)]"
          >
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'কুইজে যান' : 'Go to Quiz'}</span>
          </button>
        </div>

        {/* Financial Disclaimer Banner when applicable */}
        {lesson.financialDisclaimer && (
          <div
            role="note"
            className="mt-6 flex items-start gap-3 rounded-2xl border border-[#E6C596] bg-[#FFF8EB] p-5 text-base text-[#4A2E05]"
          >
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#B45309]" aria-hidden="true" />
            <div>
              <p className="font-bold">
                {isBn
                  ? 'আর্থিক শিক্ষা সংক্রান্ত গুরুত্বপূর্ণ ঘোষণা:'
                  : 'Financial Education Notice:'}
              </p>
              <p className="mt-1">
                {isBn
                  ? 'এই অংশটি শুধুমাত্র সাধারণ আর্থিক শিক্ষা ও সচেতনতার জন্য—এটি কোনো ব্যক্তিগত বিনিয়োগ বা শেয়ার কেনার পরামর্শ নয়। (This section is for financial education and general awareness, not personalised financial or investment advice.)'
                  : 'This section is for financial education and general awareness, not personalised financial or investment advice.'}
              </p>
            </div>
          </div>
        )}

        {/* Safety Note Callout */}
        {lesson.safetyNoteBn && (
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#F2B8B5] bg-[#FEF3F2] p-5 text-base text-[#7A271A] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[#B42318]" aria-hidden="true" />
              <p className="font-semibold">
                {isBn ? lesson.safetyNoteBn : lesson.safetyNoteEn}
              </p>
            </div>
            {lesson.categoryId === 'scam_awareness' && (
              <button
                type="button"
                onClick={onOpenSafety}
                className="shrink-0 rounded-xl bg-[#B42318] px-4 py-2.5 text-base font-bold text-white hover:bg-[#912018]"
              >
                {isBn ? '১৯৩০ সাহায্য হাব' : '1930 Safety Hub'}
              </button>
            )}
          </div>
        )}

        {/* Simpler Summary OR Detailed Explanation */}
        <div className="mt-8 space-y-6">
          {simplerMode ? (
            <div className="rounded-2xl border-2 border-[var(--sanjog-lavender-500)] bg-[var(--sanjog-ivory-100)] p-6">
              <h2 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'একদম সহজ সারাংশ' : 'Super Simple Explanation'}
              </h2>
              <p className="mt-3 text-xl leading-relaxed text-[var(--sanjog-ink-primary)]">
                {isBn ? lesson.simpleSummaryBn : lesson.simpleSummaryEn}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {(isBn ? lesson.contentBn : lesson.contentEn).map((para, idx) => (
                <p
                  key={idx}
                  className="text-lg leading-relaxed text-[var(--sanjog-ink-primary)] sm:text-xl"
                >
                  {para}
                </p>
              ))}
            </div>
          )}

          {/* Key Learning Points */}
          <div className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-6">
            <h2 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
              {isBn ? 'মূল শিক্ষণীয় বিষয়' : 'Key Takeaways'}
            </h2>
            <ul className="mt-3 space-y-2.5 text-lg text-[var(--sanjog-ink-primary)]">
              {(isBn ? lesson.keyPointsBn : lesson.keyPointsEn).map((pt, i) => (
                <li key={i} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-1 h-5 w-5 shrink-0 text-[var(--sanjog-lavender-600)]"
                    aria-hidden="true"
                  />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Practical Indian / Bengali Example */}
          <div className="rounded-2xl border border-[var(--sanjog-lavender-500)]/50 bg-[var(--sanjog-lavender-200)]/30 p-6">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
              <h2 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'বাস্তব জীবনের উদাহরণ' : 'Real-Life Example'}
              </h2>
            </div>
            <p className="mt-3 text-lg leading-relaxed text-[var(--sanjog-ink-primary)]">
              {isBn ? lesson.exampleBn : lesson.exampleEn}
            </p>
          </div>

          {/* Step-by-step Action Guide */}
          <div className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-6">
            <h2 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
              {isBn ? 'ধাপে ধাপে করণীয়' : 'Step-by-Step Guide'}
            </h2>
            <ol className="mt-3 space-y-3 text-lg text-[var(--sanjog-ink-primary)]">
              {(isBn ? lesson.stepsBn : lesson.stepsEn).map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--sanjog-navy-900)] text-base font-bold text-[#FAF7F0]">
                    {isBn ? toBengaliDigits(i + 1) : i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Authoritative External References + Freshness */}
        {lesson.sources.length > 0 && (
          <div className="mt-8 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-ivory-100)] p-5">
            <h2 className="text-lg font-bold text-[var(--sanjog-ink-primary)]">
              {isBn ? 'নির্ভরযোগ্য অফিসিয়াল সূত্র (বাহ্যিক লিংক)' : 'Authoritative Official Sources (External Links)'}
            </h2>
            <ul className="mt-3 space-y-2.5">
              {lesson.sources.map((src) => (
                <li key={src.url} className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-[var(--sanjog-ink-primary)]">
                      {isBn ? src.labelBn : src.labelEn}
                    </span>{' '}
                    <span className="text-sm text-[var(--sanjog-ink-secondary)]">
                      ({src.organization})
                    </span>
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-3.5 py-1.5 text-sm font-bold text-[var(--sanjog-navy-900)] hover:bg-[var(--sanjog-lavender-200)]/40"
                  >
                    <span>{isBn ? 'অফিশিয়াল সাইট খুলুন' : 'Open Official Site'}</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <p className="sanjog-muted-text mt-3 text-sm text-[var(--sanjog-ink-secondary)]">
              {isBn ? lesson.freshnessNoteBn : lesson.freshnessNoteEn} ·{' '}
              {isBn ? `হালনাগাদ: ${lesson.updatedDate}` : `Updated: ${lesson.updatedDate}`}
            </p>
          </div>
        )}
      </article>

      {/* Interactive Quiz Section */}
      <section
        ref={quizSectionRef}
        aria-labelledby="lesson-quiz-heading"
        className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 sm:p-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="lesson-quiz-heading"
              className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
            >
              {isBn ? 'ছোট কুইজ — নিজেকে যাচাই করুন' : 'Quick Quiz — Check Your Understanding'}
            </h2>
            <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'কোনো তাড়া নেই—প্রতিটি উত্তরের সাথে সহজ ব্যাখ্যা দেওয়া আছে।'
                : 'Take your time—every answer includes a clear explanation.'}
            </p>
          </div>

          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => setSelectedAnswers({})}
              className="sanjog-secondary-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-4 py-2 text-base font-semibold"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'আবার চেষ্টা করুন' : 'Reset Quiz'}</span>
            </button>
          )}
        </div>

        <div className="mt-6 space-y-6">
          {lesson.quiz.map((q, qIdx) => {
            const picked = selectedAnswers[q.id];
            const isAnswered = typeof picked === 'number';
            const isCorrect = picked === q.correctIndex;
            const options = isBn ? q.optionsBn : q.optionsEn;

            return (
              <div
                key={q.id}
                className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-5"
              >
                <p className="text-lg font-bold text-[var(--sanjog-ink-primary)]">
                  {isBn ? `${toBengaliDigits(qIdx + 1)}. ${q.questionBn}` : `${qIdx + 1}. ${q.questionEn}`}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3">
                  {options.map((opt, oIdx) => {
                    const chosen = picked === oIdx;
                    const showRight = isAnswered && oIdx === q.correctIndex;
                    const showWrong = chosen && !isCorrect;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [q.id]: oIdx,
                          }))
                        }
                        aria-pressed={chosen}
                        className={`min-h-[50px] rounded-xl border-2 px-4 py-3 text-left text-base font-semibold transition-colors ${
                          showRight
                            ? 'border-[#166534] bg-[#ECF8EF] text-[#154C26]'
                            : showWrong
                              ? 'border-[#B42318] bg-[#FEF3F2] text-[#7A271A]'
                              : 'border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] text-[var(--sanjog-ink-primary)] hover:border-[var(--sanjog-lavender-500)]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-4 rounded-xl p-4 text-base font-medium ${
                      isCorrect
                        ? 'bg-[#ECF8EF] text-[#154C26]'
                        : 'bg-[#FFF8EB] text-[#4A2E05]'
                    }`}
                  >
                    <p className="font-bold">
                      {isCorrect
                        ? isBn
                          ? 'চমৎকার! সঠিক উত্তর।'
                          : 'Well done! Correct answer.'
                        : isBn
                          ? 'ভালো চেষ্টা! সঠিক বিষয়টি জেনে নিন:'
                          : 'Good try! Here is why:'}
                    </p>
                    <p className="mt-1">{isBn ? q.explanationBn : q.explanationEn}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {answeredCount === lesson.quiz.length && (
          <div className="mt-6 rounded-2xl border border-[#B8D8C0] bg-[#ECF8EF] p-5 text-center text-lg font-bold text-[#154C26]">
            {isBn
              ? `আপনি ${toBengaliDigits(lesson.quiz.length)}টির মধ্যে ${toBengaliDigits(correctCount)}টি সঠিক উত্তর দিয়েছেন!`
              : `You answered ${correctCount} out of ${lesson.quiz.length} correctly!`}
          </div>
        )}
      </section>

      {/* Completion & Next Lesson Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6">
        <button
          type="button"
          onClick={() => onToggleComplete(lesson.id)}
          aria-pressed={isCompleted}
          className={`inline-flex min-h-[52px] items-center gap-2.5 rounded-2xl px-6 py-3 text-lg font-bold transition-colors ${
            isCompleted
              ? 'bg-[#166534] text-white'
              : 'border-2 border-[var(--sanjog-navy-900)] bg-[var(--sanjog-surface)] text-[var(--sanjog-ink-primary)] hover:bg-[var(--sanjog-surface-soft)]'
          }`}
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          <span>
            {isCompleted
              ? isBn
                ? 'পাঠ সম্পন্ন হয়েছে ✓'
                : 'Lesson Completed ✓'
              : isBn
                ? 'সম্পন্ন হিসেবে চিহ্নিত করুন'
                : 'Mark as Completed'}
          </span>
        </button>

        <div className="flex flex-wrap gap-3">
          {prevLesson && (
            <button
              type="button"
              onClick={() => onOpenLesson(prevLesson)}
              className="sanjog-secondary-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-5 py-3 text-base font-bold text-[var(--sanjog-ink-primary)]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'আগের পাঠ' : 'Previous Lesson'}</span>
            </button>
          )}

          {nextLesson && (
            <button
              type="button"
              onClick={() => onOpenLesson(nextLesson)}
              className="sanjog-primary-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[var(--sanjog-navy-900)] px-6 py-3 text-lg font-bold text-[#FAF7F0]"
            >
              <span>
                {isBn ? `পরের পাঠ: ${nextLesson.titleBn}` : `Next: ${nextLesson.titleEn}`}
              </span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
