import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Check,
  FastForward,
  Gauge,
  Maximize,
  Mic,
  MicOff,
  Pause,
  Play,
  Rewind,
  RotateCcw,
  Send,
  Share2,
  SkipBack,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import type {
  AccessibilitySettings,
  VideoItem,
  VoiceError,
  VoiceStatus,
} from '../types/sanjog';
import { getAlternativeVideos } from '../utils/catalogSearch';
import { parseVoiceIntent } from '../utils/intentParser';
import { buildWebVttContent, findActiveCaptionCue, formatTime } from '../utils/webvtt';

export interface PlayerCommandSignal {
  id: number;
  action:
    | 'PAUSE'
    | 'RESUME'
    | 'SEEK_FORWARD'
    | 'SEEK_BACKWARD'
    | 'SPEED_SLOWER'
    | 'SPEED_FASTER'
    | 'SPEED_NORMAL'
    | 'CAPTIONS_ON'
    | 'CAPTIONS_OFF'
    | 'VOLUME_UP'
    | 'VOLUME_DOWN'
    | 'MUTE'
    | 'UNMUTE'
    | 'FULLSCREEN'
    | 'EXIT_FULLSCREEN'
    | 'RESTART_VIDEO';
  seconds?: number;
}

interface VideoPlayerViewProps {
  video: VideoItem;
  playlist: VideoItem[];
  settings: AccessibilitySettings;
  commandSignal: PlayerCommandSignal | null;
  voiceStatus: VoiceStatus;
  isListening: boolean;
  interimTranscript: string;
  draftTranscript: string;
  draftSource: 'microphone' | 'typed' | 'demo';
  voiceError: VoiceError | null;
  lastFeedback: string | null;
  isFavorite?: boolean;
  onToggleFavorite?: (video: VideoItem) => void;
  onShareVideo?: (video: VideoItem) => void;
  onBackToResults: () => void;
  onSelectVideo: (video: VideoItem) => void;
  onNextVideo: () => void;
  onPrevVideo: () => void;
  onStartMic: () => void;
  onStopMic: () => void;
  onChangeDraft: (text: string) => void;
  onSubmitTypedText: (text: string) => void;
  onConfirmTranscript: () => void;
  onReplayTranscript: () => void;
  onCancelDraft: () => void;
  onRunDemoCommand: (utterance: string) => void;
  onStatusAnnouncement: (message: string) => void;
}

