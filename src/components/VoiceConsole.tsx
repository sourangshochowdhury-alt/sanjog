import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Contrast,
  Globe,
  HelpCircle,
  Keyboard,
  Mic,
  MicOff,
  PlayCircle,
  RotateCcw,
  Send,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import type { MicrophonePhase } from '../hooks/useSpeechRecognition';
import type {
  AccessibilitySettings,
  ParsedIntent,
  VoiceError,
  VoiceStatus,
} from '../types/sanjog';
import { parseVoiceIntent } from '../utils/intentParser';

interface VoiceConsoleProps {
  settings: AccessibilitySettings;
  voiceStatus: VoiceStatus;
  isMicSupported: boolean;
  isListening: boolean;
  micPhase: MicrophonePhase;
  interimTranscript: string;
  draftTranscript: string;
  draftAlternatives: string[];
  draftSource: 'microphone' | 'typed' | 'demo';
  voiceError: VoiceError | null;
  clarifyIntent: ParsedIntent | null;
  lastFeedback: string | null;
  onStartMic: () => void;
  onStopMic: () => void;
  onChangeDraft: (text: string) => void;
  onSubmitTypedText: (text: string) => void;
  onConfirmTranscript: () => void;
  onReplayTranscript: () => void;
  onCancelDraft: () => void;
  onRetryMic: () => void;
  onSelectQuickSuggestion: (utterance: string) => void;
  onQuickToggleFontSize: () => void;
  onQuickToggleHighContrast: () => void;
  onQuickToggleLanguage: () => void;
  onOpenDemo: () => void;
}

const EXAMPLE_PROMPTS = [
  { bn: 'একটা বাংলা গল্প দেখাও', en: 'Show a Bengali story' },
  { bn: 'অনলাইন প্রতারণা থেকে বাঁচতে শেখাও', en: 'Teach me online scam safety' },
  { bn: 'আমি AI শিখতে চাই', en: 'I want to learn AI' },
  { bn: 'পরিবারকে সাহায্যের মেসেজ পাঠাও', en: 'Send a help message to family' },
];

