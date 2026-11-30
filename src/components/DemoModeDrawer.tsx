import { useEffect } from 'react';
import { Info, PlayCircle, X } from 'lucide-react';
import { DEMO_WALKTHROUGH_STEPS, EXTRA_DEMO_COMMANDS } from '../data/demoScript';
import type { LanguageMode, ViewMode } from '../types/sanjog';
import { toBengaliDigits } from '../utils/webvtt';

interface DemoModeDrawerProps {
  isOpen: boolean;
  language: LanguageMode;
  currentView: ViewMode;
  onClose: () => void;
  onResetDemo?: () => void;
  onInjectDemoUtterance: (utterance: string) => void;
}

export function DemoModeDrawer({
  isOpen,
  language,
  currentView,
  onClose,
  onResetDemo,
  onInjectDemoUtterance,
}: DemoModeDrawerProps) {
  const isBn = language === 'bn';

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="sanjog-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 text-[var(--sanjog-ink-primary)] shadow-2xl sm:rounded-3xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="demo-modal-title" className="text-2xl font-bold sm:text-3xl">
              {isBn ? 'বিচারক ডেমো মোড (নমুনা নির্দেশ)' : 'Judge Demonstration Mode'}
            </h2>
            <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'কথা না বলেই সম্পূর্ণ সংযোগ অভিজ্ঞতা ধাপে ধাপে পরীক্ষা করুন।'
                : 'Test the complete Sanjog voice pipeline step-by-step without needing a microphone.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'ডেমো মোড বন্ধ করুন' : 'Close Demo Mode'}
            className="sanjog-secondary-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Honest disclosure banner: Demo Mode NEVER claims simulated speech is real mic capture */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-4">
          <Info className="mt-0.5 h-6 w-6 shrink-0 text-[#5C46AE]" aria-hidden="true" />
          <p className="text-base leading-relaxed text-[var(--sanjog-ink-primary)]">
            {isBn
              ? 'স্বচ্ছতা বার্তা: ডেমো মোড মাইক্রোফোন অনুকরণ করে না। এটি কেবল নমুনা বাংলা নির্দেশ আপনার নিশ্চিতকরণ বক্সে পাঠায়, যাতে আপনি আসল ট্রান্সক্রিপ্ট নিশ্চিতকরণ, অনুসন্ধান এবং প্লেয়ার নিয়ন্ত্রণ পরীক্ষা করতে পারেন।'
              : 'Transparency note: Demo Mode does not simulate microphone speech recognition. It inserts sample Bengali commands into the real confirmation, deterministic intent, search, and playback workflow.'}
          </p>
        </div>

        {/* Guided Hackathon Walkthrough */}
        <div className="mt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[var(--sanjog-ink-primary)]">
              {isBn
                ? `প্রস্তাবিত ${toBengaliDigits(DEMO_WALKTHROUGH_STEPS.length)}-ধাপের ডেমো প্রবাহ`
                : `Recommended ${DEMO_WALKTHROUGH_STEPS.length}-Step Walkthrough`}
            </h3>
            {onResetDemo && (
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="sanjog-secondary-btn min-h-[40px] rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-3.5 py-1.5 text-sm font-bold text-[var(--sanjog-ink-primary)]"
              >
                {isBn ? 'ডেমো রিসেট করুন (হোমে যান)' : 'Reset Demo (Home)'}
              </button>
            )}
          </div>

          {DEMO_WALKTHROUGH_STEPS.map((step) => {
            const isSuggestedNow =
              step.recommendedView === 'any' || step.recommendedView === currentView;
            return (
              <div
                key={step.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#5C46AE]">
                    <span>
                      {isBn
                        ? `ধাপ ${toBengaliDigits(step.stepNumber)}`
                        : `Step ${step.stepNumber}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{isBn ? step.labelBn : step.labelEn}</span>
                    {isSuggestedNow && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{isBn ? 'এখন চেষ্টা করুন' : 'Ready now'}</span>
                      </>
                    )}
                  </div>
                  <p className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                    "{step.utteranceBn}"
                  </p>
                  <p className="sanjog-muted-text text-sm text-[var(--sanjog-ink-secondary)]">
                    {isBn ? step.expectedActionBn : step.expectedActionEn}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onInjectDemoUtterance(step.utteranceBn);
                    onClose();
                  }}
                  className="sanjog-primary-btn inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--sanjog-navy-900)] px-4 py-2.5 text-base font-bold text-[#FAF7F0] hover:bg-[var(--sanjog-navy-700)]"
                >
                  <PlayCircle className="h-5 w-5" aria-hidden="true" />
                  <span>{isBn ? 'এই নির্দেশ দিন' : 'Use Command'}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Additional Bengali, Mixed-language, and Unclear Intent Tests */}
        <div className="mt-6 border-t border-[var(--sanjog-border)] pt-5">
          <h3 className="text-lg font-bold text-[var(--sanjog-ink-primary)]">
            {isBn ? 'আরও নমুনা নির্দেশ পরীক্ষা করুন' : 'More Sample Commands'}
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {EXTRA_DEMO_COMMANDS.map((item) => (
              <button
                key={item.utteranceBn}
                type="button"
                onClick={() => {
                  onInjectDemoUtterance(item.utteranceBn);
                  onClose();
                }}
                className="sanjog-secondary-btn flex min-h-[52px] flex-col items-start justify-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-4 py-2.5 text-left transition-colors hover:border-[var(--sanjog-lavender-500)]"
              >
                <span className="text-base font-bold text-[var(--sanjog-ink-primary)]">
                  "{item.utteranceBn}"
                </span>
                <span className="sanjog-muted-text text-xs text-[var(--sanjog-ink-secondary)]">
                  {item.labelEn}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
