export type CategoryId =
  | 'bengali_stories'
  | 'rabindra_sangeet'
  | 'devotional'
  | 'educational'
  | 'news'
  | 'cooking'
  | 'entertainment'
  | 'health_lifestyle';

export interface CategoryItem {
  id: CategoryId;
  labelBn: string;
  labelEn: string;
  subtitleBn: string;
  subtitleEn: string;
  keywords: string[];
  accentTone: 'lavender' | 'ivory' | 'navy';
}

export interface CaptionCue {
  startSeconds: number;
  endSeconds: number;
  textBn: string;
  textEn: string;
}

export interface VideoItem {
  id: string;
  bengaliTitle: string;
  englishTitle: string;
  category: CategoryId;
  descriptionBn: string;
  descriptionEn: string;
  aliases: string[];
  thumbnail?: string;
  artworkVariant:
    | 'story'
    | 'music'
    | 'devotional'
    | 'education'
    | 'news'
    | 'cooking'
    | 'entertainment'
    | 'health';
  videoUrl: string;
  fallbackVideoUrls: string[];
  durationSeconds: number;
  durationLabelBn: string;
  durationLabelEn: string;
  hasCaptions: boolean;
  captionFile?: string;
  captionCues: CaptionCue[];
  attribution: string;
  license: string;
  sourceName: string;
  popular?: boolean;
}

export type ViewMode = 'home' | 'results' | 'player';

export type FontScale = 'normal' | 'large' | 'xlarge';

export type LanguageMode = 'bn' | 'en';

export type SpeechLocale = 'bn-IN' | 'en-IN';

export interface AccessibilitySettings {
  language: LanguageMode;
  fontSize: FontScale;
  highContrast: boolean;
  reducedMotion: boolean;
  speechRate: number;
  captionsDefault: boolean;
  speechLocale: SpeechLocale;
}

export type VoiceStatus =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'confirming'
  | 'clarifying'
  | 'error';

export type VoiceErrorCode =
  | 'unsupported'
  | 'permission_denied'
  | 'no_speech'
  | 'network'
  | 'audio_capture'
  | 'aborted'
  | 'unknown';

export interface VoiceError {
  code: VoiceErrorCode;
  titleBn: string;
  titleEn: string;
  messageBn: string;
  messageEn: string;
}

export type IntentType =
  | 'SEARCH'
  | 'SELECT_INDEX'
  | 'SHOW_FAVORITES'
  | 'BROWSE_ALL'
  | 'PAUSE'
  | 'RESUME'
  | 'SEEK_FORWARD'
  | 'SEEK_BACKWARD'
  | 'SPEED_SLOWER'
  | 'SPEED_FASTER'
  | 'SPEED_NORMAL'
  | 'CAPTIONS_ON'
  | 'CAPTIONS_OFF'
  | 'FULLSCREEN'
  | 'NEXT_VIDEO'
  | 'PREV_VIDEO'
  | 'GO_BACK'
  | 'VOLUME_UP'
  | 'VOLUME_DOWN'
  | 'MUTE'
  | 'UNMUTE'
  | 'CLARIFY';

export interface ParsedIntent {
  type: IntentType;
  rawText: string;
  normalizedText: string;
  category?: CategoryId;
  query?: string;
  index?: number; // 1-based video index
  seconds?: number;
  summaryBn: string;
  summaryEn: string;
  clarifyQuestionBn?: string;
  clarifyQuestionEn?: string;
}

export interface DemoScriptStep {
  id: string;
  stepNumber: number;
  utteranceBn: string;
  utteranceEn: string;
  labelBn: string;
  labelEn: string;
  expectedActionBn: string;
  expectedActionEn: string;
  recommendedView: 'any' | 'home' | 'results' | 'player';
}
