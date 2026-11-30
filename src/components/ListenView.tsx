import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Headphones,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AUDIO_CATEGORIES, AUDIO_ITEMS } from '../data/audioItems';
import type { AccessibilitySettings, AudioCategoryId, AudioItem } from '../types/sanjog';
import { formatTime } from '../utils/webvtt';

interface ListenViewProps {
  settings: AccessibilitySettings;
  stopAudioSignal: number;
  isSpeaking: boolean;
  onAudioPlaybackStart: () => void;
  onSpeakTranscript: (text: string, locale: 'bn-IN' | 'en-IN') => void;
  onStopSpeaking: () => void;
}

export function ListenView({
  settings,
  stopAudioSignal,
  isSpeaking,
  onAudioPlaybackStart,
  onSpeakTranscript,
  onStopSpeaking,
}: ListenViewProps) {
  const isBn = settings.language === 'bn';
  const audioRef = useRef<HTMLAudioElement>(null);

  const [selectedCategory, setSelectedCategory] = useState<AudioCategoryId | 'all'>('all');
  const [activeTrack, setActiveTrack] = useState<AudioItem>(AUDIO_ITEMS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(AUDIO_ITEMS[0].durationSeconds);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(true);

  const filteredTracks = useMemo(() => {
    if (selectedCategory === 'all') return AUDIO_ITEMS;
    return AUDIO_ITEMS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  // Stop audio whenever parent signals (e.g., Read-Aloud or Video started) or on unmount
  useEffect(() => {
    if (stopAudioSignal > 0 && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [stopAudioSignal]);

  useEffect(() => {
    const el = audioRef.current;
    return () => {
      if (el) {
        el.pause();
      }
    };
  }, []);

  // Sync volume & mute to audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  const handleSelectTrack = (track: AudioItem, startImmediately: boolean) => {
    setAudioError(null);
    setActiveTrack(track);
    setCurrentTime(0);
    setDuration(track.durationSeconds);

    const el = audioRef.current;
    if (!el) return;

    if (startImmediately) {
      onAudioPlaybackStart(); // Strictly stop speechSynthesis before playing audio
      el.src = track.audioUrl;
      el.load();
      void el.play().then(
        () => setIsPlaying(true),
        () => {
          setIsPlaying(false);
          setAudioError(
            isBn
              ? 'অডিও শুরু করতে আবার প্লে বোতামে চাপ দিন।'
              : 'Tap Play again to start this audio track.',
          );
        },
      );
    } else {
      el.pause();
      el.src = track.audioUrl;
      el.load();
      setIsPlaying(false);
    }
  };

  const handleTogglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    setAudioError(null);
    if (el.paused) {
      onAudioPlaybackStart(); // Prevent audio overlap with Read-Aloud
      void el.play().then(
        () => setIsPlaying(true),
        () => {
          setIsPlaying(false);
          setAudioError(
            isBn
              ? 'অডিওটি চালানো যায়নি। অনুগ্রহ করে অন্য একটি অডিও চেষ্টা করুন।'
              : 'Could not start playback. Please try another track.',
          );
        },
      );
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleStop = () => {
    const el = audioRef.current;
    if (!el) return;
    el.pause();
    el.currentTime = 0;
    setCurrentTime(0);
    setIsPlaying(false);
  };

  const handlePrevTrack = () => {
    const idx = AUDIO_ITEMS.findIndex((t) => t.id === activeTrack.id);
    const prev = AUDIO_ITEMS[(idx - 1 + AUDIO_ITEMS.length) % AUDIO_ITEMS.length];
    handleSelectTrack(prev, isPlaying);
  };

  const handleNextTrack = () => {
    const idx = AUDIO_ITEMS.findIndex((t) => t.id === activeTrack.id);
    const next = AUDIO_ITEMS[(idx + 1) % AUDIO_ITEMS.length];
    handleSelectTrack(next, isPlaying);
  };

  const handleReadTranscript = () => {
    if (isSpeaking) {
      onStopSpeaking();
      return;
    }
    // Pause HTML5 audio strictly before starting speechSynthesis (zero audio overlap!)
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    onSpeakTranscript(
      isBn
        ? `${activeTrack.titleBn}। ${activeTrack.transcriptBn}`
        : `${activeTrack.titleEn}. ${activeTrack.transcriptEn}`,
      isBn ? 'bn-IN' : 'en-IN',
    );
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <section className="sanjog-navy-panel rounded-3xl bg-gradient-to-br from-[#0B1326] via-[#131F3E] to-[#1D2D59] p-6 text-[#FAF7F0] shadow-xl sm:p-10">
        <p className="flex items-center gap-2 text-base font-semibold text-[#D6CCFA]">
          <Headphones className="h-5 w-5" aria-hidden="true" />
          <span>{isBn ? 'শুনুন · সংযোগ অডিও লাইব্রেরি' : 'Listen · Sanjog Audio Experience'}</span>
        </p>
        <h1 className="sanjog-display mt-2 text-3xl font-bold leading-tight text-[#FAF7F0] sm:text-4xl">
          {isBn
            ? 'রাগসঙ্গীত, প্রশান্তির শ্বাসব্যায়াম ও সুরক্ষা অডিও'
            : 'Raga Melodies, Calming Breathing & Safety Audio'}
        </h1>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed text-[#E6E0D3]">
          {isBn
            ? 'চোখ বন্ধ করে আরামে শুনুন—প্রতিটি অডিও আলাদা সুর, ছন্দ ও স্পষ্ট ব্যাখ্যা সহ তৈরি। আপনার চাপ ছাড়া কখনো নিজে থেকে বাজবে না।'
            : 'Rest your eyes and listen—each audio item features distinct stereo music or guidance, clear descriptions, and never autoplays without your tap.'}
        </p>
      </section>

      {/* Active Accessible Audio Player */}
      <section
        aria-labelledby="audio-player-heading"
        className="sanjog-card rounded-3xl border-2 border-[var(--sanjog-navy-900)] bg-[var(--sanjog-surface)] p-5 sm:p-8"
      >
        {/* Hidden native audio element controlled strictly by accessible UI */}
        <audio
          ref={audioRef}
          src={activeTrack.audioUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) setDuration(dur);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => setIsPlaying(false)}
          onError={() => {
            setIsPlaying(false);
            setAudioError(
              isBn
                ? 'এই অডিও ফাইলটি লোড করা যায়নি। অনুগ্রহ করে অন্য একটি ট্র্যাক বেছে নিন।'
                : 'This audio file could not be loaded. Please try another track.',
            );
          }}
        />

        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          <img
            src={activeTrack.coverUrl}
            alt={isBn ? activeTrack.titleBn : activeTrack.titleEn}
            className="h-44 w-44 shrink-0 self-center rounded-2xl object-cover shadow-md md:self-auto"
          />

          <div className="min-w-0 flex-1 space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="rounded-lg bg-[var(--sanjog-lavender-200)] px-3 py-1 text-[var(--sanjog-navy-900)]">
                  {isBn ? activeTrack.categoryLabelBn : activeTrack.categoryLabelEn}
                </span>
                <span className="rounded-lg bg-[var(--sanjog-surface-soft)] px-3 py-1 text-[var(--sanjog-ink-secondary)]">
                  {isBn ? activeTrack.moodLabelBn : activeTrack.moodLabelEn}
                </span>
              </div>
              <h2
                id="audio-player-heading"
                className="sanjog-display mt-2 text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
              >
                {isBn ? activeTrack.titleBn : activeTrack.titleEn}
              </h2>
              <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
                {isBn ? activeTrack.descriptionBn : activeTrack.descriptionEn}
              </p>
            </div>

            {audioError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[#F2B8B5] bg-[#FEF3F2] px-4 py-2.5 text-sm font-semibold text-[#7A271A]"
              >
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{audioError}</span>
              </div>
            )}

            {/* Seek / Progress Slider */}
            <div className="space-y-1.5">
              <label htmlFor="audio-seek-slider" className="sr-only">
                {isBn ? 'অডিওর সময় এগিয়ে বা পিছিয়ে নিন' : 'Seek audio playback position'}
              </label>
              <input
                id="audio-seek-slider"
                type="range"
                min={0}
                max={Math.max(1, duration)}
                step={0.5}
                value={Math.min(currentTime, duration)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCurrentTime(val);
                  if (audioRef.current) {
                    audioRef.current.currentTime = val;
                  }
                }}
                className="h-3 w-full cursor-pointer accent-[var(--sanjog-navy-900)]"
              />
              <div className="font-mono-tabular flex justify-between text-sm font-semibold text-[var(--sanjog-ink-secondary)]">
                <span>{formatTime(currentTime, settings.language)}</span>
                <span>{formatTime(duration, settings.language)}</span>
              </div>
            </div>

            {/* Primary Playback Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handlePrevTrack}
                aria-label={isBn ? 'আগের অডিও' : 'Previous audio track'}
                className="sanjog-secondary-btn inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-3"
              >
                <SkipBack className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                className="sanjog-primary-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[var(--sanjog-navy-900)] px-6 py-3 text-lg font-bold text-[#FAF7F0]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-5 w-5" aria-hidden="true" />
                    <span>{isBn ? 'থামান' : 'Pause'}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5" aria-hidden="true" />
                    <span>{isBn ? 'শুনুন (Play)' : 'Play Audio'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleStop}
                aria-label={isBn ? 'সম্পূর্ণ বন্ধ করুন' : 'Stop and reset'}
                className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 text-base font-bold"
              >
                <Square className="h-4 w-4" aria-hidden="true" />
                <span>{isBn ? 'বন্ধ' : 'Stop'}</span>
              </button>

              <button
                type="button"
                onClick={handleNextTrack}
                aria-label={isBn ? 'পরের অডিও' : 'Next audio track'}
                className="sanjog-secondary-btn inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-3"
              >
                <SkipForward className="h-5 w-5" aria-hidden="true" />
              </button>

              {/* Volume Control */}
              <div className="flex items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-3 py-1.5">
                <button
                  type="button"
                  onClick={() => setIsMuted((prev) => !prev)}
                  aria-label={isMuted ? (isBn ? 'শব্দ চালু করুন' : 'Unmute') : isBn ? 'নিঃশব্দ করুন' : 'Mute'}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-5 w-5 text-[#A6241C]" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-5 w-5 text-[var(--sanjog-ink-primary)]" aria-hidden="true" />
                  )}
                </button>
                <label htmlFor="audio-volume-slider" className="sr-only">
                  {isBn ? 'শব্দের মাত্রা' : 'Audio volume'}
                </label>
                <input
                  id="audio-volume-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    if (v > 0) setIsMuted(false);
                  }}
                  className="w-24 cursor-pointer accent-[var(--sanjog-navy-900)]"
                />
              </div>
            </div>

            {/* Transcript / Spoken Note & Attribution */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowTranscript((prev) => !prev)}
                aria-expanded={showTranscript}
                className="sanjog-secondary-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-3.5 py-1.5 text-sm font-bold"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{showTranscript ? (isBn ? 'বিবরণ লুকান' : 'Hide Note') : isBn ? 'বিবরণ দেখুন' : 'Show Note'}</span>
              </button>

              <button
                type="button"
                onClick={handleReadTranscript}
                className="sanjog-secondary-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--sanjog-lavender-500)] bg-[var(--sanjog-lavender-200)]/50 px-3.5 py-1.5 text-sm font-bold text-[var(--sanjog-navy-900)]"
              >
                {isSpeaking ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isSpeaking
                    ? isBn
                      ? 'পড়া বন্ধ করুন'
                      : 'Stop Reading'
                    : isBn
                      ? 'বিবরণ পড়ে শোনাও'
                      : 'Read Note Aloud'}
                </span>
              </button>
            </div>

            {showTranscript && (
              <div className="rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-ivory-100)] p-4 text-base text-[var(--sanjog-ink-primary)]">
                <p className="leading-relaxed">
                  {isBn ? activeTrack.transcriptBn : activeTrack.transcriptEn}
                </p>
                <p className="sanjog-muted-text mt-2 text-xs text-[var(--sanjog-ink-secondary)]">
                  {activeTrack.sourceName} · {activeTrack.attribution} · {activeTrack.license}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Category Filter + Audio Track Grid */}
      <section aria-labelledby="audio-catalog-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="audio-catalog-heading"
            className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)]"
          >
            {isBn ? 'অডিও তালিকা বেছে নিন' : 'Choose an Audio Track'}
          </h2>
          <div className="flex flex-wrap gap-2">
            {AUDIO_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[42px] rounded-xl border px-3.5 py-1.5 text-sm font-bold transition-colors ${
                  selectedCategory === cat.id
                    ? 'border-[var(--sanjog-navy-900)] bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                    : 'border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] text-[var(--sanjog-ink-primary)] hover:bg-[var(--sanjog-surface-soft)]'
                }`}
              >
                {isBn ? cat.labelBn : cat.labelEn}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
          {filteredTracks.map((track) => {
            const isSelected = track.id === activeTrack.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => handleSelectTrack(track, true)}
                aria-pressed={isSelected}
                className={`sanjog-card flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[var(--sanjog-lavender-600)] bg-[var(--sanjog-lavender-200)]/30'
                    : 'border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] hover:border-[var(--sanjog-lavender-500)]'
                }`}
              >
                <img
                  src={track.coverUrl}
                  alt=""
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--sanjog-lavender-600)]">
                    <span>{isBn ? track.moodLabelBn : track.moodLabelEn}</span>
                    <span>·</span>
                    <span className="font-mono-tabular">
                      {isBn ? track.durationLabelBn : track.durationLabelEn}
                    </span>
                  </div>
                  <p className="sanjog-display mt-1 text-lg font-bold leading-snug text-[var(--sanjog-ink-primary)]">
                    {isBn ? track.titleBn : track.titleEn}
                  </p>
                  <p className="sanjog-muted-text mt-1 line-clamp-2 text-sm text-[var(--sanjog-ink-secondary)]">
                    {isBn ? track.descriptionBn : track.descriptionEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
