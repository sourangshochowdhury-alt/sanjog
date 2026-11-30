import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquareHeart, WifiOff } from 'lucide-react';
import { DemoModeDrawer } from './components/DemoModeDrawer';
import { EverydayToolsView, type ToolsVoiceSignal } from './components/EverydayToolsView';
import { HelpModal } from './components/HelpModal';
import { HelpSafetyView } from './components/HelpSafetyView';
import { HomeDiscovery } from './components/HomeDiscovery';
import { LearnHubView } from './components/LearnHubView';
import { LessonReaderView, type LessonVoiceSignal } from './components/LessonReaderView';
import { LibraryView } from './components/LibraryView';
import { ListenView } from './components/ListenView';
import { MetaConnectView } from './components/MetaConnectView';
import { ResultsView } from './components/ResultsView';
import { SanjogAssistantDrawer } from './components/SanjogAssistantDrawer';
import { SettingsModal } from './components/SettingsModal';
import { ShareHandoffModal } from './components/ShareHandoffModal';
import { TopBar, type TopNavTarget } from './components/TopBar';
import { VideoPlayerView, type PlayerCommandSignal } from './components/VideoPlayerView';
import { VoiceConsole } from './components/VoiceConsole';
import { CATEGORY_MAP } from './data/categories';
import { LESSON_MAP, LESSONS } from './data/lessons';
import { VIDEOS } from './data/videos';
import { useAccessibilitySettings } from './hooks/useAccessibilitySettings';
import { useLearningProgress } from './hooks/useLearningProgress';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { useTrustedCircle } from './hooks/useTrustedCircle';
import { useUserLibrary } from './hooks/useUserLibrary';
import type {
  AssistantAction,
  CategoryId,
  FontScale,
  LessonCategoryId,
  LessonItem,
  ParsedIntent,
  SharePayload,
  TrustedContact,
  VideoItem,
  ViewMode,
  VoiceError,
  VoiceStatus,
} from './types/sanjog';
import { getPopularVideos, searchVideos } from './utils/catalogSearch';
import {
  buildGoogleMapsUrl,
  buildGoogleSearchUrl,
  buildLessonShareMessage,
  buildScamGuideShareMessage,
  buildTrustedHelpMessage,
  buildVideoShareMessage,
  buildYouTubeSearchUrl,
  isSafeExternalUrl,
} from './utils/externalHandoffs';
import { formatIndiaDateTime } from './utils/indiaClock';
import { parseVoiceIntent } from './utils/intentParser';
import { toBengaliDigits } from './utils/webvtt';