export function VideoPlayerView({
  video,
  playlist,
  settings,
  commandSignal,
  voiceStatus,
  isListening,
  interimTranscript,
  draftTranscript,
  draftSource,
  voiceError,
  lastFeedback,
  isFavorite = false,
  onToggleFavorite,
  onShareVideo,
  onBackToResults,
  onSelectVideo,
  onNextVideo,
  onPrevVideo,
  onStartMic,
  onStopMic,
  onChangeDraft,
  onSubmitTypedText,
  onConfirmTranscript,
  onReplayTranscript,
  onCancelDraft,
  onRunDemoCommand,
  onStatusAnnouncement,
}: VideoPlayerViewProps) {
  const isBn = settings.language === 'bn';
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);

  const [sourceIndex, setSourceIndex] = useState(0);
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.durationSeconds);
  const [volume, setVolume] = useState(0.9);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [captionsEnabled, setCaptionsEnabled] = useState(
    video.hasCaptions && settings.captionsDefault,
  );
  const [captionNotice, setCaptionNotice] = useState<string | null>(null);
  const [commandInput, setCommandInput] = useState('');

  const allSources = useMemo(
    () => [video.videoUrl, ...video.fallbackVideoUrls],
    [video.videoUrl, video.fallbackVideoUrls],
  );
  const activeSrc = allSources[sourceIndex] ?? video.videoUrl;

  const intentPreview = useMemo(() => {
    if (voiceStatus !== 'confirming' || !draftTranscript.trim()) return null;
    return parseVoiceIntent(draftTranscript, { currentView: 'player', resultsCount: playlist.length });
  }, [voiceStatus, draftTranscript, playlist.length]);

  // Build WebVTT Blob URL for native <track> whenever cues exist
  const vttBlobUrl = useMemo(() => {
    if (!video.hasCaptions || !video.captionCues.length) return undefined;
    if (typeof URL === 'undefined' || typeof Blob === 'undefined') return video.captionFile;
    const content = buildWebVttContent(video.captionCues, settings.language);
    return URL.createObjectURL(new Blob([content], { type: 'text/vtt;charset=utf-8' }));
  }, [video.hasCaptions, video.captionCues, video.captionFile, settings.language]);

  useEffect(() => {
    return () => {
      if (vttBlobUrl && vttBlobUrl.startsWith('blob:')) {
        URL.revokeObjectURL(vttBlobUrl);
      }
    };
  }, [vttBlobUrl]);

  // Reset player state when switching videos
  useEffect(() => {
    setSourceIndex(0);
    setHasPlaybackError(false);
    setCurrentTime(0);
    setDuration(video.durationSeconds);
    setPlaybackRate(1);
    setCaptionsEnabled(video.hasCaptions && settings.captionsDefault);
    setCaptionNotice(null);

    const el = videoRef.current;
    if (el) {
      el.currentTime = 0;
      el.playbackRate = 1;
      el.volume = volume;
      el.muted = isMuted;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => {
            // Browser autoplay policy may require explicit tap — reflect honest paused state
            setIsPlaying(false);
          });
      }
    }
  }, [video.id]);

  // Sync native textTrack mode: keep hidden in standard view (so our large 24px+ custom Bengali caption bar
  // is the single clear subtitle without duplicating), and show native WebVTT cues in fullscreen mode.
  useEffect(() => {
    const syncTracks = () => {
      const el = videoRef.current;
      if (!el || !el.textTracks) return;
      const inFullscreen = Boolean(document.fullscreenElement);
      for (let i = 0; i < el.textTracks.length; i += 1) {
        el.textTracks[i].mode = captionsEnabled && inFullscreen ? 'showing' : 'hidden';
      }
    };
    syncTracks();
    document.addEventListener('fullscreenchange', syncTracks);
    return () => document.removeEventListener('fullscreenchange', syncTracks);
  }, [captionsEnabled, vttBlobUrl]);

  const handleTogglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }, []);

  const handleSeekBy = useCallback((deltaSeconds: number) => {
    const el = videoRef.current;
    if (!el) return;
    const maxDur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration;
    const nextTime = Math.max(0, Math.min(maxDur, el.currentTime + deltaSeconds));
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  }, [duration]);

  const handleSpeedChange = useCallback((rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  }, []);

  const handleToggleCaptions = useCallback(
    (forceState?: boolean) => {
      if (!video.hasCaptions) {
        setCaptionsEnabled(false);
        const msg = isBn
          ? 'এই ভিডিওর জন্য সাবটাইটেল উপলব্ধ নয়। নিচে থেকে সাবটাইটেলযুক্ত অন্য ভিডিও বেছে নিতে পারেন।'
          : 'Subtitles are not available for this video. You can choose a captioned video below.';
        setCaptionNotice(msg);
        onStatusAnnouncement(msg);
        return;
      }
      const next = typeof forceState === 'boolean' ? forceState : !captionsEnabled;
      setCaptionsEnabled(next);
      setCaptionNotice(null);
      onStatusAnnouncement(
        next
          ? isBn
            ? 'বাংলা সাবটাইটেল চালু করা হয়েছে।'
            : 'Bengali subtitles turned on.'
          : isBn
            ? 'সাবটাইটেল বন্ধ করা হয়েছে।'
            : 'Subtitles turned off.',
      );
    },
    [video.hasCaptions, captionsEnabled, isBn, onStatusAnnouncement],
  );

  const handleFullscreen = useCallback(() => {
    const container = playerContainerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (container.requestFullscreen) {
      container.requestFullscreen().catch(() => {});
    }
  }, []);

  // Execute confirmed voice/demo commands targeting the player
  useEffect(() => {
    if (!commandSignal) return;
    const el = videoRef.current;

    switch (commandSignal.action) {
      case 'PAUSE':
        if (el) el.pause();
        setIsPlaying(false);
        onStatusAnnouncement(isBn ? 'ভিডিওটি থামানো হয়েছে।' : 'Video paused.');
        break;
      case 'RESUME':
        if (el) {
          el.play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
        onStatusAnnouncement(isBn ? 'ভিডিওটি আবার চলছে।' : 'Video resumed.');
        break;
      case 'SEEK_FORWARD':
        handleSeekBy(commandSignal.seconds ?? 10);
        onStatusAnnouncement(
          isBn
            ? `ভিডিও ${commandSignal.seconds ?? 10} সেকেন্ড এগিয়ে নেওয়া হয়েছে।`
            : `Skipped forward ${commandSignal.seconds ?? 10} seconds.`,
        );
        break;
      case 'SEEK_BACKWARD':
        handleSeekBy(-(commandSignal.seconds ?? 10));
        onStatusAnnouncement(
          isBn
            ? `ভিডিও ${commandSignal.seconds ?? 10} সেকেন্ড পিছিয়ে নেওয়া হয়েছে।`
            : `Rewound ${commandSignal.seconds ?? 10} seconds.`,
        );
        break;
      case 'SPEED_SLOWER':
        handleSpeedChange(0.75);
        onStatusAnnouncement(isBn ? 'ভিডিও এখন আস্তে (০.৭৫×) চলছে।' : 'Playback slowed to 0.75x.');
        break;
      case 'SPEED_FASTER':
        handleSpeedChange(1.25);
        onStatusAnnouncement(isBn ? 'ভিডিও এখন দ্রুত (১.২৫×) চলছে।' : 'Playback increased to 1.25x.');
        break;
      case 'SPEED_NORMAL':
        handleSpeedChange(1);
        onStatusAnnouncement(isBn ? 'ভিডিও স্বাভাবিক গতিতে (১×) চলছে।' : 'Playback speed set to 1x.');
        break;
      case 'CAPTIONS_ON':
        handleToggleCaptions(true);
        break;
      case 'CAPTIONS_OFF':
        handleToggleCaptions(false);
        break;
      case 'VOLUME_UP': {
        const nextVol = Math.min(1, Number((volume + 0.2).toFixed(2)));
        setVolume(nextVol);
        setIsMuted(false);
        if (el) {
          el.volume = nextVol;
          el.muted = false;
        }
        onStatusAnnouncement(isBn ? 'শব্দ বাড়ানো হয়েছে।' : 'Volume increased.');
        break;
      }
      case 'VOLUME_DOWN': {
        const nextVol = Math.max(0.1, Number((volume - 0.2).toFixed(2)));
        setVolume(nextVol);
        if (el) el.volume = nextVol;
        onStatusAnnouncement(isBn ? 'শব্দ কমানো হয়েছে।' : 'Volume lowered.');
        break;
      }
      case 'MUTE':
        setIsMuted(true);
        if (el) el.muted = true;
        onStatusAnnouncement(isBn ? 'শব্দ নিঃশব্দ করা হয়েছে।' : 'Audio muted.');
        break;
      case 'UNMUTE':
        setIsMuted(false);
        if (el) el.muted = false;
        onStatusAnnouncement(isBn ? 'শব্দ চালু করা হয়েছে।' : 'Audio unmuted.');
        break;
      case 'FULLSCREEN':
        handleFullscreen();
        onStatusAnnouncement(isBn ? 'বড় পর্দা পরিবর্তন করা হয়েছে।' : 'Fullscreen toggled.');
        break;
      case 'EXIT_FULLSCREEN':
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        onStatusAnnouncement(isBn ? 'স্বাভাবিক পর্দায় ফিরে এসেছে।' : 'Exited fullscreen.');
        break;
      case 'RESTART_VIDEO':
        if (el) {
          el.currentTime = 0;
          el.play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
        setCurrentTime(0);
        onStatusAnnouncement(isBn ? 'ভিডিও শুরু থেকে চলছে।' : 'Video restarted from the beginning.');
        break;
    }
  }, [commandSignal?.id]);

  // Keyboard shortcuts for accessibility (when not typing in an input/textarea)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (event.key === ' ' || event.key === 'k') {
        event.preventDefault();
        handleTogglePlay();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleSeekBy(10);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handleSeekBy(-10);
      } else if (event.key.toLowerCase() === 'c') {
        event.preventDefault();
        handleToggleCaptions();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleSeekBy, handleToggleCaptions]);

  const handleVideoError = () => {
    if (sourceIndex < allSources.length - 1) {
      setSourceIndex((prev) => prev + 1);
    } else {
      setHasPlaybackError(true);
      setIsPlaying(false);
    }
  };

  const handleRetryPlayback = () => {
    setHasPlaybackError(false);
    setSourceIndex(0);
    if (videoRef.current) {
      videoRef.current.load();
      videoRef.current.play().catch(() => setIsPlaying(false));
    }
  };

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = commandInput.trim();
    if (!cleaned) return;
    onSubmitTypedText(cleaned);
    setCommandInput('');
  };

  const activeCue = captionsEnabled ? findActiveCaptionCue(video.captionCues, currentTime) : null;
  const fallbackDisplayCue =
    captionsEnabled && video.hasCaptions && !activeCue && video.captionCues.length > 0
      ? video.captionCues[0]
      : activeCue;

  const category = CATEGORY_MAP[video.category];
  const alternativeVideos = useMemo(
    () => getAlternativeVideos(video.id, video.category),
    [video.id, video.category],
  );
  const currentPlaylistIndex = playlist.findIndex((item) => item.id === video.id);
  const hasPrev = playlist.length > 1 && currentPlaylistIndex > 0;
  const hasNext = playlist.length > 1 && currentPlaylistIndex < playlist.length - 1;

  return (
    <div className="space-y-8">
      {/* Top Navigation Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToResults}
          className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] px-5 py-2.5 text-lg font-semibold text-[var(--sanjog-ink-primary)] transition-colors hover:bg-[var(--sanjog-surface-soft)]"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{isBn ? 'তালিকায় ফিরে যাও' : 'Back to Results'}</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onPrevVideo}
            disabled={!hasPrev}
            className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] px-4 py-2.5 text-base font-semibold text-[var(--sanjog-ink-primary)] transition-colors hover:bg-[var(--sanjog-surface-soft)] disabled:opacity-45"
          >
            <SkipBack className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'আগের ভিডিও' : 'Previous'}</span>
          </button>
          <button
            type="button"
            onClick={onNextVideo}
            disabled={!hasNext}
            className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] px-4 py-2.5 text-base font-semibold text-[var(--sanjog-ink-primary)] transition-colors hover:bg-[var(--sanjog-surface-soft)] disabled:opacity-45"
          >
            <span>{isBn ? 'পরের ভিডিও' : 'Next'}</span>
            <SkipForward className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Player + In-Player Voice Control Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Video Player Column */}
        <div className="space-y-5 lg:col-span-8">
          <div
            ref={playerContainerRef}
            className="sanjog-card overflow-hidden rounded-3xl border border-[var(--sanjog-border)] bg-[#0A1020] shadow-xl"
          >
            {/* Video Stage or Graceful Error Fallback */}
            {hasPlaybackError ? (
              <div
                role="alert"
                className="flex min-h-[320px] flex-col items-center justify-center gap-4 bg-[#0B1326] p-8 text-center text-[#FAF7F0]"
              >
                <AlertTriangle className="h-12 w-12 text-[#F5C16C]" aria-hidden="true" />
                <h2 className="text-2xl font-bold">
                  {isBn ? 'এই ভিডিওটি এখন চালানো যাচ্ছে না' : 'This video source is unavailable'}
                </h2>
                <p className="max-w-lg text-lg text-[#DCD5C9]">
                  {isBn
                    ? 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন, অথবা নিচের যেকোনো অন্য ভিডিও বেছে নিন।'
                    : 'Please check your internet connection and retry, or switch to another working video below.'}
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleRetryPlayback}
                    className="sanjog-primary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#FAF7F0] px-5 py-2.5 text-lg font-bold text-[#0B1326]"
                  >
                    <RotateCcw className="h-5 w-5" aria-hidden="true" />
                    <span>{isBn ? 'আবার চেষ্টা করুন' : 'Retry Video'}</span>
                  </button>
                  {alternativeVideos[0] && (
                    <button
                      type="button"
                      onClick={() => onSelectVideo(alternativeVideos[0])}
                      className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#CFC4F7] px-5 py-2.5 text-lg font-bold text-[#0B1326]"
                    >
                      <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                      <span>{isBn ? 'অন্য ভিডিও চালান' : 'Try Another Video'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onBackToResults}
                    className="sanjog-secondary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/25 px-5 py-2.5 text-lg font-semibold text-[#FAF7F0]"
                  >
                    <span>{isBn ? 'ফিরে যাও' : 'Back'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative aspect-video w-full bg-black">
                <video
                  ref={videoRef}
                  src={activeSrc}
                  poster={video.thumbnail}
                  playsInline
                  preload="metadata"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onLoadedMetadata={(e) => {
                    if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
                      setDuration(e.currentTarget.duration);
                    }
                  }}
                  onError={handleVideoError}
                  aria-label={isBn ? video.bengaliTitle : video.englishTitle}
                  className="h-full w-full object-contain"
                >
                  {video.hasCaptions && vttBlobUrl && (
                    <track
                      kind="captions"
                      src={vttBlobUrl}
                      srcLang={settings.language}
                      label={isBn ? 'বাংলা সাবটাইটেল' : 'English Captions'}
                      default={captionsEnabled}
                    />
                  )}
                </video>

                {/* Playback status visual indicator (clear text + icon, never color-only) */}
                <div className="pointer-events-none absolute top-3 left-3 rounded-xl bg-[#0A1020]/85 px-3.5 py-1.5 text-sm font-semibold text-[#FAF7F0]">
                  {isPlaying
                    ? isBn
                      ? `চলছে · ${playbackRate}×`
                      : `Playing · ${playbackRate}x`
                    : isBn
                      ? 'থামানো আছে'
                      : 'Paused'}
                </div>
              </div>
            )}

            {/* LARGE ACCESSIBLE BENGALI CAPTION DISPLAY BAR */}
            {captionsEnabled && video.hasCaptions && fallbackDisplayCue && (
              <div
                role="region"
                aria-live="polite"
                aria-label={isBn ? 'সক্রিয় সাবটাইটেল' : 'Active caption'}
                className="border-t border-white/15 bg-[#0F182E] px-6 py-4 text-center"
              >
                <p className="text-xl leading-relaxed font-semibold text-[#FAF7F0] sm:text-2xl">
                  {isBn ? fallbackDisplayCue.textBn : fallbackDisplayCue.textEn}
                </p>
                {isBn && (
                  <p className="mt-1 text-sm text-[#CFC4F7]">{fallbackDisplayCue.textEn}</p>
                )}
              </div>
            )}

            {/* Fallback Stream Active Notice */}
            {sourceIndex > 0 && !hasPlaybackError && (
              <div
                role="status"
                className="border-t border-white/15 bg-[#1B2542] px-5 py-2.5 text-sm font-medium text-[#E5E0D5]"
              >
                {isBn
                  ? 'মূল স্ট্রিমে সমস্যা হওয়ায় স্বয়ংক্রিয়ভাবে বিকল্প অনুমোদিত ভিডিও উৎস থেকে চালানো হচ্ছে।'
                  : 'Primary stream unavailable — playing from verified CC0 backup source.'}
              </div>
            )}

            {/* Caption Unavailable Notice */}
            {captionNotice && (
              <div
                role="status"
                className="border-t border-white/15 bg-[#2A1F14] px-5 py-3.5 text-base font-medium text-[#FAF7F0]"
              >
                {captionNotice}
              </div>
            )}

            {/* Accessible Control Deck */}
            <div className="space-y-4 bg-[#111B33] p-5 text-[#FAF7F0]">
              {/* Scrubber Progress Bar */}
              <div className="space-y-1.5">
                <label htmlFor="video-progress-slider" className="sr-only">
                  {isBn ? 'ভিডিওর সময় পরিবর্তন করুন' : 'Seek video timeline'}
                </label>
                <input
                  id="video-progress-slider"
                  type="range"
                  min={0}
                  max={Math.max(duration, 1)}
                  step={0.5}
                  value={Math.min(currentTime, Math.max(duration, 1))}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setCurrentTime(next);
                    if (videoRef.current) {
                      videoRef.current.currentTime = next;
                    }
                  }}
                  className="h-3 w-full cursor-pointer accent-[#CFC4F7]"
                />
                <div className="font-mono-tabular flex justify-between text-base font-medium text-[#DFD8CC]">
                  <span>{formatTime(currentTime, settings.language)}</span>
                  <span>{formatTime(duration, settings.language)}</span>
                </div>
              </div>

              {/* Primary Playback Transport Buttons */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="grid grid-cols-3 gap-2.5 sm:flex sm:items-center">
                  <button
                    type="button"
                    onClick={() => handleSeekBy(-10)}
                    aria-label={isBn ? 'দশ সেকেন্ড পিছিয়ে যাও' : 'Rewind 10 seconds'}
                    className="sanjog-secondary-btn inline-flex min-h-[50px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-base font-semibold text-[#FAF7F0] hover:bg-white/20"
                  >
                    <Rewind className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{isBn ? '-১০ সেঃ' : '-10s'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={
                      isPlaying
                        ? isBn
                          ? 'ভিডিও থামাও'
                          : 'Pause video'
                        : isBn
                          ? 'ভিডিও চালাও'
                          : 'Play video'
                    }
                    className="sanjog-primary-btn inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#FAF7F0] px-5 py-2.5 text-lg font-bold text-[#0B1326] hover:bg-[#F3EDE0] sm:min-w-[136px]"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                        <span>{isBn ? 'থামান' : 'Pause'}</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                        <span>{isBn ? 'চালান' : 'Play'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSeekBy(10)}
                    aria-label={isBn ? 'দশ সেকেন্ড এগিয়ে যাও' : 'Forward 10 seconds'}
                    className="sanjog-secondary-btn inline-flex min-h-[50px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-base font-semibold text-[#FAF7F0] hover:bg-white/20"
                  >
                    <span>{isBn ? '+১০ সেঃ' : '+10s'}</span>
                    <FastForward className="h-5 w-5 shrink-0" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
                  {/* Captions Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleCaptions()}
                    aria-pressed={captionsEnabled}
                    className={`sanjog-secondary-btn inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-base font-semibold transition-colors ${
                      captionsEnabled
                        ? 'border-[#CFC4F7] bg-[#CFC4F7] text-[#0B1326]'
                        : 'border-white/20 bg-white/10 text-[#FAF7F0] hover:bg-white/20'
                    }`}
                  >
                    <Subtitles className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>
                      {captionsEnabled
                        ? isBn
                          ? 'সাবটাইটেল: চালু'
                          : 'Captions: On'
                        : isBn
                          ? 'সাবটাইটেল'
                          : 'Captions'}
                    </span>
                  </button>

                  {/* Fullscreen */}
                  <button
                    type="button"
                    onClick={handleFullscreen}
                    aria-label={isBn ? 'পুরো পর্দায় দেখুন' : 'Toggle fullscreen'}
                    className="sanjog-secondary-btn inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-base font-semibold text-[#FAF7F0] hover:bg-white/20"
                  >
                    <Maximize className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{isBn ? 'বড় পর্দা' : 'Full'}</span>
                  </button>
                </div>
              </div>

              {/* Secondary Controls: Volume & Speed */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-4">
                {/* Volume */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isMuted;
                      setIsMuted(next);
                      if (videoRef.current) videoRef.current.muted = next;
                    }}
                    aria-label={isMuted ? (isBn ? 'শব্দ চালু করুন' : 'Unmute') : isBn ? 'নিঃশব্দ করুন' : 'Mute'}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/20 bg-white/10 text-[#FAF7F0] hover:bg-white/20"
                  >
                    {isMuted ? (
                      <VolumeX className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>
                  <label htmlFor="player-volume" className="sr-only">
                    {isBn ? 'শব্দের মাত্রা' : 'Volume level'}
                  </label>
                  <input
                    id="player-volume"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setVolume(next);
                      setIsMuted(next === 0);
                      if (videoRef.current) {
                        videoRef.current.volume = next;
                        videoRef.current.muted = next === 0;
                      }
                    }}
                    className="h-2.5 w-28 cursor-pointer accent-[#CFC4F7] sm:w-36"
                  />
                </div>

                {/* Speed Selector */}
                <div className="flex flex-wrap items-center gap-2">
                  <Gauge className="h-5 w-5 shrink-0 text-[#CFC4F7]" aria-hidden="true" />
                  <span className="whitespace-nowrap text-sm font-medium text-[#DFD8CC]">
                    {isBn ? 'গতি:' : 'Speed:'}
                  </span>
                  {[0.75, 1, 1.25].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleSpeedChange(rate)}
                      aria-pressed={playbackRate === rate}
                      aria-label={
                        rate === 0.75
                          ? isBn
                            ? 'গতি ০.৭৫ গুণ আস্তে'
                            : 'Playback speed 0.75x slow'
                          : rate === 1
                            ? isBn
                              ? 'গতি ১ গুণ স্বাভাবিক'
                              : 'Playback speed 1x normal'
                            : isBn
                              ? 'গতি ১.২৫ গুণ দ্রুত'
                              : 'Playback speed 1.25x fast'
                      }
                      className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-bold transition-colors ${
                        playbackRate === rate
                          ? 'bg-[#CFC4F7] text-[#0B1326]'
                          : 'border border-white/20 bg-white/10 text-[#FAF7F0] hover:bg-white/20'
                      }`}
                    >
                      {rate === 0.75 ? (
                        isBn ? (
                          <>
                            <span>০.৭৫×</span>
                            <span className="hidden sm:inline"> আস্তে</span>
                          </>
                        ) : (
                          '0.75x'
                        )
                      ) : rate === 1 ? (
                        isBn ? (
                          <>
                            <span>১×</span>
                            <span className="hidden sm:inline"> স্বাভাবিক</span>
                          </>
                        ) : (
                          '1x'
                        )
                      ) : isBn ? (
                        <>
                          <span>১.২৫×</span>
                          <span className="hidden sm:inline"> দ্রুত</span>
                        </>
                      ) : (
                        '1.25x'
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Video Title, Description, Source Attribution & License */}
          <section className="sanjog-card space-y-4 rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 shadow-xs sm:p-7">
            <div className="sanjog-muted-text flex flex-wrap items-center gap-2 text-base font-medium text-[var(--sanjog-ink-secondary)]">
              <span>{isBn ? category?.labelBn : category?.labelEn}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {isBn ? video.durationLabelBn : video.durationLabelEn}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {video.hasCaptions
                  ? isBn
                    ? 'বাংলা WebVTT সাবটাইটেল উপলব্ধ'
                    : 'Bengali WebVTT Captions Available'
                  : isBn
                    ? 'সাবটাইটেল উপলব্ধ নয়'
                    : 'No Captions Available'}
              </span>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2">
                <h1 className="sanjog-display-heading text-2xl font-bold leading-snug text-[var(--sanjog-ink-primary)] sm:text-3xl">
                  {isBn ? video.bengaliTitle : video.englishTitle}
                </h1>

                {isBn && (
                  <p className="sanjog-muted-text text-base font-medium text-[var(--sanjog-ink-secondary)]">
                    {video.englishTitle}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {onShareVideo && (
                  <button
                    type="button"
                    onClick={() => onShareVideo(video)}
                    className="sanjog-secondary-btn inline-flex min-h-[50px] shrink-0 items-center gap-2 rounded-2xl border border-[#166534]/40 bg-[#ECF8EF] px-4 py-2.5 text-base font-bold text-[#154C26] transition-colors hover:bg-[#DCFCE7]"
                  >
                    <Share2 className="h-5 w-5" aria-hidden="true" />
                    <span>{isBn ? 'হোয়াটসঅ্যাপে পাঠান' : 'Share on WhatsApp'}</span>
                  </button>
                )}

                {onToggleFavorite && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(video)}
                    aria-pressed={isFavorite}
                    className={`sanjog-secondary-btn inline-flex min-h-[50px] shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-base font-bold transition-colors ${
                      isFavorite
                        ? 'border-[var(--sanjog-lavender-600)] bg-[var(--sanjog-lavender-100)] text-[var(--sanjog-lavender-700)]'
                        : 'border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)] hover:border-[var(--sanjog-lavender-500)]'
                    }`}
                  >
                    <Bookmark
                      className={`h-5 w-5 ${isFavorite ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    <span>
                      {isFavorite
                        ? isBn
                          ? 'পছন্দে সংরক্ষিত'
                          : 'Saved'
                        : isBn
                          ? 'পছন্দে রাখুন'
                          : 'Save Video'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <p className="text-lg leading-relaxed text-[var(--sanjog-ink-primary)]">
              {isBn ? video.descriptionBn : video.descriptionEn}
            </p>

            {/* Transparent Source Attribution & Licence */}
            <div className="border-t border-[var(--sanjog-border)] pt-4 text-sm text-[var(--sanjog-ink-secondary)]">
              <p className="font-semibold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'ভিডিও উৎস ও লাইসেন্স তথ্য' : 'Video Source & Licence Attribution'}
              </p>
              <p className="sanjog-muted-text mt-1">{video.attribution}</p>
              <p className="sanjog-muted-text mt-0.5">
                {isBn ? 'লাইসেন্স: ' : 'Licence: '}
                {video.license} · {video.sourceName}
              </p>
            </div>
          </section>
        </div>

        {/* In-Player Voice Control & Quick Commands Column */}
        <aside className="space-y-6 lg:col-span-4">
          <section
            aria-label={isBn ? 'কণ্ঠস্বরে ভিডিও নিয়ন্ত্রণ' : 'Voice playback control'}
            className="sanjog-navy-panel rounded-3xl bg-gradient-to-b from-[#0E1730] to-[#172447] p-6 text-[#FAF7F0] shadow-lg"
          >
            <h2 className="text-2xl font-bold text-[#FAF7F0]">
              {isBn ? 'কণ্ঠস্বরে নিয়ন্ত্রণ করুন' : 'Control by Speaking'}
            </h2>
            <p className="mt-1.5 text-base text-[#DFD8CC]">
              {isBn
                ? 'মাইক্রোফোনে চাপ দিয়ে বলুন অথবা নিচের নমুনা নির্দেশ পরীক্ষা করুন।'
                : 'Press the microphone to speak or try a sample command below.'}
            </p>

            <button
              type="button"
              onClick={isListening ? onStopMic : onStartMic}
              className={`sanjog-primary-btn mt-4 flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl px-5 py-3 text-xl font-bold transition-colors ${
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
                    ? 'কথা বলুন'
                    : 'Speak Command'}
              </span>
            </button>

            {isListening && (
              <div aria-live="polite" className="mt-3 rounded-xl bg-white/10 p-3.5 text-lg font-medium">
                {interimTranscript ||
                  (isBn ? 'শুনছি… বলুন "ভিডিওটা থামাও"' : 'Listening… say "Pause video"')}
              </div>
            )}

            {/* Transcript Confirmation Gate inside Player */}
            {voiceStatus === 'confirming' && (
              <div className="sanjog-card mt-4 rounded-2xl border-2 border-[#CFC4F7] bg-[#FAF7F0] p-4 text-[#10192E]">
                <p className="text-base font-bold">
                  {draftSource === 'demo'
                    ? isBn
                      ? 'ডেমো নির্দেশ নিশ্চিত করুন:'
                      : 'Confirm demo command:'
                    : isBn
                      ? 'আপনার নির্দেশ নিশ্চিত করুন:'
                      : 'Confirm voice command:'}
                </p>
                <label htmlFor="player-transcript-editor" className="sr-only">
                  {isBn ? 'নির্দেশ সম্পাদনা' : 'Edit command'}
                </label>
                <input
                  id="player-transcript-editor"
                  type="text"
                  value={draftTranscript}
                  onChange={(e) => onChangeDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && draftTranscript.trim()) {
                      e.preventDefault();
                      onConfirmTranscript();
                    }
                  }}
                  className="mt-2 min-h-[48px] w-full rounded-xl border-2 border-[#10192E]/25 bg-white px-3.5 py-2 text-lg font-semibold text-[#10192E]"
                />
                {intentPreview && (
                  <div
                    aria-live="polite"
                    className="mt-2.5 rounded-xl border border-[#10192E]/15 bg-[#F3EDE0] px-3 py-2 text-sm font-medium text-[#10192E]"
                  >
                    <span className="font-bold text-[#4B359A]">
                      {isBn ? 'নিশ্চিত করলে হবে: ' : 'Will run: '}
                    </span>
                    <span>{isBn ? intentPreview.summaryBn : intentPreview.summaryEn}</span>
                  </div>
                )}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={onConfirmTranscript}
                    className="sanjog-primary-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#0F182E] px-3 py-2 text-base font-bold text-[#FAF7F0]"
                  >
                    <Check className="h-5 w-5" aria-hidden="true" />
                    <span>{isBn ? 'নিশ্চিত করুন' : 'Confirm'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onReplayTranscript}
                    className="sanjog-secondary-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#10192E]/20 bg-[#F3EDE0] px-3 py-2 text-base font-semibold text-[#10192E]"
                  >
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                    <span>{isBn ? 'শুনুন' : 'Replay'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onCancelDraft}
                    className="sanjog-secondary-btn col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#10192E]/20 bg-white px-3 py-2 text-base font-semibold text-[#37435E]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>{isBn ? 'বাতিল' : 'Cancel'}</span>
                  </button>
                </div>
              </div>
            )}

            {voiceStatus === 'error' && voiceError && (
              <div role="alert" className="sanjog-card mt-4 rounded-2xl bg-[#FAF7F0] p-4 text-[#10192E]">
                <p className="font-bold">{isBn ? voiceError.titleBn : voiceError.titleEn}</p>
                <p className="mt-1 text-sm text-[#37435E]">
                  {isBn ? voiceError.messageBn : voiceError.messageEn}
                </p>
              </div>
            )}

            {lastFeedback && (
              <div
                aria-live="polite"
                className="mt-4 rounded-xl border border-[#CFC4F7]/30 bg-white/8 px-4 py-3 text-base font-medium text-[#CFC4F7]"
              >
                {lastFeedback}
              </div>
            )}

            {/* Text command fallback inside player */}
            <form onSubmit={handleCommandSubmit} className="mt-4 flex gap-2">
              <label htmlFor="player-command-input" className="sr-only">
                {isBn ? 'নির্দেশ লিখুন' : 'Type playback command'}
              </label>
              <input
                id="player-command-input"
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder={isBn ? 'নির্দেশ লিখুন…' : 'Type a command…'}
                className="min-h-[48px] min-w-0 flex-1 rounded-xl bg-[#FAF7F0] px-3.5 py-2 text-base font-medium text-[#10192E] placeholder:text-[#57637A]"
              />
              <button
                type="submit"
                disabled={!commandInput.trim()}
                aria-label={isBn ? 'নির্দেশ পাঠান' : 'Send command'}
                className="sanjog-primary-btn inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl bg-[#CFC4F7] px-3 text-[#0B1326] disabled:opacity-50"
              >
                <Send className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>

            {/* Quick Sample Voice Commands (clearly labeled as demo samples) */}
            <div className="mt-5 border-t border-white/12 pt-4">
              <p className="text-sm font-semibold text-[#CFC4F7]">
                {isBn ? 'দ্রুত নমুনা নির্দেশ (ডেমো):' : 'Quick Sample Commands (Demo):'}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2">
                {[
                  { bn: 'ভিডিওটা থামাও।', en: 'Pause video' },
                  { bn: 'আবার চালাও।', en: 'Resume video' },
                  { bn: 'সাবটাইটেল দেখাও।', en: 'Show captions' },
                  { bn: 'দশ সেকেন্ড এগিয়ে যাও।', en: 'Forward 10s' },
                  { bn: 'আস্তে চালাও।', en: 'Slow down (0.75x)' },
                ].map((cmd) => (
                  <button
                    key={cmd.bn}
                    type="button"
                    onClick={() => onRunDemoCommand(cmd.bn)}
                    className="sanjog-secondary-btn flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-left text-base font-medium text-[#FAF7F0] transition-colors hover:bg-white/16"
                  >
                    <span>"{cmd.bn}"</span>
                    <span className="text-xs text-[#CFC4F7]">{cmd.en}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Suggested Alternative Videos */}
          <section className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-5 shadow-xs">
            <h3 className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
              {isBn ? 'অন্যান্য ভিডিও' : 'Watch Next'}
            </h3>
            <div className="mt-4 space-y-3">
              {alternativeVideos.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => onSelectVideo(alt)}
                  className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-4 py-3 text-left transition-colors hover:border-[var(--sanjog-lavender-500)]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-[var(--sanjog-ink-primary)]">
                      {isBn ? alt.bengaliTitle : alt.englishTitle}
                    </p>
                    <p className="sanjog-muted-text mt-0.5 text-sm text-[var(--sanjog-ink-secondary)]">
                      {isBn ? alt.durationLabelBn : alt.durationLabelEn} ·{' '}
                      {alt.hasCaptions
                        ? isBn
                          ? 'সাবটাইটেল আছে'
                          : 'Captioned'
                        : isBn
                          ? 'সাবটাইটেল নেই'
                          : 'No captions'}
                    </p>
                  </div>
                  <Play className="h-5 w-5 shrink-0 text-[#5C46AE]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
