import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Mic, MicOff, RotateCcw, Search, Send, Volume2, X } from 'lucide-react';
import type {
  AccessibilitySettings,
  VideoItem,
  VoiceError,
  VoiceStatus,
} from '../types/sanjog';
import { parseVoiceIntent } from '../utils/intentParser';
import { toBengaliDigits } from '../utils/webvtt';
import { VideoCard } from './VideoCard';

interface ResultsViewProps {
  settings: AccessibilitySettings;
  queryLabel: string;
  results: VideoItem[];
  voiceStatus: VoiceStatus;
  isListening: boolean;
  interimTranscript: string;
  draftTranscript: string;
  draftSource: 'microphone' | 'typed' | 'demo';
  voiceError: VoiceError | null;
  lastFeedback: string | null;
  isFavorite: (videoId: string) => boolean;
  onToggleFavorite: (video: VideoItem) => void;
  onBackHome: () => void;
  onSelectVideo: (video: VideoItem) => void;
  onStartMic: () => void;
  onStopMic: () => void;
  onChangeDraft: (text: string) => void;
  onSubmitTypedText: (text: string) => void;
  onConfirmTranscript: () => void;
  onReplayTranscript: () => void;
  onCancelDraft: () => void;
  onBrowseAll: () => void;
}

export function ResultsView({
  settings,
  queryLabel,
  results,
  voiceStatus,
  isListening,
  interimTranscript,
  draftTranscript,
  draftSource,
  voiceError,
  lastFeedback,
  isFavorite,
  onToggleFavorite,
  onBackHome,
  onSelectVideo,
  onStartMic,
  onStopMic,
  onChangeDraft,
  onSubmitTypedText,
  onConfirmTranscript,
  onReplayTranscript,
  onCancelDraft,
  onBrowseAll,
}: ResultsViewProps) {
  const isBn = settings.language === 'bn';
  const [commandInput, setCommandInput] = useState('');

  const intentPreview = useMemo(() => {
    if (voiceStatus !== 'confirming' || !draftTranscript.trim()) return null;
    return parseVoiceIntent(draftTranscript, { currentView: 'results', resultsCount: results.length });
  }, [voiceStatus, draftTranscript, results.length]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = commandInput.trim();
    if (!cleaned) return;
    onSubmitTypedText(cleaned);
    setCommandInput('');
  };

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] px-5 py-2.5 text-lg font-semibold text-[var(--sanjog-ink-primary)] transition-colors hover:bg-[var(--sanjog-surface-soft)]"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{isBn ? 'হোমে ফিরে যাও' : 'Back to Home'}</span>
        </button>

        <div className="sanjog-muted-text text-lg font-medium text-[var(--sanjog-ink-secondary)]">
          {isBn
            ? `মোট ${toBengaliDigits(results.length)}টি ভিডিও পাওয়া গেছে`
            : `${results.length} ${results.length === 1 ? 'video' : 'videos'} found`}
        </div>
      </div>

      {/* Results Header + Voice Selection Bar */}
      <section className="sanjog-navy-panel rounded-3xl bg-gradient-to-br from-[#0B1326] to-[#182548] p-6 text-[#FAF7F0] shadow-lg sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-base font-medium text-[#CFC4F7]">
              {isBn ? 'অনুসন্ধানের ফলাফল' : 'Search Results'}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#FAF7F0] sm:text-3xl">
              {queryLabel}
            </h1>
            {results.length > 0 && (
              <p className="mt-2 text-lg text-[#E6E0D3]">
                {isBn
                  ? 'ভিডিও চালু করতে চাপ দিন অথবা বলুন: "প্রথম ভিডিওটা চালাও" বা "দ্বিতীয় ভিডিওটা চালাও"। '
                  : 'Tap any video or say "Play the first video" / "Play the second video".'}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={isListening ? onStopMic : onStartMic}
            className={`sanjog-primary-btn inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl px-6 py-3 text-lg font-bold transition-colors ${
              isListening
                ? 'bg-[#CFC4F7] text-[#0B1326]'
                : 'bg-[#FAF7F0] text-[#0B1326] hover:bg-[#F3EDE0]'
            }`}
          >
            {isListening ? (
              <MicOff className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Mic className="h-6 w-6 text-[#5C46AE]" aria-hidden="true" />
            )}
            <span>
              {isListening
                ? isBn
                  ? 'শোনা হচ্ছে… থামান'
                  : 'Listening… Stop'
                : isBn
                  ? 'কথা বলে বেছে নিন'
                  : 'Select by Voice'}
            </span>
          </button>
        </div>

        {/* Live Listening Interim */}
        {isListening && (
          <div aria-live="polite" className="mt-4 rounded-2xl bg-white/10 p-4 text-xl font-semibold">
            {interimTranscript ||
              (isBn ? 'শুনছি… বলুন "প্রথম ভিডিওটা চালাও"' : 'Listening… say "Play first video"')}
          </div>
        )}

        {/* Confirmation Gate inside Results View */}
        {voiceStatus === 'confirming' && (
          <div className="sanjog-card mt-5 rounded-2xl border-2 border-[#CFC4F7] bg-[#FAF7F0] p-5 text-[#10192E]">
            <p className="text-lg font-bold">
              {draftSource === 'demo'
                ? isBn
                  ? 'ডেমো নমুনা নির্দেশ — নিশ্চিত করুন:'
                  : 'Demo Sample Command — Confirm:'
                : isBn
                  ? 'আপনার নির্দেশটি নিশ্চিত করুন:'
                  : 'Confirm your command:'}
            </p>
            <label htmlFor="results-transcript-editor" className="sr-only">
              {isBn ? 'নির্দেশ সম্পাদনা' : 'Edit command'}
            </label>
            <input
              id="results-transcript-editor"
              type="text"
              value={draftTranscript}
              onChange={(e) => onChangeDraft(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && draftTranscript.trim()) {
                  e.preventDefault();
                  onConfirmTranscript();
                }
              }}
              className="mt-2.5 min-h-[52px] w-full rounded-xl border-2 border-[#10192E]/25 bg-white px-4 py-2 text-xl font-semibold text-[#10192E]"
            />
            {intentPreview && (
              <div
                aria-live="polite"
                className="mt-3 rounded-xl border border-[#10192E]/15 bg-[#F3EDE0] px-4 py-2.5 text-base font-medium text-[#10192E]"
              >
                <span className="font-bold text-[#4B359A]">
                  {isBn ? 'নিশ্চিত করলে হবে: ' : 'Will run on confirm: '}
                </span>
                <span>{isBn ? intentPreview.summaryBn : intentPreview.summaryEn}</span>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onConfirmTranscript}
                className="sanjog-primary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F182E] px-5 py-2.5 text-lg font-bold text-[#FAF7F0]"
              >
                <Check className="h-5 w-5" aria-hidden="true" />
                <span>{isBn ? 'নিশ্চিত করুন' : 'Confirm'}</span>
              </button>
              <button
                type="button"
                onClick={onReplayTranscript}
                className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#10192E]/20 bg-[#F3EDE0] px-4 py-2.5 text-lg font-semibold text-[#10192E]"
              >
                <Volume2 className="h-5 w-5" aria-hidden="true" />
                <span>{isBn ? 'শুনুন' : 'Replay'}</span>
              </button>
              <button
                type="button"
                onClick={onCancelDraft}
                className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#10192E]/20 bg-white px-4 py-2.5 text-lg font-semibold text-[#37435E]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
                <span>{isBn ? 'বাতিল' : 'Cancel'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Voice Error Notice */}
        {voiceStatus === 'error' && voiceError && (
          <div role="alert" className="sanjog-card mt-4 rounded-2xl bg-[#FAF7F0] p-4 text-[#10192E]">
            <p className="text-lg font-bold">{isBn ? voiceError.titleBn : voiceError.titleEn}</p>
            <p className="mt-1 text-base text-[#37435E]">
              {isBn ? voiceError.messageBn : voiceError.messageEn}
            </p>
          </div>
        )}

        {lastFeedback && voiceStatus === 'clarifying' && (
          <div
            role="status"
            aria-live="polite"
            className="sanjog-card mt-4 rounded-2xl border-2 border-[#CFC4F7] bg-[#FAF7F0] p-4 text-[#10192E]"
          >
            <p className="text-lg font-bold">{lastFeedback}</p>
          </div>
        )}

        {lastFeedback && voiceStatus === 'idle' && (
          <p className="mt-4 text-base font-medium text-[#CFC4F7]">{lastFeedback}</p>
        )}

        {/* Quick text command bar inside results */}
        <form onSubmit={handleCommandSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="results-command-input" className="sr-only">
            {isBn ? 'নির্দেশ লিখুন' : 'Type command or search'}
          </label>
          <input
            id="results-command-input"
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder={
              isBn
                ? 'লিখুন: "প্রথম ভিডিওটা চালাও" অথবা নতুন কিছু খুঁজুন…'
                : 'Type: "Play first video" or search again…'
            }
            className="min-h-[50px] flex-1 rounded-xl bg-[#FAF7F0] px-4 py-2.5 text-lg font-medium text-[#10192E] placeholder:text-[#57637A]"
          />
          <button
            type="submit"
            disabled={!commandInput.trim()}
            className="sanjog-primary-btn inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#CFC4F7] px-5 py-2.5 text-lg font-bold text-[#0B1326] hover:bg-[#DFD6FA] disabled:opacity-50"
          >
            <Send className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'পাঠান' : 'Send'}</span>
          </button>
        </form>
      </section>

      {/* Results Grid OR Empty State */}
      {results.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {results.map((video, index) => (
            <VideoCard
              key={video.id}
              video={video}
              language={settings.language}
              resultNumber={index + 1}
              isFavorite={isFavorite(video.id)}
              onToggleFavorite={onToggleFavorite}
              onSelect={onSelectVideo}
            />
          ))}
        </div>
      ) : (
        <section
          role="status"
          className="sanjog-card mx-auto max-w-2xl rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--sanjog-surface-soft)]">
            <Search className="h-8 w-8 text-[#5C46AE]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-[var(--sanjog-ink-primary)]">
            {isBn ? 'এই নামে কোনো ভিডিও পাওয়া যায়নি' : 'No matching videos found'}
          </h2>
          <p className="sanjog-muted-text mt-2 text-lg text-[var(--sanjog-ink-secondary)]">
            {isBn
              ? 'অন্য কোনো শব্দ দিয়ে আবার চেষ্টা করুন অথবা আমাদের সব ভিডিও দেখুন।'
              : 'Try another Bengali or English phrase, or browse our full collection.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartMic}
              className="sanjog-primary-btn inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-[var(--sanjog-navy-900)] px-5 py-3 text-lg font-semibold text-[#FAF7F0]"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'আবার বলুন' : 'Speak Again'}</span>
            </button>
            <button
              type="button"
              onClick={onBrowseAll}
              className="sanjog-secondary-btn inline-flex min-h-[50px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-5 py-3 text-lg font-semibold text-[var(--sanjog-ink-primary)]"
            >
              <span>{isBn ? 'সব ভিডিও দেখুন' : 'Browse All Videos'}</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="sanjog-secondary-btn inline-flex min-h-[50px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] px-5 py-3 text-lg font-semibold text-[var(--sanjog-ink-primary)]"
            >
              <span>{isBn ? 'হোমে যান' : 'Back to Home'}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
