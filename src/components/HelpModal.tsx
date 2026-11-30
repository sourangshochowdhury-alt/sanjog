import { useEffect } from 'react';
import { Mic, PlayCircle, Subtitles, X } from 'lucide-react';
import type { LanguageMode } from '../types/sanjog';

interface HelpModalProps {
  isOpen: boolean;
  language: LanguageMode;
  onClose: () => void;
  onTryExample: (utterance: string) => void;
}

const EXAMPLE_GROUPS = [
  {
    titleBn: 'ভিডিও খুঁজতে বলুন',
    titleEn: 'To find videos',
    examples: [
      'একটা বাংলা গল্প দেখাও',
      'রবীন্দ্রসঙ্গীত চালাও',
      'রান্নার ভিডিও দেখাও',
      'শিক্ষামূলক ভিডিও খুঁজে দাও',
    ],
  },
  {
    titleBn: 'ভিডিও বেছে নিতে ও চালাতে বলুন',
    titleEn: 'To select & control playback',
    examples: [
      'প্রথম ভিডিওটা চালাও',
      'দ্বিতীয় ভিডিওটা চালাও',
      'ভিডিওটা থামাও',
      'আবার চালাও',
      'দশ সেকেন্ড এগিয়ে যাও',
      'আস্তে চালাও',
      'সাবটাইটেল দেখাও',
      'পরের ভিডিও',
      'ফিরে যাও',
    ],
  },
  {
    titleBn: 'শেখা, হোয়াটসঅ্যাপ ও নিরাপত্তার জন্য বলুন',
    titleEn: 'To learn, share via WhatsApp & stay safe',
    examples: [
      'আমাকে অনলাইন প্রতারণা থেকে বাঁচতে শেখাও',
      'আমি AI শিখতে চাই',
      'আমাকে টাকা সঞ্চয় করতে শেখাও',
      'আমার পরিবারের কাউকে সাহায্যের মেসেজ পাঠাতে চাই',
      'আমার সাহায্য দরকার',
    ],
  },
];

export function HelpModal({ isOpen, language, onClose, onTryExample }: HelpModalProps) {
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
      aria-labelledby="help-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="sanjog-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 text-[var(--sanjog-ink-primary)] shadow-2xl sm:rounded-3xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="help-modal-title" className="text-2xl font-bold sm:text-3xl">
              {isBn ? 'সংযোগ ব্যবহারের সহজ নিয়ম' : 'How to Use Sanjog'}
            </h2>
            <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'কথা বলুন, লেখা দেখে নিশ্চিত করুন, আর আরামে ভিডিও দেখুন।'
                : 'Speak naturally, confirm what you said, and enjoy effortless playback.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'সহায়তা বন্ধ করুন' : 'Close help'}
            className="sanjog-secondary-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 3 Clear Steps */}
        <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <li className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-4">
            <Mic className="h-7 w-7 text-[#5C46AE]" aria-hidden="true" />
            <p className="mt-2 text-lg font-bold">{isBn ? '১. কথা বলুন' : '1. Speak or Type'}</p>
            <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? '"কথা বলুন" বোতামে চাপ দিয়ে বাংলা বা ইংরেজিতে বলুন।'
                : 'Press Speak Now or type in Bengali/English.'}
            </p>
          </li>
          <li className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-4">
            <PlayCircle className="h-7 w-7 text-[#5C46AE]" aria-hidden="true" />
            <p className="mt-2 text-lg font-bold">{isBn ? '২. নিশ্চিত করুন' : '2. Confirm'}</p>
            <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'পর্দায় আপনার কথা দেখে "নিশ্চিত করুন" চাপুন বা বদলান।'
                : 'Review, edit, or replay the transcript before confirming.'}
            </p>
          </li>
          <li className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-4">
            <Subtitles className="h-7 w-7 text-[#5C46AE]" aria-hidden="true" />
            <p className="mt-2 text-lg font-bold">{isBn ? '৩. দেখুন ও নিয়ন্ত্রণ' : '3. Watch & Control'}</p>
            <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'কথা বলে ভিডিও থামান, এগিয়ে যান বা সাবটাইটেল দেখুন।'
                : 'Pause, resume, slow down, or toggle Bengali captions by voice.'}
            </p>
          </li>
        </ol>

        {/* Tryable Voice Examples */}
        <div className="mt-6 space-y-5">
          {EXAMPLE_GROUPS.map((group) => (
            <div key={group.titleEn}>
              <h3 className="text-lg font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? group.titleBn : group.titleEn}
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {group.examples.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => {
                      onTryExample(phrase);
                      onClose();
                    }}
                    className="sanjog-secondary-btn min-h-[46px] rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-4 py-2 text-base font-semibold text-[var(--sanjog-ink-primary)] transition-colors hover:border-[var(--sanjog-lavender-500)]"
                  >
                    "{phrase}"
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Keyboard Shortcuts & Wispr Flow Dictation Note */}
        <div className="mt-6 space-y-3 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-4 text-base text-[var(--sanjog-ink-secondary)]">
          <p>
            <strong className="text-[var(--sanjog-ink-primary)]">
              {isBn ? 'কীবোর্ড শর্টকাট (প্লেয়ারে): ' : 'Keyboard shortcuts (in player): '}
            </strong>
            {isBn
              ? 'Space (চালু/থামান) · বাম/ডান তীর (±১০ সেকেন্ড) · C (সাবটাইটেল)'
              : 'Space (Play/Pause) · Left/Right Arrows (±10s) · C (Captions)'}
          </p>
          <p>
            <strong className="text-[var(--sanjog-ink-primary)]">
              {isBn ? 'Wispr Flow ও ডিভাইস ভয়েস টাইপিং: ' : 'Wispr Flow & Device Voice Typing: '}
            </strong>
            {isBn
              ? 'সংযোগের সব লেখা বক্স স্ট্যান্ডার্ড অ্যাক্সেসিবল ফিল্ড—তাই আপনি Wispr Flow বা আপনার ফোন/কম্পিউটারের ভয়েস টাইপিং ব্যবহার করেও লিখতে ও সম্পাদনা করতে পারবেন (কোনো অতিরিক্ত অ্যাকাউন্ট বা প্লাগইন বাধ্যতামূলক নয়)।'
              : 'All Sanjog text inputs are standard accessible fields—you may use Wispr Flow or your device’s built-in voice typing to dictate and edit freely (neither is required to use Sanjog).'}
          </p>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="sanjog-primary-btn min-h-[48px] rounded-xl bg-[var(--sanjog-navy-900)] px-6 py-2.5 text-lg font-bold text-[#FAF7F0]"
          >
            {isBn ? 'বুঝেছি' : 'Got It'}
          </button>
        </div>
      </div>
    </div>
  );
}