export default function App() {
  const { settings, updateSettings, resetSettings } = useAccessibilitySettings();
  const { favoriteIds, recentIds, isFavorite, toggleFavorite, recordWatched } = useUserLibrary();
  const {
    savedLessonIds,
    completedLessonIds,
    lastLessonId,
    isLessonSaved,
    isLessonCompleted,
    toggleSaveLesson,
    toggleCompleteLesson,
    recordOpenedLesson,
  } = useLearningProgress();
  const {
    contacts: trustedContacts,
    addContact: addTrustedContact,
    editContact: editTrustedContact,
    removeContact: removeTrustedContact,
    clearAllContacts,
  } = useTrustedCircle();

  const isBn = settings.language === 'bn';

  const [currentView, setCurrentView] = useState<ViewMode>('home');
  const [results, setResults] = useState<VideoItem[]>(VIDEOS);
  const [queryLabel, setQueryLabel] = useState<string>('');
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  const [learnInitialCategory, setLearnInitialCategory] = useState<LessonCategoryId | null>(null);
  const [learnInitialQuery, setLearnInitialQuery] = useState<string>('');
  const [learnFilterKey, setLearnFilterKey] = useState<number>(1);
  const [activeLesson, setActiveLesson] = useState<LessonItem | null>(null);
  const [lessonVoiceSignal, setLessonVoiceSignal] = useState<LessonVoiceSignal | null>(null);

  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [draftTranscript, setDraftTranscript] = useState('');
  const [draftAlternatives, setDraftAlternatives] = useState<string[]>([]);
  const [draftSource, setDraftSource] = useState<'microphone' | 'typed' | 'demo'>('microphone');
  const [voiceError, setVoiceError] = useState<VoiceError | null>(null);
  const [clarifyIntent, setClarifyIntent] = useState<ParsedIntent | null>(null);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [playerCommand, setPlayerCommand] = useState<PlayerCommandSignal | null>(null);
  const [toolsVoiceSignal, setToolsVoiceSignal] = useState<ToolsVoiceSignal | null>(null);
  const [stopAudioSignal, setStopAudioSignal] = useState(0);

  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  const commandCounterRef = useRef(1);
  const lessonSignalCounterRef = useRef(1);
  const toolsSignalCounterRef = useRef(1);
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
  const savedLessons = useMemo(
    () => savedLessonIds.map((id) => LESSON_MAP[id]).filter((l): l is LessonItem => Boolean(l)),
    [savedLessonIds],
  );
  const completedLessons = useMemo(
    () => completedLessonIds.map((id) => LESSON_MAP[id]).filter((l): l is LessonItem => Boolean(l)),
    [completedLessonIds],
  );
  const lastLesson = useMemo(
    () => (lastLessonId ? (LESSON_MAP[lastLessonId] ?? null) : null),
    [lastLessonId],
  );

  const {
    speak: rawSpeak,
    stop: stopSpeaking,
    pause: pauseSpeaking,
    resume: resumeSpeaking,
    isSpeaking,
    isPaused: isSpeechPaused,
  } = useSpeechSynthesis(settings.speechRate);

  // Strict audio focus: starting Read-Aloud always stops ListenView audio so audio never overlaps
  const speak = useCallback(
    (text: string, lang: 'bn-IN' | 'en-IN' = 'bn-IN') => {
      setStopAudioSignal((s) => s + 1);
      rawSpeak(text, lang);
    },
    [rawSpeak],
  );

  const scrollTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
  }, [settings.reducedMotion]);

  // Support deep links from shared WhatsApp URLs: /?video=<id> or /?lesson=<id>
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sharedVideoId = params.get('video');
    const sharedLessonId = params.get('lesson');

    if (sharedVideoId && videoById.has(sharedVideoId)) {
      const vid = videoById.get(sharedVideoId)!;
      recordWatched(vid.id);
      setActiveVideo(vid);
      setCurrentView('player');
    } else if (sharedLessonId && LESSON_MAP[sharedLessonId]) {
      const les = LESSON_MAP[sharedLessonId];
      recordOpenedLesson(les.id);
      setActiveLesson(les);
      setCurrentView('lesson');
    }
  }, [videoById, recordWatched, recordOpenedLesson]);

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
      // If user triggered demo/help from a subview without inline voice box, bring them to Home so they see the confirmation gate
      if (
        currentView === 'learn' ||
        currentView === 'lesson' ||
        currentView === 'meta' ||
        currentView === 'safety' ||
        currentView === 'library' ||
        currentView === 'listen' ||
        currentView === 'tools'
      ) {
        setCurrentView('home');
        scrollTop();
      }
    },
    [stopSpeaking, currentView, scrollTop],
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

  // Navigation Helpers
  const openVideoInPlayer = useCallback(
    (video: VideoItem, sourceList?: VideoItem[]) => {
      stopSpeaking();
      setStopAudioSignal((s) => s + 1);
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
      scrollTop();
    },
    [stopSpeaking, recordWatched, scrollTop],
  );

  const openLearnHub = useCallback(
    (category: LessonCategoryId | null = null, query = '') => {
      stopSpeaking();
      setLearnInitialCategory(category);
      setLearnInitialQuery(query);
      setLearnFilterKey((k) => k + 1);
      setCurrentView('learn');
      setVoiceStatus('idle');
      setDraftTranscript('');
      setDraftAlternatives([]);
      scrollTop();
    },
    [stopSpeaking, scrollTop],
  );

  const openLesson = useCallback(
    (lesson: LessonItem) => {
      stopSpeaking();
      recordOpenedLesson(lesson.id);
      setActiveLesson(lesson);
      setCurrentView('lesson');
      setVoiceStatus('idle');
      setDraftTranscript('');
      setDraftAlternatives([]);
      scrollTop();
    },
    [stopSpeaking, recordOpenedLesson, scrollTop],
  );

  const openLessonById = useCallback(
    (lessonId: string) => {
      const found = LESSON_MAP[lessonId];
      if (found) {
        openLesson(found);
      } else {
        openLearnHub();
      }
    },
    [openLesson, openLearnHub],
  );

  // Share & Call Handoff Modal Triggers (always explicit confirmation!)
  const openShareVideoModal = useCallback((video: VideoItem) => {
    const bn = buildVideoShareMessage(video, 'bn');
    const en = buildVideoShareMessage(video, 'en');
    setSharePayload({
      kind: 'video',
      titleBn: 'হোয়াটসঅ্যাপে ভিডিও শেয়ার করুন',
      titleEn: 'Share Video on WhatsApp',
      itemLabelBn: video.bengaliTitle,
      itemLabelEn: video.englishTitle,
      defaultMessageBn: bn.text,
      defaultMessageEn: en.text,
      shareUrl: bn.url,
    });
  }, []);

  const openShareLessonModal = useCallback((lesson: LessonItem) => {
    const bn = buildLessonShareMessage(lesson, 'bn');
    const en = buildLessonShareMessage(lesson, 'en');
    setSharePayload({
      kind: 'lesson',
      titleBn: 'হোয়াটসঅ্যাপে পাঠ শেয়ার করুন',
      titleEn: 'Share Lesson on WhatsApp',
      itemLabelBn: lesson.titleBn,
      itemLabelEn: lesson.titleEn,
      defaultMessageBn: bn.text,
      defaultMessageEn: en.text,
      shareUrl: bn.url,
    });
  }, []);

  const openShareScamGuideModal = useCallback(() => {
    const bn = buildScamGuideShareMessage('bn');
    const en = buildScamGuideShareMessage('en');
    setSharePayload({
      kind: 'scam_guide',
      titleBn: 'প্রতারণা সচেতনতা গাইড শেয়ার করুন',
      titleEn: 'Share Scam Awareness Guide',
      itemLabelBn: '১৯৩০ ও cybercrime.gov.in সুরক্ষা নির্দেশিকা',
      itemLabelEn: '1930 & cybercrime.gov.in safety guide',
      defaultMessageBn: bn.text,
      defaultMessageEn: en.text,
      shareUrl: bn.url,
    });
  }, []);

  const openTrustedHelpMessageModal = useCallback((contact?: TrustedContact | null) => {
    setSharePayload({
      kind: 'help_message',
      titleBn: 'আপনজনকে সাহায্যের বার্তা প্রস্তুত করুন',
      titleEn: 'Prepare Help Message for Family',
      itemLabelBn: contact ? contact.name : 'পরিবার / আপনজন',
      itemLabelEn: contact ? contact.name : 'Family / Trusted Contact',
      defaultMessageBn: buildTrustedHelpMessage(contact?.name, 'bn'),
      defaultMessageEn: buildTrustedHelpMessage(contact?.name, 'en'),
      recipientContact: contact ?? null,
    });
  }, []);

  const openHelplineCallModal = useCallback((helpline: '1930' | '112') => {
    setSharePayload({
      kind: 'call_handoff',
      titleBn:
        helpline === '1930'
          ? 'জাতীয় সাইবার প্রতারণা হেল্পলাইন (১৯৩০)'
          : 'জাতীয় জরুরি সহায়তা (১১২)',
      titleEn:
        helpline === '1930'
          ? 'National Cyber Fraud Helpline (1930)'
          : 'National Emergency Response (112)',
      itemLabelBn: helpline,
      itemLabelEn: helpline,
      defaultMessageBn: '',
      defaultMessageEn: '',
      callNumber: helpline,
      callPurposeBn:
        helpline === '1930'
          ? 'ভারতে আর্থিক সাইবার প্রতারণা ও UPI/ব্যাংক জালিয়াতি জানানোর সরকারি হেল্পলাইন।'
          : 'পুলিশ, অ্যাম্বুলেন্স, আগুন ও জরুরি শারীরিক বিপদে ভারতের জাতীয় হেল্পলাইন।',
      callPurposeEn:
        helpline === '1930'
          ? 'Official Indian helpline for reporting financial cyber fraud and UPI/bank scams.'
          : 'Official Indian all-in-one emergency number for police, medical, and fire help.',
      isEmergency: true,
    });
  }, []);

  const openTrustedCallModal = useCallback((contact: TrustedContact) => {
    setSharePayload({
      kind: 'call_handoff',
      titleBn: `${contact.name}-কে ফোন করুন`,
      titleEn: `Call ${contact.name}`,
      itemLabelBn: contact.name,
      itemLabelEn: contact.name,
      defaultMessageBn: '',
      defaultMessageEn: '',
      callNumber: contact.displayPhone,
      callPurposeBn: `${contact.relationBn} — আপনার আপনজনের তালিকা থেকে নির্বাচিত।`,
      callPurposeEn: `${contact.relationEn} — selected from your session Trusted Circle.`,
      isEmergency: false,
    });
  }, []);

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
    scrollTop();
  }, [favoriteVideos, isBn, scrollTop]);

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
      scrollTop();
    },
    [isBn, scrollTop],
  );

  const handleBrowseAll = useCallback(() => {
    setResults(VIDEOS);
    setQueryLabel(isBn ? 'সব ভিডিও' : 'All Videos');
    setCurrentView('results');
    setVoiceStatus('idle');
    scrollTop();
  }, [isBn, scrollTop]);

  const handleNavigateTop = useCallback(
    (view: TopNavTarget) => {
      stopSpeaking();
      setStopAudioSignal((s) => s + 1);
      setVoiceStatus('idle');
      setClarifyIntent(null);
      setVoiceError(null);
      if (view === 'results') {
        setResults(VIDEOS);
        setQueryLabel(isBn ? 'সব বাংলা ভিডিও' : 'All Bengali Videos');
      }
      if (view === 'learn') {
        setLearnInitialCategory(null);
        setLearnInitialQuery('');
        setLearnFilterKey((k) => k + 1);
      }
      setCurrentView(view);
      scrollTop();
    },
    [stopSpeaking, isBn, scrollTop],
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

  const dispatchLessonSignal = useCallback((action: LessonVoiceSignal['action']) => {
    lessonSignalCounterRef.current += 1;
    setLessonVoiceSignal({ id: lessonSignalCounterRef.current, action });
  }, []);

  const dispatchToolsSignal = useCallback((payload: Omit<ToolsVoiceSignal, 'id'>) => {
    toolsSignalCounterRef.current += 1;
    setToolsVoiceSignal({ id: toolsSignalCounterRef.current, ...payload });
  }, []);

  const handleAssistantAction = useCallback(
    (action: AssistantAction) => {
      switch (action.kind) {
        case 'open_lesson':
          openLessonById(action.target);
          break;
        case 'open_learn_category':
          openLearnHub(
            action.target === 'all' ? null : (action.target as LessonCategoryId),
            '',
          );
          break;
        case 'open_safety':
          handleNavigateTop('safety');
          break;
        case 'open_meta':
          handleNavigateTop('meta');
          break;
        case 'open_watch':
          handleBrowseAll();
          break;
        case 'search_videos':
          handleSelectCategory(action.target as CategoryId);
          break;
        case 'call_helpline':
          if (action.target === '1930' || action.target === '112') {
            openHelplineCallModal(action.target);
          }
          break;
        case 'open_external':
          if (isSafeExternalUrl(action.target)) {
            const link = document.createElement('a');
            link.href = action.target;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.click();
          }
          break;
      }
    },
    [
      openLessonById,
      openLearnHub,
      handleNavigateTop,
      handleBrowseAll,
      handleSelectCategory,
      openHelplineCallModal,
    ],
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

    const resetDraft = () => {
      setVoiceStatus('idle');
      setDraftTranscript('');
      setDraftAlternatives([]);
    };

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

      case 'SCAM_EMERGENCY':
      case 'OPEN_SAFETY': {
        resetDraft();
        setCurrentView('safety');
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        scrollTop();
        return;
      }

      case 'WHATSAPP_SHARE': {
        resetDraft();
        if (currentView === 'player' && activeVideo) {
          openShareVideoModal(activeVideo);
        } else if (currentView === 'lesson' && activeLesson) {
          openShareLessonModal(activeLesson);
        } else {
          openShareScamGuideModal();
        }
        return;
      }

      case 'TRUSTED_HELP_MESSAGE': {
        resetDraft();
        openTrustedHelpMessageModal(trustedContacts[0] ?? null);
        return;
      }

      case 'OPEN_META': {
        resetDraft();
        setCurrentView('meta');
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        scrollTop();
        return;
      }

      case 'OPEN_LEARN': {
        resetDraft();
        openLearnHub(null, '');
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        return;
      }

      case 'LEARN_TOPIC': {
        resetDraft();
        openLearnHub(intent.lessonCategory ?? null, intent.lessonCategory ? '' : (intent.query ?? ''));
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        return;
      }

      case 'CONTINUE_LEARNING': {
        resetDraft();
        if (lastLesson) {
          openLesson(lastLesson);
        } else {
          openLearnHub();
        }
        return;
      }

      case 'OPEN_LIBRARY': {
        resetDraft();
        setCurrentView('library');
        scrollTop();
        return;
      }

      case 'OPEN_SETTINGS': {
        resetDraft();
        setIsSettingsOpen(true);
        return;
      }

      case 'OPEN_ASSISTANT': {
        resetDraft();
        setIsAssistantOpen(true);
        return;
      }

      case 'OPEN_HELP': {
        resetDraft();
        setIsHelpOpen(true);
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        return;
      }

      case 'INCREASE_FONT': {
        resetDraft();
        const nextScale: FontScale =
          settings.fontSize === 'normal' ? 'large' : 'xlarge';
        updateSettings({ fontSize: nextScale });
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        return;
      }

      case 'DECREASE_FONT': {
        resetDraft();
        const nextScale: FontScale =
          settings.fontSize === 'xlarge' ? 'large' : 'normal';
        updateSettings({ fontSize: nextScale });
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        return;
      }

      case 'OPEN_LISTEN': {
        resetDraft();
        stopSpeaking();
        setCurrentView('listen');
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        scrollTop();
        return;
      }

      case 'OPEN_TOOLS':
      case 'OPEN_CALCULATOR': {
        resetDraft();
        setCurrentView('tools');
        dispatchToolsSignal({ tab: 'calculator' });
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        scrollTop();
        return;
      }

      case 'OPEN_CLOCK': {
        resetDraft();
        setCurrentView('tools');
        dispatchToolsSignal({ tab: 'clock' });
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        scrollTop();
        return;
      }

      case 'TELL_INDIA_TIME': {
        resetDraft();
        const ist = formatIndiaDateTime(new Date(), true);
        const answer = isBn ? ist.spokenTimeBn : ist.spokenTimeEn;
        setCurrentView('tools');
        dispatchToolsSignal({ tab: 'clock' });
        setLastFeedback(answer);
        speak(answer, isBn ? 'bn-IN' : 'en-IN');
        scrollTop();
        return;
      }

      case 'TELL_INDIA_DATE': {
        resetDraft();
        const ist = formatIndiaDateTime(new Date(), true);
        const answer = isBn ? ist.spokenDateBn : ist.spokenDateEn;
        setCurrentView('tools');
        dispatchToolsSignal({ tab: 'clock' });
        setLastFeedback(answer);
        speak(answer, isBn ? 'bn-IN' : 'en-IN');
        scrollTop();
        return;
      }

      case 'CALCULATE_VOICE': {
        resetDraft();
        const answer = isBn ? intent.summaryBn : intent.summaryEn;
        setCurrentView('tools');
        dispatchToolsSignal({
          tab: 'calculator',
          expression: intent.calcExpression,
          resultTextBn: intent.summaryBn,
          resultTextEn: intent.summaryEn,
        });
        setLastFeedback(answer);
        speak(answer, isBn ? 'bn-IN' : 'en-IN');
        scrollTop();
        return;
      }

      case 'CALC_CLEAR': {
        resetDraft();
        setCurrentView('tools');
        dispatchToolsSignal({ tab: 'calculator', action: 'clear' });
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        return;
      }

      case 'CALC_COPY': {
        resetDraft();
        setCurrentView('tools');
        dispatchToolsSignal({ tab: 'calculator', action: 'copy' });
        setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        return;
      }

      case 'LESSON_READ_ALOUD':
      case 'LESSON_SIMPLER':
      case 'LESSON_QUIZ':
      case 'LESSON_REPEAT': {
        resetDraft();
        if (currentView === 'lesson' && activeLesson) {
          dispatchLessonSignal(intent.type);
        } else {
          openLearnHub();
          setLastFeedback(
            isBn
              ? 'এই নির্দেশটি ব্যবহার করতে আগে একটি পাঠ খুলুন।'
              : 'Please open a lesson first to use lesson voice controls.',
          );
        }
        return;
      }

      case 'GOOGLE_SEARCH':
      case 'GOOGLE_MAPS':
      case 'YOUTUBE_HANDOFF': {
        resetDraft();
        const url =
          intent.type === 'GOOGLE_MAPS'
            ? buildGoogleMapsUrl(intent.query ?? 'Hospital')
            : intent.type === 'YOUTUBE_HANDOFF'
              ? buildYouTubeSearchUrl(intent.query ?? confirmedText)
              : buildGoogleSearchUrl(intent.query ?? confirmedText);
        if (isSafeExternalUrl(url)) {
          const link = document.createElement('a');
          link.href = url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.click();
          setLastFeedback(isBn ? intent.summaryBn : intent.summaryEn);
        }
        return;
      }

      case 'SHOW_FAVORITES': {
        handleOpenFavorites();
        return;
      }

      case 'BROWSE_ALL': {
        handleBrowseAll();
        setLastFeedback(
          isBn
            ? `সব ${toBengaliDigits(VIDEOS.length)}টি বাংলা ভিডিও দেখানো হচ্ছে।`
            : `Showing all ${VIDEOS.length} Bengali videos.`,
        );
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
        resetDraft();
        const msg =
          found.length > 0
            ? isBn
              ? `"${label}" এর জন্য ${toBengaliDigits(found.length)}টি ভিডিও পাওয়া গেছে।`
              : `Found ${found.length} videos for "${label}".`
            : isBn
              ? `"${label}" এর জন্য কোনো ভিডিও পাওয়া যায়নি।`
              : `No videos found for "${label}".`;
        setLastFeedback(msg);
        scrollTop();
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
          resetDraft();
          setLastFeedback(
            isBn
              ? `তালিকায় ${toBengaliDigits(intent.index ?? 1)} নম্বর ভিডিও নেই। মোট ${toBengaliDigits(list.length)}টি ভিডিও আছে।`
              : `Video #${intent.index ?? 1} is not in this list (only ${list.length} available).`,
          );
        }
        return;
      }

      case 'GO_HOME': {
        resetDraft();
        setCurrentView('home');
        setLastFeedback(isBn ? 'হোম পৃষ্ঠায় ফিরে এসেছেন।' : 'Returned to Home.');
        scrollTop();
        return;
      }

      case 'GO_BACK': {
        resetDraft();
        if (currentView === 'player') {
          setCurrentView('results');
          setLastFeedback(isBn ? 'ফলাফলের তালিকায় ফিরে এসেছেন।' : 'Returned to results list.');
        } else if (currentView === 'lesson') {
          setCurrentView('learn');
          setLastFeedback(isBn ? 'শিখুন ও এগিয়ে চলুন পাতায় ফিরে এসেছেন।' : 'Returned to Learn & Grow.');
        } else {
          setCurrentView('home');
          setLastFeedback(isBn ? 'হোম পৃষ্ঠায় ফিরে এসেছেন।' : 'Returned to Home.');
        }
        return;
      }

      case 'NEXT_VIDEO': {
        resetDraft();
        if (currentView === 'player') {
          handleNextVideo();
        } else if (results.length > 0) {
          openVideoInPlayer(results[0], results);
        }
        return;
      }

      case 'PREV_VIDEO': {
        resetDraft();
        if (currentView === 'player') {
          handlePrevVideo();
        } else {
          setLastFeedback(isBn ? 'আগে একটি ভিডিও চালু করুন।' : 'Please open a video first.');
        }
        return;
      }

      case 'PAUSE':
      case 'RESUME':
      case 'RESTART_VIDEO':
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
      case 'FULLSCREEN':
      case 'EXIT_FULLSCREEN': {
        resetDraft();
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
    activeVideo,
    activeLesson,
    trustedContacts,
    lastLesson,
    isBn,
    speak,
    scrollTop,
    openVideoInPlayer,
    openLearnHub,
    openLesson,
    openShareVideoModal,
    openShareLessonModal,
    openShareScamGuideModal,
    openTrustedHelpMessageModal,
    handleNextVideo,
    handlePrevVideo,
    handleOpenFavorites,
    handleBrowseAll,
    dispatchPlayerSignal,
    dispatchLessonSignal,
    dispatchToolsSignal,
    settings.fontSize,
    updateSettings,
    stopSpeaking,
  ]);

  const handleQuickToggleFontSize = useCallback(() => {
    const order: FontScale[] = ['normal', 'large', 'xlarge'];
    const next = order[(order.indexOf(settings.fontSize) + 1) % order.length];
    updateSettings({ fontSize: next });
  }, [settings.fontSize, updateSettings]);

  const handleResetDemo = useCallback(() => {
    stopSpeaking();
    setCurrentView('home');
    setVoiceStatus('idle');
    setDraftTranscript('');
    setDraftAlternatives([]);
    setClarifyIntent(null);
    setVoiceError(null);
    setLastFeedback(
      isBn
        ? 'ডেমো প্রবাহ হোম পৃষ্ঠায় রিসেট করা হয়েছে।'
        : 'Demo walkthrough reset to Home.',
    );
    scrollTop();
  }, [stopSpeaking, isBn, scrollTop]);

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
        onNavigate={handleNavigateTop}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenDemo={() => setIsDemoOpen(true)}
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
                ? 'আপনি এখন অফলাইনে আছেন। সংযোগের স্থানীয় ভিডিও, শেখার পাঠ, সাহায্য ও সঞ্জোগ সহায়ক সচল থাকবে; তবে ব্রাউজারের ভয়েস চেনার জন্য ইন্টারনেট প্রয়োজন।'
                : 'You are currently offline. Local videos, learning lessons, safety guides, and Sanjog Assistant still work; browser speech recognition requires internet.'}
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
              lastLesson={lastLesson}
              favoriteCount={favoriteIds.length}
              isFavorite={isFavorite}
              onToggleFavorite={handleToggleFavorite}
              onSelectCategory={handleSelectCategory}
              onSelectVideo={(video) => openVideoInPlayer(video, popularVideos)}
              onOpenFavorites={handleOpenFavorites}
              onBrowseAll={handleBrowseAll}
              onOpenLearn={() => openLearnHub()}
              onOpenScamLessons={() => openLearnHub('scam_awareness')}
              onOpenMetaConnect={() => handleNavigateTop('meta')}
              onOpenSafety={() => handleNavigateTop('safety')}
              onOpenListen={() => handleNavigateTop('listen')}
              onOpenTools={() => handleNavigateTop('tools')}
              onOpenLesson={openLesson}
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
            onBackHome={() => handleNavigateTop('home')}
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
            onShareVideo={openShareVideoModal}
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

        {currentView === 'listen' && (
          <ListenView
            settings={settings}
            stopAudioSignal={stopAudioSignal}
            isSpeaking={isSpeaking}
            onAudioPlaybackStart={stopSpeaking}
            onSpeakTranscript={speak}
            onStopSpeaking={stopSpeaking}
          />
        )}

        {currentView === 'tools' && (
          <EverydayToolsView
            settings={settings}
            voiceSignal={toolsVoiceSignal}
            isSpeaking={isSpeaking}
            onSpeak={speak}
            onStopSpeaking={stopSpeaking}
            onOpenLessonById={openLessonById}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}

        {currentView === 'learn' && (
          <LearnHubView
            key={learnFilterKey}
            language={settings.language}
            initialCategory={learnInitialCategory}
            initialQuery={learnInitialQuery}
            lastLesson={lastLesson}
            savedLessonIds={savedLessonIds}
            completedLessonIds={completedLessonIds}
            onOpenLesson={openLesson}
            onToggleSaveLesson={toggleSaveLesson}
            onShareLesson={openShareLessonModal}
            onOpenSafety={() => handleNavigateTop('safety')}
            onOpenMeta={() => handleNavigateTop('meta')}
          />
        )}

        {currentView === 'lesson' && activeLesson && (
          <LessonReaderView
            lesson={activeLesson}
            settings={settings}
            isSaved={isLessonSaved(activeLesson.id)}
            isCompleted={isLessonCompleted(activeLesson.id)}
            voiceSignal={lessonVoiceSignal}
            isSpeaking={isSpeaking}
            isPaused={isSpeechPaused}
            onSpeak={speak}
            onPauseSpeaking={pauseSpeaking}
            onResumeSpeaking={resumeSpeaking}
            onStopSpeaking={stopSpeaking}
            onToggleSave={toggleSaveLesson}
            onToggleComplete={toggleCompleteLesson}
            onShareLesson={openShareLessonModal}
            onQuickToggleFontSize={handleQuickToggleFontSize}
            onBackToLearn={() => openLearnHub(activeLesson.categoryId)}
            onOpenLesson={openLesson}
            onOpenSafety={() => handleNavigateTop('safety')}
          />
        )}

        {currentView === 'meta' && (
          <MetaConnectView
            language={settings.language}
            trustedContacts={trustedContacts}
            onAddTrustedContact={addTrustedContact}
            onEditTrustedContact={editTrustedContact}
            onRemoveTrustedContact={removeTrustedContact}
            onClearAllContacts={clearAllContacts}
            onPrepareWhatsAppMessage={openTrustedHelpMessageModal}
            onPrepareScamGuideShare={openShareScamGuideModal}
            onConfirmCallContact={openTrustedCallModal}
            onOpenLessonById={openLessonById}
          />
        )}

        {currentView === 'safety' && (
          <HelpSafetyView
            language={settings.language}
            trustedContacts={trustedContacts}
            onConfirmHelplineCall={openHelplineCallModal}
            onConfirmTrustedCall={openTrustedCallModal}
            onPrepareTrustedHelpMessage={openTrustedHelpMessageModal}
            onShareScamGuide={openShareScamGuideModal}
            onOpenScamLessons={() => openLearnHub('scam_awareness')}
            onOpenMetaConnect={() => handleNavigateTop('meta')}
          />
        )}

        {currentView === 'library' && (
          <LibraryView
            language={settings.language}
            favoriteVideos={favoriteVideos}
            recentVideos={recentVideos}
            savedLessons={savedLessons}
            completedLessons={completedLessons}
            lastLesson={lastLesson}
            trustedContactCount={trustedContacts.length}
            isFavoriteVideo={isFavorite}
            onToggleFavoriteVideo={handleToggleFavorite}
            onSelectVideo={(video) => openVideoInPlayer(video, VIDEOS)}
            onOpenLesson={openLesson}
            onBrowseVideos={handleBrowseAll}
            onOpenLearn={() => openLearnHub()}
            onOpenMeta={() => handleNavigateTop('meta')}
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
                ? 'খুঁজুন · দেখুন · শিখুন · নিরাপদ থাকুন — শুধু কথা বলে। সবার জন্য সহজলভ্য বাংলা সঙ্গী।'
                : 'Find it. Play it. Learn it. Stay safe. Just by speaking. Everyday Access for All.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-base font-medium text-[var(--sanjog-ink-secondary)]">
            <button
              type="button"
              onClick={() => setIsAssistantOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 hover:text-[var(--sanjog-ink-primary)]"
            >
              <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'সঞ্জোগ সহায়ক' : 'Assistant'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigateTop('safety')}
              className="min-h-[44px] hover:text-[var(--sanjog-ink-primary)]"
            >
              {isBn ? '১৯৩০ নিরাপত্তা' : '1930 Safety'}
            </button>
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
              {isBn ? 'ব্যবহারের নিয়ম' : 'How to Use'}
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

      <ShareHandoffModal
        payload={sharePayload}
        language={settings.language}
        trustedContacts={trustedContacts}
        onClose={() => setSharePayload(null)}
        onStatusAnnouncement={setLastFeedback}
      />

      <SanjogAssistantDrawer
        isOpen={isAssistantOpen}
        language={settings.language}
        onClose={() => setIsAssistantOpen(false)}
        onSpeak={speak}
        onExecuteAction={handleAssistantAction}
      />

      <DemoModeDrawer
        isOpen={isDemoOpen}
        language={settings.language}
        currentView={currentView}
        onClose={() => setIsDemoOpen(false)}
        onResetDemo={handleResetDemo}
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
