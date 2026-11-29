import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { DemoModeDrawer } from './components/DemoModeDrawer';
import { HelpModal } from './components/HelpModal';
import { HomeDiscovery } from './components/HomeDiscovery';
import { ResultsView } from './components/ResultsView';
import { SettingsModal } from './components/SettingsModal';
import { TopBar } from './components/TopBar';
import { VideoPlayerView, type PlayerCommandSignal } from './components/VideoPlayerView';
import { VoiceConsole } from './components/VoiceConsole';
import { CATEGORY_MAP } from './data/categories';
import { VIDEOS } from './data/videos';
import { useAccessibilitySettings } from './hooks/useAccessibilitySettings';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { useUserLibrary } from './hooks/useUserLibrary';
import type {
  CategoryId,
  FontScale,
  ParsedIntent,
  VideoItem,
  VoiceError,
  VoiceStatus,
} from './types/sanjog';
import { getPopularVideos, searchVideos } from './utils/catalogSearch';
import { parseVoiceIntent } from './utils/intentParser';
import { toBengaliDigits } from './utils/webvtt';

export default function App() {
  const { settings, updateSettings, resetSettings } = useAccessibilitySettings();
  const { favoriteIds, recentIds, isFavorite, toggleFavorite, recordWatched } = useUserLibrary();
  const isBn = settings.language === 'bn';

  const [currentView, setCurrentView] = useState<'home' | 'results' | 'player'>('home');
  const [results, setResults] = useState<VideoItem[]>(VIDEOS);
  const [queryLabel, setQueryLabel] = useState<string>('');
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [draftTranscript, setDraftTranscript] = useState('');
  const [draftAlternatives, setDraftAlternatives] = useState<string[]>([]);
  const [draftSource, setDraftSource] = useState<'microphone' | 'typed' | 'demo'>('microphone');
  const [voiceError, setVoiceError] = useState<VoiceError | null>(null);
  const [clarifyIntent, setClarifyIntent] = useState<ParsedIntent | null>(null);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [playerCommand, setPlayerCommand] = useState<PlayerCommandSignal | null>(null);

  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  const commandCounterRef = useRef(1);
  const popularVideos = useMemo(() => getPopularVideos(), []);
  const videoById = useMemo(() => new Map(VIDEOS.map((v) => [v.id, v])), []);
  const recentVideos = useMemo(
    () => recentIds.map((id) => videoById.get(id)).filter((v): v is VideoItem => Boolean(v)),
    [recentIds, videoById],
  );
  const favoriteVideos = useMemo(
    () => favoriteIds.map((id) => videoById.get(id)).filter((v): v is VideoItem => Boolean(v)),
    [favoriteIds, videoById],
  );

  const { speak, stop: stopSpeaking } = useSpeechSynthesis(settings.speechRate);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleFinalMicTranscript = useCallback(
    (transcript: string, alternatives: string[] = []) => {
      setVoiceError(null);
      setClarifyIntent(null);
      setDraftSource('microphone');
      setDraftTranscript(transcript);
      setDraftAlternatives(alternatives);
      setVoiceStatus('confirming');
    },
    [],
  );

  const handleMicError = useCallback((err: VoiceError) => {
    setVoiceError(err);
    setVoiceStatus('error');
  }, []);

  const {
    isSupported: isMicSupported,
    isListening,
    micPhase,
    interimTranscript,
    startListening,
    stopListening,
  } = useSpeechRecognition({
    locale: settings.speechLocale,
    onFinalTranscript: handleFinalMicTranscript,
    onError: handleMicError,
  });

  useEffect(() => {
    if (isListening) {
      setVoiceStatus('listening');
      setVoiceError(null);
      setClarifyIntent(null);
    }
  }, [isListening]);

  const handleStartMic = useCallback(() => {
    stopSpeaking();
    setVoiceError(null);
    setClarifyIntent(null);
    startListening();
  }, [startListening, stopSpeaking]);

  const handleStopMic = useCallback(() => {
    stopListening();
    if (!interimTranscript.trim()) {
      setVoiceStatus('idle');
    }
  }, [stopListening, interimTranscript]);

  const stageTranscriptForConfirmation = useCallback(
    (text: string, source: 'typed' | 'demo') => {
      stopSpeaking();
      setVoiceError(null);
      setClarifyIntent(null);
      setDraftSource(source);
      setDraftTranscript(text);
      setDraftAlternatives([]);
      setVoiceStatus('confirming');
    },
    [stopSpeaking],
  );

  const handleCancelDraft = useCallback(() => {
    stopSpeaking();
    setDraftTranscript('');
    setDraftAlternatives([]);
    setVoiceError(null);
    setClarifyIntent(null);
    setVoiceStatus('idle');
  }, [stopSpeaking]);

  const handleReplayTranscript = useCallback(() => {
    if (!draftTranscript.trim()) return;
    speak(draftTranscript, settings.speechLocale);
  }, [draftTranscript, speak, settings.speechLocale]);

  const openVideoInPlayer = useCallback(
    (video: VideoItem, sourceList?: VideoItem[]) => {
      if (sourceList && sourceList.length > 0) {
        setResults(sourceList);
      }
      recordWatched(video.id);
      setActiveVideo(video);
      setCurrentView('player');
      setVoiceStatus('idle');
      setDraftTranscript('');
      setDraftAlternatives([]);
      setClarifyIntent(null);
      setVoiceError(null);
      window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
    },
    [recordWatched, settings.reducedMotion],
  );

  const handleToggleFavorite = useCallback(
    (video: VideoItem) => {
      const wasFav = isFavorite(video.id);
      toggleFavorite(video.id);
      setLastFeedback(
        !wasFav
          ? isBn
            ? `"${video.bengaliTitle}" পছন্দের তালিকায় সংরক্ষিত হয়েছে।`
            : `Saved "${video.englishTitle}" to your favourites.`
          : isBn
            ? `"${video.bengaliTitle}" পছন্দের তালিকা থেকে সরানো হয়েছে।`
            : `Removed "${video.englishTitle}" from your favourites.`,
      );
    },
    [isFavorite, toggleFavorite, isBn],
  );

  const handleOpenFavorites = useCallback(() => {
    setResults(favoriteVideos);
    setQueryLabel(isBn ? 'আপনার পছন্দের ভিডিও' : 'Your Saved Favourites');
    setCurrentView('results');
    setVoiceStatus('idle');
    setDraftTranscript('');
    setDraftAlternatives([]);
    setLastFeedback(
      favoriteVideos.length > 0
        ? isBn
          ? `আপনার পছন্দের ${toBengaliDigits(favoriteVideos.length)}টি ভিডিও দেখানো হচ্ছে।`
          : `Showing ${favoriteVideos.length} saved videos.`
        : isBn
          ? 'এখনও কোনো ভিডিও পছন্দে রাখা হয়নি। যেকোনো ভিডিওর বুকমার্ক বোতামে চাপ দিয়ে সংরক্ষণ করুন।'
          : 'No saved videos yet. Tap the bookmark button on any video to save it.',
    );
    window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
  }, [favoriteVideos, isBn, settings.reducedMotion]);

  const handleSelectCategory = useCallback(
    (categoryId: CategoryId) => {
      const cat = CATEGORY_MAP[categoryId];
      const matches = searchVideos({ category: categoryId });
      setResults(matches);
      setQueryLabel(isBn ? (cat?.labelBn ?? categoryId) : (cat?.labelEn ?? categoryId));
      setCurrentView('results');
      setVoiceStatus('idle');
      setLastFeedback(
        isBn
          ? `"${cat?.labelBn}" বিভাগের ${toBengaliDigits(matches.length)}টি ভিডিও দেখানো হচ্ছে।`
          : `Showing ${matches.length} videos in ${cat?.labelEn}.`,
      );
      window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
    },
    [isBn, settings.reducedMotion],
  );

  const handleNextVideo = useCallback(() => {
    if (!activeVideo || results.length <= 1) return;
    const idx = results.findIndex((item) => item.id === activeVideo.id);
    if (idx >= 0 && idx < results.length - 1) {
      const next = results[idx + 1];
      recordWatched(next.id);
      setActiveVideo(next);
      setLastFeedback(
        isBn
          ? `পরের ভিডিও চলছে: ${next.bengaliTitle}`
          : `Now playing next video: ${next.englishTitle}`,
      );
    } else {
      setLastFeedback(isBn ? 'এটিই তালিকার শেষ ভিডিও।' : 'This is the last video in the list.');
    }
  }, [activeVideo, results, isBn, recordWatched]);

  const handlePrevVideo = useCallback(() => {
    if (!activeVideo || results.length <= 1) return;
    const idx = results.findIndex((item) => item.id === activeVideo.id);
    if (idx > 0) {
      const prev = results[idx - 1];
      recordWatched(prev.id);
      setActiveVideo(prev);
      setLastFeedback(
        isBn
          ? `আগের ভিডিও চলছে: ${prev.bengaliTitle}`
          : `Now playing previous video: ${prev.englishTitle}`,
      );
    } else {
      setLastFeedback(isBn ? 'এটিই তালিকার প্রথম ভিডিও।' : 'This is the first video in the list.');
    }
  }, [activeVideo, results, isBn, recordWatched]);

  const dispatchPlayerSignal = useCallback(
    (action: PlayerCommandSignal['action'], seconds?: number) => {
      commandCounterRef.current += 1;
      setPlayerCommand({ id: commandCounterRef.current, action, seconds });
    },
    [],
  );

  // Execute deterministic local intent ONLY after explicit user confirmation
  const handleConfirmTranscript = useCallback(() => {
    const confirmedText = draftTranscript.trim();
    if (!confirmedText) return;

    setVoiceStatus('processing');
    const intent = parseVoiceIntent(confirmedText, {
      currentView,
      resultsCount: results.length,
    });

    switch (intent.type) {
      case 'CLARIFY': {
        setClarifyIntent(intent);
        setVoiceStatus('clarifying');
        const question = isBn ? intent.clarifyQuestionBn : intent.clarifyQuestionEn;
        setLastFeedback(question ?? (isBn ? intent.summaryBn : intent.summaryEn));
        if (question) {
          speak(question, isBn ? 'bn-IN' : 'en-IN');
        }
        return;
      }

      case 'SHOW_FAVORITES': {
        handleOpenFavorites();
        return;
      }

      case 'BROWSE_ALL': {
        setResults(VIDEOS);
        setQueryLabel(isBn ? 'সব ভিডিও' : 'All Videos');
        setCurrentView('results');
        setVoiceStatus('idle');
        setDraftTranscript('');
        setDraftAlternatives([]);
        setLastFeedback(
          isBn
            ? `সব ${toBengaliDigits(VIDEOS.length)}টি বাংলা ভিডিও দেখানো হচ্ছে।`
            : `Showing all ${VIDEOS.length} Bengali videos.`,
        );
        window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
        return;
      }

      case 'SEARCH': {
        const found = searchVideos({ category: intent.category, query: intent.query });
        const cat = intent.category ? CATEGORY_MAP[intent.category] : undefined;
        const isGenericCatQuery =
          !intent.query ||
          (cat && (intent.query === cat.labelBn || intent.query === cat.labelEn));
        const label =
          isGenericCatQuery && cat
            ? isBn
              ? cat.labelBn
              : cat.labelEn
            : (intent.query ?? confirmedText);

        setResults(found);
        setQueryLabel(label);
        setCurrentView('results');
        setVoiceStatus('idle');
        setDraftTranscript('');
        setDraftAlternatives([]);
        const msg =
          found.length > 0
            ? isBn
              ? `"${label}" এর জন্য ${toBengaliDigits(found.length)}টি ভিডিও পাওয়া গেছে।`
              : `Found ${found.length} videos for "${label}".`
            : isBn
              ? `"${label}" এর জন্য কোনো ভিডিও পাওয়া যায়নি।`
              : `No videos found for "${label}".`;
        setLastFeedback(msg);
        window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
        return;
      }

      case 'SELECT_INDEX': {
        const list = currentView === 'home' ? popularVideos : results;
        const idx = (intent.index ?? 1) - 1;
        const selected = list[idx];
        if (selected) {
          openVideoInPlayer(selected, list);
          setLastFeedback(
            isBn
              ? `${toBengaliDigits(intent.index ?? 1)} নম্বর ভিডিও চলছে: ${selected.bengaliTitle}`
              : `Playing video #${intent.index ?? 1}: ${selected.englishTitle}`,
          );
        } else {
          setVoiceStatus('idle');
          setDraftTranscript('');
          setLastFeedback(
            isBn
              ? `তালিকায় ${toBengaliDigits(intent.index ?? 1)} নম্বর ভিডিও নেই। মোট ${toBengaliDigits(list.length)}টি ভিডিও আছে।`
              : `Video #${intent.index ?? 1} is not in this list (only ${list.length} available).`,
          );
        }
        return;
      }

      case 'GO_BACK': {
        setVoiceStatus('idle');
        setDraftTranscript('');
        if (currentView === 'player') {
          setCurrentView('results');
          setLastFeedback(isBn ? 'ফলাফলের তালিকায় ফিরে এসেছেন।' : 'Returned to results list.');
        } else {
          setCurrentView('home');
          setLastFeedback(isBn ? 'হোম পৃষ্ঠায় ফিরে এসেছেন।' : 'Returned to Home.');
        }
        return;
      }

      case 'NEXT_VIDEO': {
        setVoiceStatus('idle');
        setDraftTranscript('');
        if (currentView === 'player') {
          handleNextVideo();
        } else if (results.length > 0) {
          openVideoInPlayer(results[0], results);
        }
        return;
      }

      case 'PREV_VIDEO': {
        setVoiceStatus('idle');
        setDraftTranscript('');
        if (currentView === 'player') {
          handlePrevVideo();
        } else {
          setLastFeedback(
            isBn ? 'আগে একটি ভিডিও চালু করুন।' : 'Please open a video first.',
          );
        }
        return;
      }

      case 'PAUSE':
      case 'RESUME':
      case 'SEEK_FORWARD':
      case 'SEEK_BACKWARD':
      case 'SPEED_SLOWER':
      case 'SPEED_FASTER':
      case 'SPEED_NORMAL':
      case 'CAPTIONS_ON':
      case 'CAPTIONS_OFF':
      case 'VOLUME_UP':
      case 'VOLUME_DOWN':
      case 'MUTE':
      case 'UNMUTE':
      case 'FULLSCREEN': {
        setVoiceStatus('idle');
        setDraftTranscript('');
        setDraftAlternatives([]);
        if (currentView !== 'player') {
          setLastFeedback(
            isBn
              ? 'এই নির্দেশটি ব্যবহার করতে আগে একটি ভিডিও চালু করুন।'
              : 'Open a video first to use playback controls.',
          );
          return;
        }
        dispatchPlayerSignal(intent.type, intent.seconds);
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        return;
      }
    }
  }, [
    draftTranscript,
    currentView,
    results,
    popularVideos,
    isBn,
    speak,
    openVideoInPlayer,
    handleNextVideo,
    handlePrevVideo,
    handleOpenFavorites,
    dispatchPlayerSignal,
    settings.reducedMotion,
  ]);

  const handleQuickToggleFontSize = () => {
    const order: FontScale[] = ['normal', 'large', 'xlarge'];
    const next = order[(order.indexOf(settings.fontSize) + 1) % order.length];
    updateSettings({ fontSize: next });
  };

  const handleBrowseAll = () => {
    setResults(VIDEOS);
    setQueryLabel(isBn ? 'সব ভিডিও' : 'All Videos');
    setCurrentView('results');
    setVoiceStatus('idle');
  };

  const handleGoHome = () => {
    setCurrentView('home');
    setVoiceStatus('idle');
    setClarifyIntent(null);
    setVoiceError(null);
    window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--sanjog-ivory-50)] text-[var(--sanjog-ink-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[var(--sanjog-navy-900)] focus:px-4 focus:py-3 focus:text-lg focus:font-bold focus:text-[#FAF7F0]"
      >
        {isBn ? 'মূল বিষয়বস্তুতে যান' : 'Skip to main content'}
      </a>

      <TopBar
        language={settings.language}
        currentView={currentView}
        onGoHome={handleGoHome}
        onOpenDemo={() => setIsDemoOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Offline State Banner */}
      {isOffline && (
        <div
          role="alert"
          className="border-b border-[var(--sanjog-border)] bg-[#2B1F12] px-4 py-3 text-center text-base font-medium text-[#FAF7F0]"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-2">
            <WifiOff className="h-5 w-5 shrink-0 text-[#F5C16C]" aria-hidden="true" />
            <span>
              {isBn
                ? 'আপনি এখন অফলাইনে আছেন। স্থানীয় ভিডিও ও তালিকা দেখা যাবে, তবে ব্রাউজারের ভয়েস চেনার জন্য ইন্টারনেট প্রয়োজন।'
                : 'You are currently offline. Local catalogue and bundled videos still work, while browser voice recognition requires internet.'}
            </span>
          </div>
        </div>
      )}

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10"
      >
        {currentView === 'home' && (
          <div className="space-y-12">
            <VoiceConsole
              settings={settings}
              voiceStatus={voiceStatus}
              isMicSupported={isMicSupported}
              isListening={isListening}
              micPhase={micPhase}
              interimTranscript={interimTranscript}
              draftTranscript={draftTranscript}
              draftAlternatives={draftAlternatives}
              draftSource={draftSource}
              voiceError={voiceError}
              clarifyIntent={clarifyIntent}
              lastFeedback={lastFeedback}
              onStartMic={handleStartMic}
              onStopMic={handleStopMic}
              onChangeDraft={setDraftTranscript}
              onSubmitTypedText={(text) => stageTranscriptForConfirmation(text, 'typed')}
              onConfirmTranscript={handleConfirmTranscript}
              onReplayTranscript={handleReplayTranscript}
              onCancelDraft={handleCancelDraft}
              onRetryMic={handleStartMic}
              onSelectQuickSuggestion={(utterance) =>
                stageTranscriptForConfirmation(utterance, 'demo')
              }
              onQuickToggleFontSize={handleQuickToggleFontSize}
              onQuickToggleHighContrast={() =>
                updateSettings({ highContrast: !settings.highContrast })
              }
              onQuickToggleLanguage={() =>
                updateSettings({ language: isBn ? 'en' : 'bn' })
              }
              onOpenDemo={() => setIsDemoOpen(true)}
            />

            <HomeDiscovery
              language={settings.language}
              popularVideos={popularVideos}
              recentVideos={recentVideos}
              favoriteCount={favoriteIds.length}
              isFavorite={isFavorite}
              onToggleFavorite={handleToggleFavorite}
              onSelectCategory={handleSelectCategory}
              onSelectVideo={(video) => openVideoInPlayer(video, popularVideos)}
              onOpenFavorites={handleOpenFavorites}
              onBrowseAll={handleBrowseAll}
            />
          </div>
        )}

        {currentView === 'results' && (
          <ResultsView
            settings={settings}
            queryLabel={queryLabel}
            results={results}
            voiceStatus={voiceStatus}
            isListening={isListening}
            interimTranscript={interimTranscript}
            draftTranscript={draftTranscript}
            draftSource={draftSource}
            voiceError={voiceError}
            lastFeedback={lastFeedback}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
            onBackHome={handleGoHome}
            onSelectVideo={(video) => openVideoInPlayer(video, results)}
            onStartMic={handleStartMic}
            onStopMic={handleStopMic}
            onChangeDraft={setDraftTranscript}
            onSubmitTypedText={(text) => stageTranscriptForConfirmation(text, 'typed')}
            onConfirmTranscript={handleConfirmTranscript}
            onReplayTranscript={handleReplayTranscript}
            onCancelDraft={handleCancelDraft}
            onBrowseAll={handleBrowseAll}
          />
        )}

        {currentView === 'player' && activeVideo && (
          <VideoPlayerView
            video={activeVideo}
            playlist={results}
            settings={settings}
            commandSignal={playerCommand}
            voiceStatus={voiceStatus}
            isListening={isListening}
            interimTranscript={interimTranscript}
            draftTranscript={draftTranscript}
            draftSource={draftSource}
            voiceError={voiceError}
            lastFeedback={lastFeedback}
            isFavorite={isFavorite(activeVideo.id)}
            onToggleFavorite={handleToggleFavorite}
            onBackToResults={() => {
              setCurrentView(queryLabel ? 'results' : 'home');
              setVoiceStatus('idle');
            }}
            onSelectVideo={(video) => openVideoInPlayer(video, results)}
            onNextVideo={handleNextVideo}
            onPrevVideo={handlePrevVideo}
            onStartMic={handleStartMic}
            onStopMic={handleStopMic}
            onChangeDraft={setDraftTranscript}
            onSubmitTypedText={(text) => stageTranscriptForConfirmation(text, 'typed')}
            onConfirmTranscript={handleConfirmTranscript}
            onReplayTranscript={handleReplayTranscript}
            onCancelDraft={handleCancelDraft}
            onRunDemoCommand={(utterance) => stageTranscriptForConfirmation(utterance, 'demo')}
            onStatusAnnouncement={setLastFeedback}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-[var(--sanjog-border)] bg-[var(--sanjog-ivory-100)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-center sm:flex-row sm:px-6 sm:text-left">
          <div>
            <p className="text-base font-bold text-[var(--sanjog-ink-primary)]">
              সংযোগ · Sanjog
            </p>
            <p className="sanjog-muted-text text-sm text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'খুঁজুন · দেখুন · নিয়ন্ত্রণ করুন — শুধু কথা বলে। সবার জন্য সহজলভ্য বাংলা সঙ্গী।'
                : 'Find it. Play it. Control it. Just by speaking. Everyday Access for All.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-base font-medium text-[var(--sanjog-ink-secondary)]">
            <button
              type="button"
              onClick={() => setIsDemoOpen(true)}
              className="min-h-[44px] hover:text-[var(--sanjog-ink-primary)]"
            >
              {isBn ? 'ডেমো মোড' : 'Demo Mode'}
            </button>
            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              className="min-h-[44px] hover:text-[var(--sanjog-ink-primary)]"
            >
              {isBn ? 'সহায়তা' : 'Help'}
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="min-h-[44px] hover:text-[var(--sanjog-ink-primary)]"
            >
              {isBn ? 'সেটিংস' : 'Settings'}
            </button>
          </div>
        </div>
      </footer>

      <DemoModeDrawer
        isOpen={isDemoOpen}
        language={settings.language}
        currentView={currentView}
        onClose={() => setIsDemoOpen(false)}
        onInjectDemoUtterance={(utterance) => stageTranscriptForConfirmation(utterance, 'demo')}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        onUpdate={updateSettings}
        onReset={resetSettings}
        onClose={() => setIsSettingsOpen(false)}
      />

      <HelpModal
        isOpen={isHelpOpen}
        language={settings.language}
        onClose={() => setIsHelpOpen(false)}
        onTryExample={(utterance) => stageTranscriptForConfirmation(utterance, 'demo')}
      />
    </div>
  );
}