export function VoiceConsole({
  settings,
  voiceStatus,
  isMicSupported,
  isListening,
  micPhase,
  interimTranscript,
  draftTranscript,
  draftAlternatives,
  draftSource,
  voiceError,
  clarifyIntent,
  lastFeedback,
  onStartMic,
  onStopMic,
  onChangeDraft,
  onSubmitTypedText,
  onConfirmTranscript,
  onReplayTranscript,
  onCancelDraft,
  onRetryMic,
  onSelectQuickSuggestion,
  onQuickToggleFontSize,
  onQuickToggleHighContrast,
  onQuickToggleLanguage,
  onOpenDemo,
}: VoiceConsoleProps) {
  const isBn = settings.language === 'bn';
  const [typedInput, setTypedInput] = useState('');
  const textInputRef = useRef<HTMLInputElement>(null);
  const confirmInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (voiceStatus === 'confirming' && confirmInputRef.current) {
      confirmInputRef.current.focus();
    }
  }, [voiceStatus]);

  // Live deterministic intent preview — helps users verify accuracy BEFORE pressing Confirm
  const intentPreview = useMemo(() => {
    if (voiceStatus !== 'confirming' || !draftTranscript.trim()) return null;
    return parseVoiceIntent(draftTranscript, { currentView: 'home' });
  }, [voiceStatus, draftTranscript]);

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = typedInput.trim();
    if (!cleaned) return;
    onSubmitTypedText(cleaned);
    setTypedInput('');
  };

  const focusTypeFallback = () => {
    onCancelDraft();
    setTimeout(() => {
      textInputRef.current?.focus();
    }, 30);
  };

  const fontScaleLabel =
    settings.fontSize === 'normal'
      ? isBn
        ? 'লেখা: স্বাভাবিক'
        : 'Text: Normal'
      : settings.fontSize === 'large'
        ? isBn
          ? 'লেখা: বড়'
          : 'Text: Large'
        : isBn
          ? 'লেখা: অতি বড়'
          : 'Text: Extra Large';

  const micPrimaryLabel = isListening
    ? micPhase === 'speech_detected'
      ? isBn
        ? 'কথা ধরা পড়ছে…'
        : 'Hearing you…'
      : isBn
        ? 'শুনছি… থামান'
        : 'Listening… Stop'
    : micPhase === 'starting'
      ? isBn
        ? 'মাইক্রোফোন চালু হচ্ছে…'
        : 'Starting microphone…'
      : isBn
        ? 'কথা বলুন'
        : 'Speak Now';

  const micSubLabel = !isMicSupported
    ? isBn
      ? 'এই ব্রাউজারে সমর্থিত নয় — নিচে লিখুন'
      : 'Not supported here — type below'
    : isListening
      ? isBn
        ? 'কথা শেষ হলে নিজেই থেমে যাবে'
        : 'Stops automatically after you speak'
      : isBn
        ? `মাইক্রোফোন · ${settings.speechLocale === 'bn-IN' ? 'বাংলা (ভারত)' : 'English (India)'}`
        : `Microphone · ${settings.speechLocale === 'bn-IN' ? 'Bengali (bn-IN)' : 'English (en-IN)'}`;

  return (
    <section
      aria-label={isBn ? 'কণ্ঠস্বর ও অনুসন্ধান এলাকা' : 'Voice and search controls'}
      className="sanjog-navy-panel relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#091022] via-[#101C3A] to-[#19264B] p-6 text-[#FAF7F1] shadow-xl sm:p-10 lg:p-12"
    >
      {/* Subtle calm ambient radial glow — dignified, zero neon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-[#B2A1EE]/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-[#FAF7F1]/6 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-4xl">
        {/* Welcome Header */}
        <div className="text-center">
          <p className="text-base font-medium tracking-wide text-[#D5CBF8] sm:text-lg">
            {isBn
              ? 'খুঁজুন · দেখুন · শিখুন · নিরাপদ থাকুন — শুধু কথা বলে'
              : 'Find it · Play it · Learn it · Stay safe · Just by speaking'}
          </p>
          <h1 className="sanjog-hero-heading mt-3 text-3xl font-bold text-[#FAF7F1] sm:text-4xl lg:text-5xl">
            {isBn ? 'নমস্কার! সঞ্জোগে স্বাগতম।' : 'Namaskar! Welcome to Sanjog.'}
          </h1>
          <p className="sanjog-primary-copy mx-auto mt-3 max-w-2xl text-[#E9E3D7]">
            {isBn
              ? 'আপনি কী দেখতে চান, কী শিখতে চান বা কীভাবে সাহায্য চান, বলুন।'
              : 'Tell us what you want to watch, learn, or get help with today.'}
          </p>
        </div>

        {/* Primary Microphone Interaction Anchor */}
        <div className="mt-9 flex flex-col items-center">
          <div className="relative flex items-center justify-center">
            {isListening && (
              <>
                <span
                  aria-hidden="true"
                  className="sanjog-listening-ring pointer-events-none absolute h-40 w-40 rounded-full border-2 border-[#CFC4F7]/75 sm:h-44 sm:w-44"
                />
                <span
                  aria-hidden="true"
                  className="sanjog-listening-ring-delayed pointer-events-none absolute h-40 w-40 rounded-full border-2 border-[#FAF7F1]/45 sm:h-44 sm:w-44"
                />
              </>
            )}

            <button
              type="button"
              onClick={isListening ? onStopMic : onStartMic}
              aria-pressed={isListening}
              aria-label={
                isListening
                  ? isBn
                    ? 'শোনা থামান'
                    : 'Stop listening'
                  : isBn
                    ? 'কথা বলুন — মাইক্রোফোন চালু করুন'
                    : 'Speak — activate microphone'
              }
              className={`sanjog-primary-btn relative flex min-h-[132px] min-w-[248px] flex-col items-center justify-center gap-2.5 rounded-3xl px-8 py-6 text-center shadow-lg transition-all duration-150 active:scale-[0.98] sm:min-h-[144px] sm:min-w-[292px] ${
                isListening
                  ? 'bg-[#D6CCFA] text-[#091022] ring-4 ring-[#FAF7F1]/45'
                  : !isMicSupported
                    ? 'border border-white/25 bg-white/12 text-[#FAF7F1] hover:bg-white/18'
                    : 'bg-[#FAF7F1] text-[#091022] ring-4 ring-[#CFC4F7]/25 hover:bg-[#F2ECE0] hover:ring-[#CFC4F7]/45'
              }`}
            >
              {isListening ? (
                <div className="flex items-center gap-3">
                  <MicOff className="h-9 w-9 shrink-0" aria-hidden="true" />
                  <div className="flex h-7 items-center gap-1" aria-hidden="true">
                    <span className="sanjog-voice-bar h-5 w-1.5 rounded-full bg-[#4A3599]" />
                    <span
                      className="sanjog-voice-bar h-7 w-1.5 rounded-full bg-[#4A3599]"
                      style={{ animationDelay: '140ms' }}
                    />
                    <span
                      className="sanjog-voice-bar h-4 w-1.5 rounded-full bg-[#4A3599]"
                      style={{ animationDelay: '280ms' }}
                    />
                    <span
                      className="sanjog-voice-bar h-6 w-1.5 rounded-full bg-[#4A3599]"
                      style={{ animationDelay: '420ms' }}
                    />
                  </div>
                </div>
              ) : (
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                    isMicSupported ? 'bg-[#ECE6FA]' : 'bg-white/15'
                  }`}
                >
                  <Mic
                    className={`h-8 w-8 shrink-0 ${
                      isMicSupported ? 'text-[#5C46AE]' : 'text-[#CFC4F7]'
                    }`}
                    aria-hidden="true"
                  />
                </div>
              )}

              <span className="sanjog-display text-2xl font-bold tracking-tight sm:text-3xl">
                {micPrimaryLabel}
              </span>
              <span className="text-sm font-medium opacity-80">{micSubLabel}</span>
            </button>
          </div>

          {/* Live Listening / Processing / Confirmation / Error Region */}
          <div aria-live="polite" className="mt-6 w-full max-w-2xl">
            {isListening && (
              <div className="rounded-2xl border border-[#CFC4F7]/40 bg-[#172549]/95 p-5 text-center shadow-md">
                <p className="text-base font-semibold text-[#D5CBF8]">
                  {micPhase === 'speech_detected'
                    ? isBn
                      ? 'আপনার কথা শোনা যাচ্ছে…'
                      : 'Capturing your voice…'
                    : isBn
                      ? 'আমি মন দিয়ে শুনছি… স্পষ্ট করে বলুন।'
                      : 'Listening carefully… please speak clearly.'}
                </p>
                <p className="mt-2 min-h-[38px] text-2xl font-semibold text-[#FAF7F1]">
                  {interimTranscript ||
                    (isBn
                      ? 'উদাহরণ: "একটা বাংলা গল্প দেখাও"'
                      : 'Example: "Show me a Bengali story"')}
                </p>
              </div>
            )}

            {voiceStatus === 'processing' && (
              <div className="rounded-2xl border border-[#CFC4F7]/35 bg-[#172549]/95 p-5 text-center">
                <p className="text-xl font-semibold text-[#FAF7F1]">
                  {isBn ? 'আপনার কথা বোঝা হচ্ছে…' : 'Understanding your request…'}
                </p>
              </div>
            )}

            {/* MANDATORY TRANSCRIPT CONFIRMATION PANEL */}
            {voiceStatus === 'confirming' && (
              <div
                role="region"
                aria-label={isBn ? 'ট্রান্সক্রিপ্ট নিশ্চিতকরণ' : 'Transcript confirmation'}
                className="sanjog-card rounded-2xl border-2 border-[#CFC4F7] bg-[#FAF7F1] p-5 text-[#0F182E] shadow-xl sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#0F182E] sm:text-xl">
                    {draftSource === 'demo'
                      ? isBn
                        ? 'ডেমো নমুনা নির্দেশ — নিশ্চিত করুন'
                        : 'Demo Sample Command — Please Confirm'
                      : isBn
                        ? 'আপনি কি এটিই বলেছেন? প্রয়োজনে বদলান:'
                        : 'Did you mean this? Edit if needed:'}
                  </h2>
                  <span className="sanjog-muted-text text-sm font-medium text-[#35425D]">
                    {draftSource === 'microphone'
                      ? isBn
                        ? 'মাইক্রোফোন থেকে প্রাপ্ত'
                        : 'Captured via microphone'
                      : draftSource === 'demo'
                        ? isBn
                          ? 'ডেমো নমুনা (মাইক্রোফোন নয়)'
                          : 'Demo sample (not microphone)'
                        : isBn
                          ? 'লিখে পাঠানো নির্দেশ'
                          : 'Typed request'}
                  </span>
                </div>

                <label htmlFor="sanjog-transcript-editor" className="sr-only">
                  {isBn ? 'আপনার নির্দেশ সম্পাদনা করুন' : 'Edit your command transcript'}
                </label>
                <textarea
                  id="sanjog-transcript-editor"
                  ref={confirmInputRef}
                  rows={2}
                  value={draftTranscript}
                  onChange={(e) => onChangeDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && draftTranscript.trim()) {
                      e.preventDefault();
                      onConfirmTranscript();
                    }
                  }}
                  className="mt-3 w-full rounded-xl border-2 border-[#0F182E]/25 bg-white px-4 py-3 text-2xl font-semibold leading-snug text-[#0F182E] focus:border-[#5C46AE]"
                />

                {/* Alternative ASR interpretations when microphone returns multiple Bengali candidates */}
                {draftAlternatives.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="sanjog-muted-text text-sm font-medium text-[#35425D]">
                      {isBn ? 'অন্য সম্ভাব্য কথা:' : 'Did you say:'}
                    </span>
                    {draftAlternatives.map((alt) => (
                      <button
                        key={alt}
                        type="button"
                        onClick={() => onChangeDraft(alt)}
                        className="sanjog-secondary-btn min-h-[40px] rounded-lg border border-[#0F182E]/20 bg-white px-3 py-1.5 text-base font-medium text-[#0F182E] hover:bg-[#F2ECE0]"
                      >
                        {alt}
                      </button>
                    ))}
                  </div>
                )}

                {/* Transparent pre-confirmation intent preview — never executes before Confirm */}
                {intentPreview && (
                  <p className="sanjog-muted-text mt-3 rounded-xl bg-[#F2ECE0] px-4 py-2.5 text-base font-medium text-[#22304D]">
                    <span className="font-bold text-[#0F182E]">
                      {isBn ? 'নিশ্চিত করলে হবে: ' : 'Action on confirm: '}
                    </span>
                    {isBn ? intentPreview.summaryBn : intentPreview.summaryEn}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={onConfirmTranscript}
                    disabled={!draftTranscript.trim()}
                    className="sanjog-primary-btn inline-flex min-h-[52px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0E1830] px-4 py-3 text-lg font-bold text-[#FAF7F1] transition-colors hover:bg-[#1E2E54] disabled:opacity-50"
                  >
                    <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{isBn ? 'নিশ্চিত করুন' : 'Confirm'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onReplayTranscript}
                    className="sanjog-secondary-btn inline-flex min-h-[52px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#0F182E]/20 bg-[#F2ECE0] px-4 py-3 text-lg font-semibold text-[#0F182E] transition-colors hover:bg-[#E5DCC9]"
                  >
                    <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{isBn ? 'শুনুন' : 'Replay'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onRetryMic}
                    className="sanjog-secondary-btn inline-flex min-h-[52px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#0F182E]/20 bg-white px-4 py-3 text-lg font-semibold text-[#0F182E] transition-colors hover:bg-[#F2ECE0]"
                  >
                    <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{isBn ? 'আবার বলুন' : 'Retry'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onCancelDraft}
                    className="sanjog-secondary-btn inline-flex min-h-[52px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#0F182E]/20 bg-white px-4 py-3 text-lg font-semibold text-[#35425D] transition-colors hover:bg-[#F2ECE0]"
                  >
                    <X className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{isBn ? 'বাতিল' : 'Cancel'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* CLARIFYING QUESTION STATE (Never guesses on unclear intent) */}
            {voiceStatus === 'clarifying' && clarifyIntent && (
              <div
                role="region"
                aria-label={isBn ? 'স্পষ্টীকরণ প্রশ্ন' : 'Clarifying question'}
                className="sanjog-card rounded-2xl border-2 border-[#CFC4F7] bg-[#FAF7F1] p-6 text-[#0F182E] shadow-xl"
              >
                <div className="flex items-start gap-3">
                  <HelpCircle className="mt-1 h-7 w-7 shrink-0 text-[#5C46AE]" aria-hidden="true" />
                  <div className="space-y-3">
                    <p className="sanjog-muted-text text-base font-medium text-[#35425D]">
                      {isBn
                        ? `আপনি বলেছেন: "${clarifyIntent.rawText}"`
                        : `You said: "${clarifyIntent.rawText}"`}
                    </p>
                    <h2 className="text-2xl font-bold text-[#0F182E]">
                      {isBn ? clarifyIntent.clarifyQuestionBn : clarifyIntent.clarifyQuestionEn}
                    </h2>
                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onSelectQuickSuggestion('একটা বাংলা গল্প দেখাও')}
                        className="sanjog-primary-btn min-h-[48px] whitespace-nowrap rounded-xl bg-[#0E1830] px-4 py-2.5 text-lg font-semibold text-[#FAF7F1] hover:bg-[#1D2D54]"
                      >
                        {isBn ? 'বাংলা গল্প' : 'Bengali Stories'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectQuickSuggestion('রবীন্দ্রসঙ্গীত চালাও')}
                        className="sanjog-primary-btn min-h-[48px] whitespace-nowrap rounded-xl bg-[#0E1830] px-4 py-2.5 text-lg font-semibold text-[#FAF7F1] hover:bg-[#1D2D54]"
                      >
                        {isBn ? 'রবীন্দ্রসঙ্গীত' : 'Rabindra Sangeet'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectQuickSuggestion('রান্নার ভিডিও দেখাও')}
                        className="sanjog-primary-btn min-h-[48px] whitespace-nowrap rounded-xl bg-[#0E1830] px-4 py-2.5 text-lg font-semibold text-[#FAF7F1] hover:bg-[#1D2D54]"
                      >
                        {isBn ? 'রান্নার ভিডিও' : 'Cooking Videos'}
                      </button>
                      <button
                        type="button"
                        onClick={onRetryMic}
                        className="sanjog-secondary-btn min-h-[48px] whitespace-nowrap rounded-xl border border-[#0F182E]/25 bg-white px-4 py-2.5 text-lg font-semibold text-[#0F182E] hover:bg-[#F2ECE0]"
                      >
                        {isBn ? 'আবার বলুন' : 'Speak Again'}
                      </button>
                      <button
                        type="button"
                        onClick={focusTypeFallback}
                        className="sanjog-secondary-btn min-h-[48px] whitespace-nowrap rounded-xl border border-[#0F182E]/25 bg-white px-4 py-2.5 text-lg font-semibold text-[#0F182E] hover:bg-[#F2ECE0]"
                      >
                        {isBn ? 'লিখে জানান' : 'Type Instead'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VOICE ERROR STATE WITH CLEAR ACTIONABLE NEXT STEPS */}
            {voiceStatus === 'error' && voiceError && (
              <div
                role="alert"
                className="sanjog-card rounded-2xl border-2 border-[#E0A76B] bg-[#FAF7F1] p-6 text-[#0F182E] shadow-xl"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-1 h-7 w-7 shrink-0 text-[#9A4D10]" aria-hidden="true" />
                  <div className="space-y-3">
                    <h2 className="text-xl font-bold text-[#0F182E]">
                      {isBn ? voiceError.titleBn : voiceError.titleEn}
                    </h2>
                    <p className="sanjog-muted-text text-lg leading-relaxed text-[#35425D]">
                      {isBn ? voiceError.messageBn : voiceError.messageEn}
                    </p>
                    <div className="flex flex-wrap gap-3 pt-1">
                      {voiceError.code !== 'unsupported' && (
                        <button
                          type="button"
                          onClick={onRetryMic}
                          className="sanjog-primary-btn min-h-[48px] whitespace-nowrap rounded-xl bg-[#0E1830] px-5 py-2.5 text-lg font-semibold text-[#FAF7F1] hover:bg-[#1D2D54]"
                        >
                          {isBn ? 'আবার চেষ্টা করুন' : 'Try Again'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={focusTypeFallback}
                        className="sanjog-secondary-btn min-h-[48px] whitespace-nowrap rounded-xl border border-[#0F182E]/25 bg-[#F2ECE0] px-5 py-2.5 text-lg font-semibold text-[#0F182E] hover:bg-[#E5DCC9]"
                      >
                        {isBn ? 'লিখে খুঁজুন' : 'Type Instead'}
                      </button>
                      <button
                        type="button"
                        onClick={onOpenDemo}
                        className="sanjog-secondary-btn min-h-[48px] whitespace-nowrap rounded-xl border border-[#0F182E]/25 bg-white px-5 py-2.5 text-lg font-semibold text-[#0F182E] hover:bg-[#F2ECE0]"
                      >
                        {isBn ? 'ডেমো নির্দেশ দেখুন' : 'Try Demo Commands'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Honest browser support notice when Web Speech API is unavailable */}
            {!isMicSupported && voiceStatus === 'idle' && (
              <div className="rounded-2xl border border-[#CFC4F7]/35 bg-[#172549] p-4 text-center text-base text-[#E9E3D7]">
                {isBn
                  ? 'এই ব্রাউজারে সরাসরি মাইক্রোফোন ভয়েস চেনা সমর্থিত নয়। নিচের লেখা বক্সে বাংলা বা ইংরেজিতে লিখুন, অথবা ডেমো মোড ব্যবহার করুন।'
                  : 'Web Speech microphone input is unavailable in this browser. Type your request below or open Demo Mode.'}
              </div>
            )}

            {/* Last gentle confirmation feedback */}
            {lastFeedback && voiceStatus === 'idle' && (
              <p className="mt-2 text-center text-base font-medium text-[#D5CBF8]">
                {lastFeedback}
              </p>
            )}
          </div>
        </div>

        {/* PROMINENT TEXT INPUT FALLBACK (Voice-first, never voice-only) */}
        <form
          onSubmit={handleTypedSubmit}
          aria-label={isBn ? 'লিখে ভিডিও খুঁজুন' : 'Type a request instead of speaking'}
          className="mx-auto mt-8 max-w-2xl"
        >
          <label
            htmlFor="sanjog-text-fallback"
            className="mb-2 flex items-center gap-2 text-base font-medium text-[#E5DFD2]"
          >
            <Keyboard className="h-5 w-5 text-[#CFC4F7]" aria-hidden="true" />
            <span>
              {isBn
                ? 'লিখে বা ভয়েস টাইপিং (যেমন Wispr Flow) দিয়ে জানান:'
                : 'Prefer typing or dictation (compatible with Wispr Flow & voice typing)?'}
            </span>
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="sanjog-text-fallback"
              ref={textInputRef}
              type="text"
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder={
                isBn
                  ? 'যেমন: একটা বাংলা গল্প দেখাও, রবীন্দ্রসঙ্গীত চালাও…'
                  : 'e.g., একটা বাংলা গল্প দেখাও or cooking videos…'
              }
              className="min-h-[54px] flex-1 rounded-xl border border-[#FAF7F1]/25 bg-[#FAF7F1] px-4 py-3 text-xl font-medium text-[#0F182E] placeholder:text-[#57637A]"
            />
            <button
              type="submit"
              disabled={!typedInput.trim()}
              className="sanjog-primary-btn inline-flex min-h-[54px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#CFC4F7] px-6 py-3 text-lg font-bold text-[#091022] transition-colors hover:bg-[#DFD6FA] disabled:opacity-50"
            >
              <Send className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{isBn ? 'পাঠান' : 'Submit'}</span>
            </button>
          </div>

          {/* Tappable spoken command examples — stage directly into Confirmation Gate */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-sm font-medium text-[#CFC4F7]">
              {isBn ? 'বলতে পারেন:' : 'Try saying:'}
            </span>
            {EXAMPLE_PROMPTS.map((item) => (
              <button
                key={item.bn}
                type="button"
                onClick={() => onSelectQuickSuggestion(isBn ? item.bn : item.en)}
                className="sanjog-secondary-btn min-h-[40px] whitespace-nowrap rounded-xl border border-white/18 bg-white/8 px-3.5 py-1.5 text-sm font-medium text-[#FAF7F1] transition-colors hover:border-[#CFC4F7]/60 hover:bg-white/15 sm:text-base"
              >
                “{isBn ? item.bn : item.en}”
              </button>
            ))}
          </div>
        </form>

        {/* Quick 1-Tap Accessibility & Demo Toolbar inside Hero */}
        <div className="mx-auto mt-7 flex max-w-3xl flex-wrap items-center justify-center gap-3 border-t border-white/12 pt-6">
          <button
            type="button"
            onClick={onQuickToggleFontSize}
            className="sanjog-secondary-btn inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-base font-medium text-[#FAF7F1] transition-colors hover:bg-white/18"
          >
            <Type className="h-5 w-5 text-[#CFC4F7]" aria-hidden="true" />
            <span>{fontScaleLabel}</span>
          </button>

          <button
            type="button"
            onClick={onQuickToggleHighContrast}
            aria-pressed={settings.highContrast}
            className="sanjog-secondary-btn inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-base font-medium text-[#FAF7F1] transition-colors hover:bg-white/18"
          >
            <Contrast className="h-5 w-5 text-[#CFC4F7]" aria-hidden="true" />
            <span>
              {settings.highContrast
                ? isBn
                  ? 'হাই কনট্রাস্ট: চালু'
                  : 'High Contrast: On'
                : isBn
                  ? 'হাই কনট্রাস্ট'
                  : 'High Contrast'}
            </span>
          </button>

          <button
            type="button"
            onClick={onQuickToggleLanguage}
            className="sanjog-secondary-btn inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-base font-medium text-[#FAF7F1] transition-colors hover:bg-white/18"
          >
            <Globe className="h-5 w-5 text-[#CFC4F7]" aria-hidden="true" />
            <span>{isBn ? 'English' : 'বাংলা'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDemo}
            className="sanjog-secondary-btn inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#CFC4F7]/50 bg-[#CFC4F7]/18 px-4 py-2 text-base font-semibold text-[#FAF7F1] transition-colors hover:bg-[#CFC4F7]/28"
          >
            <PlayCircle className="h-5 w-5 text-[#CFC4F7]" aria-hidden="true" />
            <span>{isBn ? 'ডেমো মোড চালান' : 'Try Judge Demo Mode'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
