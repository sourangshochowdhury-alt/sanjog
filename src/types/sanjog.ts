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

export type ViewMode =
  | 'home'
  | 'results'
  | 'player'
  | 'listen'
  | 'tools'
  | 'learn'
  | 'lesson'
  | 'meta'
  | 'safety'
  | 'library';

export type AudioCategoryId = 'music_raga' | 'wellbeing' | 'stories_culture' | 'safety_audio';

export interface AudioItem {
  id: string;
  titleBn: string;
  titleEn: string;
  category: AudioCategoryId;
  categoryLabelBn: string;
  categoryLabelEn: string;
  descriptionBn: string;
  descriptionEn: string;
  transcriptBn: string;
  transcriptEn: string;
  audioUrl: string;
  coverUrl: string;
  durationSeconds: number;
  durationLabelBn: string;
  durationLabelEn: string;
  moodLabelBn: string;
  moodLabelEn: string;
  attribution: string;
  license: string;
  sourceName: string;
}

export type EcosystemTier =
  | 'tier1_local'
  | 'tier2_handoff'
  | 'tier3_api_unconfigured'
  | 'tier4_proposal';

export interface EcosystemAppItem {
  id: string;
  nameBn: string;
  nameEn: string;
  categoryBn: string;
  categoryEn: string;
  tier: EcosystemTier;
  tierLabelBn: string;
  tierLabelEn: string;
  descriptionBn: string;
  descriptionEn: string;
  whatWorksNowBn: string;
  whatWorksNowEn: string;
  privacyNoteBn: string;
  privacyNoteEn: string;
  actionKind: 'external_url' | 'sms_handoff' | 'email_handoff' | 'open_lesson' | 'open_settings' | 'proposal_only';
  actionUrl?: string;
  actionLabelBn: string;
  actionLabelEn: string;
  officialDocUrl?: string;
  relatedLessonId?: string;
}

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

export type LessonCategoryId =
  | 'scam_awareness'
  | 'youtube_mastery'
  | 'instagram_mastery'
  | 'whatsapp_business'
  | 'online_business'
  | 'money_finance'
  | 'learn_ai'
  | 'digital_confidence'
  | 'online_skills'
  | 'cybersecurity'
  | 'digital_creativity';

export type LessonLevel = 'beginner' | 'intermediate';

export type LessonDomainFilter =
  | 'all'
  | 'beginner'
  | 'intermediate'
  | 'safety'
  | 'social_media'
  | 'business'
  | 'finance'
  | 'ai'
  | 'skills';

export interface LessonCategory {
  id: LessonCategoryId;
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  descriptionEn: string;
  level: LessonLevel;
  estimatedTimeBn: string;
  estimatedTimeEn: string;
  domain: Exclude<LessonDomainFilter, 'all' | 'beginner' | 'intermediate'>;
  keywords: string[];
}

export interface LessonQuizQuestion {
  id: string;
  questionBn: string;
  questionEn: string;
  optionsBn: string[];
  optionsEn: string[];
  correctIndex: number;
  explanationBn: string;
  explanationEn: string;
}

export interface LessonSource {
  labelBn: string;
  labelEn: string;
  organization: string;
  url: string;
  isOfficial: boolean;
}

export interface LessonItem {
  id: string;
  categoryId: LessonCategoryId;
  titleBn: string;
  titleEn: string;
  introBn: string;
  introEn: string;
  contentBn: string[];
  contentEn: string[];
  simpleSummaryBn: string;
  simpleSummaryEn: string;
  keyPointsBn: string[];
  keyPointsEn: string[];
  exampleBn: string;
  exampleEn: string;
  stepsBn: string[];
  stepsEn: string[];
  safetyNoteBn?: string;
  safetyNoteEn?: string;
  financialDisclaimer?: boolean;
  level: LessonLevel;
  durationBn: string;
  durationEn: string;
  keywordsBn: string[];
  keywordsEn: string[];
  aliases: string[];
  quiz: LessonQuizQuestion[];
  sources: LessonSource[];
  contentType: 'sanjog_lesson' | 'official_guide';
  updatedDate: string;
  freshnessNoteBn: string;
  freshnessNoteEn: string;
}

export type MetaStatusCode =
  | 'available_handoff'
  | 'available_learning'
  | 'connected_api'
  | 'not_connected_optional'
  | 'setup_required'
  | 'not_supported'
  | 'temporarily_unavailable';

