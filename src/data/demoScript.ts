import type { DemoScriptStep } from '../types/sanjog';

export const DEMO_WALKTHROUGH_STEPS: DemoScriptStep[] = [
  {
    id: 'demo-search-story',
    stepNumber: 1,
    utteranceBn: 'একটা বাংলা গল্প দেখাও।',
    utteranceEn: 'Show me a Bengali story.',
    labelBn: 'বাংলা গল্প খুঁজুন',
    labelEn: 'Find a Bengali story',
    expectedActionBn: 'ট্রান্সক্রিপ্ট দেখিয়ে নিশ্চিত করবে এবং বাংলা গল্পের তালিকা দেখাবে।',
    expectedActionEn: 'Shows transcript for confirmation, then displays matching Bengali story results.',
    recommendedView: 'home',
  },
  {
    id: 'demo-select-first',
    stepNumber: 2,
    utteranceBn: 'প্রথম ভিডিওটা চালাও।',
    utteranceEn: 'Play the first video.',
    labelBn: 'প্রথম ভিডিও চালান',
    labelEn: 'Play first result',
    expectedActionBn: 'ফলাফল তালিকা থেকে ১ নম্বর ভিডিওটি প্লেয়ারে চালু করবে।',
    expectedActionEn: 'Opens and plays video #1 from the search results.',
    recommendedView: 'results',
  },
  {
    id: 'demo-pause',
    stepNumber: 3,
    utteranceBn: 'ভিডিওটা থামাও।',
    utteranceEn: 'Pause the video.',
    labelBn: 'ভিডিও থামান',
    labelEn: 'Pause playback',
    expectedActionBn: 'চলমান ভিডিওটি পজ করবে।',
    expectedActionEn: 'Pauses the currently playing video.',
    recommendedView: 'player',
  },
  {
    id: 'demo-resume',
    stepNumber: 4,
    utteranceBn: 'আবার চালাও।',
    utteranceEn: 'Resume video.',
    labelBn: 'আবার চালান',
    labelEn: 'Resume playback',
    expectedActionBn: 'থামানো ভিডিওটি আবার চালু করবে।',
    expectedActionEn: 'Resumes the paused video.',
    recommendedView: 'player',
  },
  {
    id: 'demo-captions-on',
    stepNumber: 5,
    utteranceBn: 'সাবটাইটেল দেখাও।',
    utteranceEn: 'Show subtitles.',
    labelBn: 'বাংলা সাবটাইটেল দেখান',
    labelEn: 'Enable Bengali captions',
    expectedActionBn: 'ভিডিওর বাংলা সাবটাইটেল চালু করবে।',
    expectedActionEn: 'Turns on Bengali WebVTT captions on the video.',
    recommendedView: 'player',
  },
];

export const EXTRA_DEMO_COMMANDS: Array<{
  utteranceBn: string;
  labelEn: string;
  tag: 'search' | 'control' | 'clarify';
}> = [
  { utteranceBn: 'রবীন্দ্রসঙ্গীত চালাও', labelEn: 'Rabindra Sangeet', tag: 'search' },
  { utteranceBn: 'রান্নার ভিডিও দেখাও', labelEn: 'Cooking videos', tag: 'search' },
  { utteranceBn: 'শিক্ষামূলক ভিডিও খুঁজে দাও', labelEn: 'Educational videos', tag: 'search' },
  { utteranceBn: 'দশ সেকেন্ড এগিয়ে যাও', labelEn: 'Forward 10 seconds', tag: 'control' },
  { utteranceBn: 'আস্তে চালাও', labelEn: 'Slow playback (0.75x)', tag: 'control' },
  { utteranceBn: 'হ্যালো কিছু একটা বলো', labelEn: 'Unclear intent (triggers clarifying question)', tag: 'clarify' },
];
