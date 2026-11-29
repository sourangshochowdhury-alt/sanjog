import { useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { AccessibilitySettings, FontScale, LanguageMode, SpeechLocale } from '../types/sanjog';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AccessibilitySettings;
  onUpdate: (patch: Partial<AccessibilitySettings>) => void;
  onReset: () => void;
  onClose: () => void;
}

export function SettingsModal({
  isOpen,
  settings,
  onUpdate,
  onReset,
  onClose,
}: SettingsModalProps) {
  const isBn = settings.language === 'bn';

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
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="sanjog-card max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 text-[var(--sanjog-ink-primary)] shadow-2xl sm:rounded-3xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="settings-modal-title" className="text-2xl font-bold sm:text-3xl">
              {isBn ? 'অ্যাক্সেসিবিলিটি ও সেটিংস' : 'Accessibility & Settings'}
            </h2>
            <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'আপনার পছন্দ স্বয়ংক্রিয়ভাবে এই ব্রাউজারে সংরক্ষিত থাকবে।'
                : 'Your preferences are saved automatically on this device.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'সেটিংস বন্ধ করুন' : 'Close settings'}
            className="sanjog-secondary-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Language */}
          <fieldset className="space-y-2.5">
            <legend className="text-lg font-bold">
              {isBn ? 'পর্দার ভাষা (Language)' : 'Display Language'}
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'bn', label: 'বাংলা (Bengali)' },
                  { id: 'en', label: 'English' },
                ] as Array<{ id: LanguageMode; label: string }>
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onUpdate({ language: option.id })}
                  aria-pressed={settings.language === option.id}
                  className={`min-h-[52px] rounded-xl border px-4 py-3 text-lg font-semibold transition-colors ${
                    settings.language === option.id
                      ? 'sanjog-primary-btn border-[var(--sanjog-navy-900)] bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                      : 'sanjog-secondary-btn border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Speech Recognition Locale */}
          <fieldset className="space-y-2.5">
            <legend className="text-lg font-bold">
              {isBn ? 'কণ্ঠস্বর চেনার ভাষা (মাইক্রোফোন)' : 'Voice Recognition Language'}
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'bn-IN', label: isBn ? 'বাংলা (ভারত · bn-IN)' : 'Bengali (bn-IN)' },
                  { id: 'en-IN', label: isBn ? 'English (ভারত · en-IN)' : 'English (en-IN)' },
                ] as Array<{ id: SpeechLocale; label: string }>
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onUpdate({ speechLocale: option.id })}
                  aria-pressed={settings.speechLocale === option.id}
                  className={`min-h-[52px] rounded-xl border px-4 py-3 text-base font-semibold transition-colors ${
                    settings.speechLocale === option.id
                      ? 'sanjog-primary-btn border-[var(--sanjog-navy-900)] bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                      : 'sanjog-secondary-btn border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Font Size */}
          <fieldset className="space-y-2.5">
            <legend className="text-lg font-bold">
              {isBn ? 'লেখার আকার' : 'Font Size'}
            </legend>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: 'normal', labelBn: 'স্বাভাবিক', labelEn: 'Normal' },
                  { id: 'large', labelBn: 'বড়', labelEn: 'Large' },
                  { id: 'xlarge', labelBn: 'অতি বড়', labelEn: 'Extra Large' },
                ] as Array<{ id: FontScale; labelBn: string; labelEn: string }>
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onUpdate({ fontSize: option.id })}
                  aria-pressed={settings.fontSize === option.id}
                  className={`min-h-[52px] rounded-xl border px-3 py-3 text-base font-semibold transition-colors ${
                    settings.fontSize === option.id
                      ? 'sanjog-primary-btn border-[var(--sanjog-navy-900)] bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                      : 'sanjog-secondary-btn border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)]'
                  }`}
                >
                  {isBn ? option.labelBn : option.labelEn}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Speech Replay Speed */}
          <fieldset className="space-y-2.5">
            <legend className="text-lg font-bold">
              {isBn ? 'কথা পড়ে শোনানোর গতি' : 'Speech Replay Speed'}
            </legend>
            <div className="grid grid-cols-3 gap-3">
              {[
                { rate: 0.75, labelBn: '০.৭৫× আস্তে', labelEn: '0.75x Slow' },
                { rate: 1, labelBn: '১× স্বাভাবিক', labelEn: '1x Normal' },
                { rate: 1.25, labelBn: '১.২৫× দ্রুত', labelEn: '1.25x Fast' },
              ].map((option) => (
                <button
                  key={option.rate}
                  type="button"
                  onClick={() => onUpdate({ speechRate: option.rate })}
                  aria-pressed={settings.speechRate === option.rate}
                  className={`min-h-[52px] rounded-xl border px-3 py-3 text-base font-semibold transition-colors ${
                    settings.speechRate === option.rate
                      ? 'sanjog-primary-btn border-[var(--sanjog-navy-900)] bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                      : 'sanjog-secondary-btn border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)]'
                  }`}
                >
                  {isBn ? option.labelBn : option.labelEn}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Toggles: High Contrast, Reduced Motion, Captions Default */}
          <div className="space-y-3 border-t border-[var(--sanjog-border)] pt-5">
            {[
              {
                key: 'highContrast' as const,
                titleBn: 'হাই কনট্রাস্ট মোড',
                titleEn: 'High Contrast Mode',
                descBn: 'অধিক স্পষ্ট রঙ ও মোটা বর্ডার চালু করুন',
                descEn: 'Maximum contrast palette with crisp borders',
                checked: settings.highContrast,
              },
              {
                key: 'reducedMotion' as const,
                titleBn: 'কম নড়াচড়া (Reduced Motion)',
                titleEn: 'Reduced Motion',
                descBn: 'অপ্রয়োজনীয় অ্যানিমেশন বন্ধ রাখুন',
                descEn: 'Disable decorative transitions and ripple motion',
                checked: settings.reducedMotion,
              },
              {
                key: 'captionsDefault' as const,
                titleBn: 'স্বয়ংক্রিয় বাংলা সাবটাইটেল',
                titleEn: 'Show Captions Automatically',
                descBn: 'ভিডিও শুরু হলেই বাংলা সাবটাইটেল দেখাবে',
                descEn: 'Enable Bengali captions whenever available',
                checked: settings.captionsDefault,
              },
            ].map((toggle) => (
              <div
                key={toggle.key}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-4"
              >
                <div>
                  <p className="text-lg font-bold">{isBn ? toggle.titleBn : toggle.titleEn}</p>
                  <p className="sanjog-muted-text text-sm text-[var(--sanjog-ink-secondary)]">
                    {isBn ? toggle.descBn : toggle.descEn}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={toggle.checked}
                  aria-label={isBn ? toggle.titleBn : toggle.titleEn}
                  onClick={() => onUpdate({ [toggle.key]: !toggle.checked })}
                  className={`min-h-[46px] min-w-[96px] shrink-0 rounded-xl px-4 py-2 text-base font-bold transition-colors ${
                    toggle.checked
                      ? 'sanjog-primary-btn bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                      : 'sanjog-secondary-btn border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] text-[var(--sanjog-ink-primary)]'
                  }`}
                >
                  {toggle.checked ? (isBn ? 'চালু' : 'On') : isBn ? 'বন্ধ' : 'Off'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sanjog-border)] pt-5">
          <button
            type="button"
            onClick={onReset}
            className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] px-4 py-2.5 text-base font-semibold"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'পূর্বের অবস্থায় ফিরুন' : 'Reset Defaults'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="sanjog-primary-btn min-h-[48px] rounded-xl bg-[var(--sanjog-navy-900)] px-6 py-2.5 text-lg font-bold text-[#FAF7F0]"
          >
            {isBn ? 'সম্পন্ন' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