export interface MetaPlatformInfo {
  id:
    | 'whatsapp'
    | 'whatsapp_business'
    | 'facebook'
    | 'facebook_pages'
    | 'instagram'
    | 'instagram_professional'
    | 'messenger';
  nameEn: string;
  nameBn: string;
  status: MetaStatusCode;
  statusLabelBn: string;
  statusLabelEn: string;
  descriptionBn: string;
  descriptionEn: string;
  whatWorksNowBn: string;
  whatWorksNowEn: string;
  futureApiNoteBn?: string;
  futureApiNoteEn?: string;
  requiredPermissions?: string[];
  externalUrl: string;
  externalLabelBn: string;
  externalLabelEn: string;
  relatedLessonId: string;
  relatedCategoryId: LessonCategoryId;
}

export interface TrustedContact {
  id: string;
  name: string;
  relationBn: string;
  relationEn: string;
  rawInputPhone: string;
  e164Digits: string; // digits only e.g. 919876543210
  displayPhone: string; // e.g. +91 98765 43210
  addedAt: string;
}

export interface SharePayload {
  kind: 'video' | 'lesson' | 'scam_guide' | 'help_message' | 'custom_whatsapp' | 'call_handoff';
  titleBn: string;
  titleEn: string;
  itemLabelBn: string;
  itemLabelEn: string;
  defaultMessageBn: string;
  defaultMessageEn: string;
  shareUrl?: string;
  recipientContact?: TrustedContact | null;
  callNumber?: string;
  callPurposeBn?: string;
  callPurposeEn?: string;
  isEmergency?: boolean;
}

export interface AssistantAction {
  labelBn: string;
  labelEn: string;
  kind:
    | 'open_lesson'
    | 'open_learn_category'
    | 'open_safety'
    | 'open_meta'
    | 'open_watch'
    | 'search_videos'
    | 'call_helpline'
    | 'open_external';
  target: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  textBn: string;
  textEn: string;
  badgeBn?: string;
  badgeEn?: string;
  actions?: AssistantAction[];
  isUrgentSafety?: boolean;
}

export type IntentType =
  | 'SEARCH'
  | 'SELECT_INDEX'
  | 'SHOW_FAVORITES'
  | 'BROWSE_ALL'
  | 'PAUSE'
  | 'RESUME'
  | 'RESTART_VIDEO'
  | 'SEEK_FORWARD'
  | 'SEEK_BACKWARD'
  | 'SPEED_SLOWER'
  | 'SPEED_FASTER'
  | 'SPEED_NORMAL'
  | 'CAPTIONS_ON'
  | 'CAPTIONS_OFF'
  | 'FULLSCREEN'
  | 'EXIT_FULLSCREEN'
  | 'NEXT_VIDEO'
  | 'PREV_VIDEO'
  | 'GO_BACK'
  | 'GO_HOME'
  | 'VOLUME_UP'
  | 'VOLUME_DOWN'
  | 'MUTE'
  | 'UNMUTE'
  | 'OPEN_LEARN'
  | 'LEARN_TOPIC'
  | 'CONTINUE_LEARNING'
  | 'OPEN_META'
  | 'WHATSAPP_SHARE'
  | 'TRUSTED_HELP_MESSAGE'
  | 'OPEN_SAFETY'
  | 'SCAM_EMERGENCY'
  | 'OPEN_LIBRARY'
  | 'OPEN_SETTINGS'
  | 'OPEN_ASSISTANT'
  | 'LESSON_READ_ALOUD'
  | 'LESSON_SIMPLER'
  | 'LESSON_QUIZ'
  | 'LESSON_REPEAT'
  | 'GOOGLE_SEARCH'
  | 'GOOGLE_MAPS'
  | 'YOUTUBE_HANDOFF'
  | 'OPEN_LISTEN'
  | 'OPEN_TOOLS'
  | 'OPEN_CALCULATOR'
  | 'CALCULATE_VOICE'
  | 'CALC_CLEAR'
  | 'CALC_COPY'
  | 'OPEN_CLOCK'
  | 'TELL_INDIA_TIME'
  | 'TELL_INDIA_DATE'
  | 'INCREASE_FONT'
  | 'DECREASE_FONT'
  | 'OPEN_HELP'
  | 'CLARIFY';

export interface ParsedIntent {
  type: IntentType;
  rawText: string;
  normalizedText: string;
  category?: CategoryId;
  lessonCategory?: LessonCategoryId;
  query?: string;
  index?: number; // 1-based video index
  seconds?: number;
  calcExpression?: string;
  calcValue?: number;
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
  recommendedView: 'any' | 'home' | 'results' | 'player' | 'learn' | 'safety' | 'meta';
}
