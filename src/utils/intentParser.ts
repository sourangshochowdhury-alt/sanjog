import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import { LESSON_CATEGORIES, LESSON_CATEGORY_MAP } from '../data/lessons';
import { VIDEOS } from '../data/videos';
import type { CategoryId, LessonCategoryId, ParsedIntent, ViewMode } from '../types/sanjog';
import { parseSpokenMathQuery } from './calculator';
import { toBengaliDigits } from './webvtt';

export interface ParseContext {
  currentView?: ViewMode;
  resultsCount?: number;
}

const BENGALI_TO_ASCII_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

const NUMBER_WORDS: Record<string, number> = {
  পাঁচ: 5,
  পাচ: 5,
  দশ: 10,
  পনেরো: 15,
  পনের: 15,
  বিশ: 20,
  কুড়ি: 20,
  পঁচিশ: 25,
  তিরিশ: 30,
  ত্রিশ: 30,
  পঁয়তাল্লিশ: 45,
  ষাট: 60,
  panch: 5,
  dosh: 10,
  ponero: 15,
  bish: 20,
  trish: 30,
  five: 5,
  ten: 10,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
};

const ORDINAL_PATTERNS: Array<{ index: number; patterns: RegExp[] }> = [
  {
    index: 1,
    patterns: [
      /প্রথম/,
      /এক\s*নম্বর/,
      /এক\s*নং/,
      /\bprothom\b/,
      /\bek\s*nombor\b/,
      /\b1\s*(?:নম্বর|নং|st|number|ta|ti)?\b/,
      /\bfirst\b/,
      /\bnumber\s*one\b/,
      /\bvideo\s*1\b/,
    ],
  },
  {
    index: 2,
    patterns: [
      /দ্বিতীয়/,
      /দ্বিতিয়/,
      /দুই\s*নম্বর/,
      /দুই\s*নং/,
      /\bditiyo\b/,
      /\bdwitiya\b/,
      /\bdui\s*nombor\b/,
      /\b2\s*(?:নম্বর|নং|nd|number|ta|ti)?\b/,
      /\bsecond\b/,
      /\bnumber\s*two\b/,
      /\bvideo\s*2\b/,
    ],
  },
  {
    index: 3,
    patterns: [
      /তৃতীয়/,
      /তৃতিয়/,
      /তিন\s*নম্বর/,
      /তিন\s*নং/,
      /\btritiyo\b/,
      /\btin\s*nombor\b/,
      /\b3\s*(?:নম্বর|নং|rd|number|ta|ti)?\b/,
      /\bthird\b/,
      /\bnumber\s*three\b/,
      /\bvideo\s*3\b/,
    ],
  },
  {
    index: 4,
    patterns: [
      /চতুর্থ/,
      /চার\s*নম্বর/,
      /চার\s*নং/,
      /\bchoturtho\b/,
      /\bchar\s*nombor\b/,
      /\b4\s*(?:নম্বর|নং|th|number|ta|ti)?\b/,
      /\bfourth\b/,
      /\bnumber\s*four\b/,
      /\bvideo\s*4\b/,
    ],
  },
  {
    index: 5,
    patterns: [
      /পঞ্চম/,
      /পাঁচ\s*নম্বর/,
      /পাঁচ\s*নং/,
      /\bponchom\b/,
      /\bpanch\s*nombor\b/,
      /\b5\s*(?:নম্বর|নং|th|number|ta|ti)?\b/,
      /\bfifth\b/,
      /\bnumber\s*five\b/,
      /\bvideo\s*5\b/,
    ],
  },
  {
    index: 6,
    patterns: [
      /ষষ্ঠ/,
      /ছয়\s*নম্বর/,
      /ছয়\s*নং/,
      /\bshoshtho\b/,
      /\b6\s*(?:নম্বর|নং|th|number|ta|ti)?\b/,
      /\bsixth\b/,
      /\bnumber\s*six\b/,
      /\bvideo\s*6\b/,
    ],
  },
];

/**
 * Canonicalizes Bengali & Banglish text:
 * - Normalizes Unicode NFC & Bengali nukta combinations (য়/ড়/ঢ়) emitted by browser ASR
 * - Converts Bengali digits to ASCII digits
 * - Strips punctuation cleanly while preserving Bengali & Latin word boundaries
 */
export function normalizeUtterance(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/\u09AF\u09BC/g, 'য়')
    .replace(/\u09A1\u09BC/g, 'ড়')
    .replace(/\u09A2\u09BC/g, 'ঢ়')
    .replace(/য়/g, 'য়')
    .replace(/ড়/g, 'ড়')
    .replace(/ঢ়/g, 'ঢ়')
    .trim()
    .toLowerCase()
    .replace(/[০-৯]/g, (ch) => BENGALI_TO_ASCII_DIGITS[ch] ?? ch)
    .replace(/[।.,!?;:"'“”‘’()—–\-/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSeconds(normalized: string, defaultSeconds = 10): number {
  const numericMatch = normalized.match(
    /\b(\d{1,3})\s*(?:সেকেন্ড|সেকেন্ডের|সে\.|sec|secs|second|seconds|s)?\b/,
  );
  if (numericMatch) {
    const val = Number(numericMatch[1]);
    if (val >= 1 && val <= 120) return val;
  }
  const tokens = normalized.split(' ');
  for (const token of tokens) {
    if (NUMBER_WORDS[token]) {
      return NUMBER_WORDS[token];
    }
  }
  for (const [word, value] of Object.entries(NUMBER_WORDS)) {
    if (normalized.includes(word)) {
      return value;
    }
  }
  return defaultSeconds;
}

function detectCategory(normalized: string): CategoryId | undefined {
  let bestMatch: { id: CategoryId; weight: number } | null = null;
  for (const category of CATEGORIES) {
    for (const kw of category.keywords) {
      const normKw = normalizeUtterance(kw);
      if (normKw && normalized.includes(normKw)) {
        const weight = normKw.length;
        if (!bestMatch || weight > bestMatch.weight) {
          bestMatch = { id: category.id, weight };
        }
      }
    }
  }
  return bestMatch?.id;
}

function detectDirectVideoAlias(normalized: string): { query: string; category?: CategoryId } | null {
  let best: { query: string; category?: CategoryId; len: number } | null = null;
  for (const video of VIDEOS) {
    for (const alias of video.aliases) {
      const normAlias = normalizeUtterance(alias);
      if (normAlias.length >= 3 && normalized.includes(normAlias)) {
        if (!best || normAlias.length > best.len) {
          best = { query: alias, category: video.category, len: normAlias.length };
        }
      }
    }
    const normTitleBn = normalizeUtterance(video.bengaliTitle);
    const normTitleEn = normalizeUtterance(video.englishTitle);
    if (normTitleBn && normalized.includes(normTitleBn)) {
      return { query: video.bengaliTitle, category: video.category };
    }
    if (normTitleEn && normalized.includes(normTitleEn)) {
      return { query: video.englishTitle, category: video.category };
    }
  }
  return best ? { query: best.query, category: best.category } : null;
}

function stripSearchFillerWords(normalized: string): string {
  return normalized
    .replace(
      /(?:^|\s)(একটা|একটি|কিছু|আমাকে|আমায়|দয়া করে|প্লিজ|please|show|show me|find|find me|search|search for|play|watch|dekhao|chalao|khuje dao|দেখাও|দেখান|চালাও|চালান|খুঁজে দাও|খুজে দাও|খোঁজো|খোজো|শোনাও|শোনান|ভিডিওটা|ভিডিওগুলো|ভিডিও|video|videos|ta|ti|to)(?=\s|$)/g,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function detectLessonCategoryInIntent(normalized: string): LessonCategoryId | undefined {
  let best: { id: LessonCategoryId; weight: number } | null = null;
  for (const cat of LESSON_CATEGORIES) {
    for (const kw of cat.keywords) {
      const normKw = normalizeUtterance(kw);
      if (normKw && normalized.includes(normKw)) {
        if (!best || normKw.length > best.weight) {
          best = { id: cat.id, weight: normKw.length };
        }
      }
    }
  }
  return best?.id;
}

export function parseVoiceIntent(rawText: string, _context: ParseContext = {}): ParsedIntent {
  const trimmed = rawText.trim();
  const normalized = normalizeUtterance(trimmed);

  if (!normalized || normalized.length < 2) {
    return {
      type: 'CLARIFY',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'নির্দেশটি স্পষ্ট নয়।',
      summaryEn: 'The request was not clear.',
      clarifyQuestionBn: 'আপনি কি বাংলা গল্প, রবীন্দ্রসঙ্গীত, নাকি রান্নার ভিডিও দেখতে চান?',
      clarifyQuestionEn: 'Would you like Bengali stories, Rabindra Sangeet, or cooking videos?',
    };
  }

  // 1. Captions ON / OFF (check before generic "বন্ধ করো" pause command!)
  const mentionsCaption =
    /(সাবটাইটেল|সাব\s*টাইটেল|ক্যাপশন|কথা\s*লেখা|বাংলা\s*লেখা|subtitle|subtitles|caption|captions|cc\b)/.test(
      normalized,
    );
  if (mentionsCaption) {
    if (/(বন্ধ|সরাও|লুকাও|মুছে|অফ|bondho|sorao|off|hide|disable|stop|remove|close)/.test(normalized)) {
      return {
        type: 'CAPTIONS_OFF',
        rawText: trimmed,
        normalizedText: normalized,
        summaryBn: 'সাবটাইটেল বন্ধ করা হবে।',
        summaryEn: 'Turning subtitles off.',
      };
    }
    return {
      type: 'CAPTIONS_ON',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'বাংলা সাবটাইটেল দেখানো হবে।',
      summaryEn: 'Turning Bengali subtitles on.',
    };
  }

  // 1b. Active Scam / Emergency Safety Priority (never guess — open Safety Hub / guidance)
  if (
    /(আমার\s*সঙ্গে.*প্রতারণা|প্রতারণা\s*হয়েছে|ঠকে\s*গেছি|সাইবার\s*ক্রাইম\s*রিপোর্ট|সাইবার\s*অপরাধ\s*রিপোর্ট|কেউ.*otp.*চাইছে|কেউ.*ওটিপি.*চাইছে|পুলিশ\s*বলে\s*টাকা|ডিজিটাল\s*অ্যারেস্ট|scammed|report\s*a?\s*cybercrime|digital\s*arrest)/.test(
      normalized,
    )
  ) {
    return {
      type: 'SCAM_EMERGENCY',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'জরুরি প্রতারণা সুরক্ষা নির্দেশিকা ও ১৯৩০ সহায়তা খোলা হবে।',
      summaryEn: 'Opening Scam Emergency guidance and 1930 reporting resources.',
    };
  }

  if (
    /(জরুরি\s*নম্বর|জরুরি\s*সাহায্য|সাহায্য\s*ও\s*নিরাপত্তা|আমার\s*সাহায্য\s*দরকার|emergency\s*numbers?|help\s*and\s*safety|i\s*need\s*help|online\s*safety\s*instructions)/.test(
      normalized,
    )
  ) {
    return {
      type: 'OPEN_SAFETY',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'সাহায্য ও নিরাপত্তা হাব (১৯৩০ / ১১২) খোলা হবে।',
      summaryEn: 'Opening the Help & Safety Hub.',
    };
  }

  // 1b-ii. General App Help ("আমাকে সাহায্য করো", "Open help")
  if (/(আমাকে\s*সাহায্য\s*করো|সাহায্য\s*খোলো|কীভাবে\s*ব্যবহার\s*করব|open\s*help|^help$|help\s*guide)/.test(normalized)) {
    return {
      type: 'OPEN_HELP',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'সংযোগ ব্যবহারের সহজ নির্দেশিকা (সাহায্য) খোলা হবে।',
      summaryEn: 'Opening the Sanjog Help guide.',
    };
  }

  // 1b-iii. Accessibility Font Size voice commands ("লেখাগুলো বড় করো", "Increase text size")
  if (
    /(লেখাগুলো\s*বড়|লেখা\s*বড়|অক্ষর\s*বড়|ফন্ট\s*বড়|increase\s*text\s*size|larger\s*text|bigger\s*text|bigger\s*font|make\s*text\s*larger)/.test(
      normalized,
    )
  ) {
    return {
      type: 'INCREASE_FONT',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'অক্ষরের মাপ আরও বড় করা হবে।',
      summaryEn: 'Increasing text size.',
    };
  }

  if (
    /(লেখাগুলো\s*ছোট|লেখা\s*ছোট|অক্ষর\s*ছোট|ফন্ট\s*ছোট|decrease\s*text\s*size|smaller\s*text|smaller\s*font)/.test(
      normalized,
    )
  ) {
    return {
      type: 'DECREASE_FONT',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'অক্ষরের মাপ স্বাভাবিক/ছোট করা হবে।',
      summaryEn: 'Decreasing text size.',
    };
  }

  // 1b-iv. Phase 39B — Live India Clock & Date (Asia/Kolkata)
  if (
    /(এখন\s*কয়টা\s*বাজে|কয়টা\s*বাজে|কটা\s*বাজে|ভারতে\s*এখন\s*কয়টা|ভারতের\s*সময়|সময়\s*কত|show\s*india\s*time|india\s*time|what\s*time\s*is\s*it|current\s*time|time\s*in\s*india)/.test(
      normalized,
    )
  ) {
    return {
      type: 'TELL_INDIA_TIME',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ভারতের বর্তমান সময় (IST · Asia/Kolkata) দেখানো ও শোনানো হবে।',
      summaryEn: 'Showing and announcing current India time (IST).',
    };
  }

  if (
    /(আজ\s*কত\s*তারিখ|আজকের\s*তারিখ|আজ\s*কী\s*বার|আজ\s*কি\s*বার|কী\s*বার\s*আজ|date\s*in\s*india|what\s*is\s*the\s*date|today'?s?\s*date|what\s*day\s*is\s*it)/.test(
      normalized,
    )
  ) {
    return {
      type: 'TELL_INDIA_DATE',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ভারতের আজকের তারিখ ও বার (IST · Asia/Kolkata) দেখানো ও শোনানো হবে।',
      summaryEn: 'Showing and announcing today’s date and day in India (IST).',
    };
  }

  if (/(ঘড়ি\s*খোলো|ভারতীয়\s*ঘড়ি|open\s*clock|show\s*clock|^clock$)/.test(normalized)) {
    return {
      type: 'OPEN_CLOCK',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ভারতীয় ঘড়ি ও তারিখ (IST) খোলা হবে।',
      summaryEn: 'Opening the live India Clock (IST).',
    };
  }

  // 1b-v. Phase 39A — Calculator voice navigation, actions, and spoken math
  if (/(ফলাফলটা\s*কপি|ফলাফল\s*কপি|উত্তর\s*কপি|copy\s*result|copy\s*answer)/.test(normalized)) {
    return {
      type: 'CALC_COPY',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ক্যালকুলেটরের বর্তমান ফলাফল কপি করা হবে।',
      summaryEn: 'Copying the current calculator result.',
    };
  }

  if (
    /(clear\s*করো|ক্যালকুলেটর\s*পরিষ্কার|হিসাব\s*মুছো|clear\s*calculator|^clear$)/.test(normalized)
  ) {
    return {
      type: 'CALC_CLEAR',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ক্যালকুলেটর পরিষ্কার (Clear) করা হবে।',
      summaryEn: 'Clearing the calculator.',
    };
  }

  if (/(ক্যালকুলেটর\s*খোলো|calculator\s*খোলো|open\s*calculator|^calculator$|^ক্যালকুলেটর$)/.test(normalized)) {
    return {
      type: 'OPEN_CALCULATOR',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'সহজ বাংলা ক্যালকুলেটর খোলা হবে।',
      summaryEn: 'Opening the accessible Calculator.',
    };
  }

  if (/(দৈনন্দিন\s*সরঞ্জাম|টুলস\s*খোলো|everyday\s*tools|open\s*tools)/.test(normalized)) {
    return {
      type: 'OPEN_TOOLS',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'দৈনন্দিন সরঞ্জাম (ক্যালকুলেটর, ঘড়ি ও অ্যাপ) খোলা হবে।',
      summaryEn: 'Opening Everyday Tools.',
    };
  }

  // Spoken math calculation check (before generic search so "দুই যোগ দুই কত?" or "পাঁচশো টাকার দশ শতাংশ কত?" works!)
  const mathCheck = parseSpokenMathQuery(trimmed);
  if (mathCheck.status === 'ok' && mathCheck.expression && mathCheck.value !== undefined) {
    return {
      type: 'CALCULATE_VOICE',
      rawText: trimmed,
      normalizedText: normalized,
      calcExpression: mathCheck.expression,
      calcValue: mathCheck.value,
      summaryBn: mathCheck.explanationBn ?? `হিসাবের ফলাফল: ${mathCheck.value}`,
      summaryEn: mathCheck.explanationEn ?? `Calculation result: ${mathCheck.value}`,
    };
  }
  if (mathCheck.status === 'clarify') {
    return {
      type: 'CLARIFY',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'হিসাবটি অসম্পূর্ণ।',
      summaryEn: 'The calculation is incomplete.',
      clarifyQuestionBn: mathCheck.clarifyQuestionBn,
      clarifyQuestionEn: mathCheck.clarifyQuestionEn,
    };
  }

  // 1b-vi. Phase 41 — Listen / Audio Library
  if (
    /(অডিও\s*শোনাও|অডিও\s*খোলো|অডিও\s*লাইব্রেরি|শুনুন\s*খোলো|open\s*listen|open\s*audio|listen\s*audio)/.test(
      normalized,
    )
  ) {
    return {
      type: 'OPEN_LISTEN',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'সংযোগের অডিও লাইব্রেরি (শুনুন) খোলা হবে।',
      summaryEn: 'Opening the Sanjog Listen audio library.',
    };
  }

  // 1c. WhatsApp Sharing & Trusted Circle Help Message (explicit user review required before handoff)
  if (
    /(পরিবারের\s*কাউকে.*মেসেজ|আপনজনকে.*মেসেজ|সাহায্যের\s*মেসেজ|contact\s*someone|help\s*message\s*to\s*family|message\s*my\s*family|আমার\s*আপনজন)/.test(
      normalized,
    )
  ) {
    return {
      type: 'TRUSTED_HELP_MESSAGE',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'আপনজনের জন্য সম্পাদনাযোগ্য সাহায্যের বার্তা প্রস্তুত করা হবে (আপনি দেখে নিশ্চিত করবেন)।',
      summaryEn: 'Preparing an editable family help message for your review.',
    };
  }

  if (
    /(হোয়াটসঅ্যাপে\s*পাঠাও|হোয়াটসঅ্যাপে\s*শেয়ার|whatsapp\s*e?\s*pathao|share\s*on\s*whatsapp|send\s*on\s*whatsapp|ভিডিওটা\s*শেয়ার)/.test(
      normalized,
    )
  ) {
    return {
      type: 'WHATSAPP_SHARE',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'হোয়াটসঅ্যাপে পাঠানোর জন্য লিংক ও বার্তা প্রস্তুত করা হবে (আপনি দেখে পাঠাবেন)।',
      summaryEn: 'Preparing a WhatsApp share handoff for your confirmation.',
    };
  }

  if (/(সামাজিক\s*যোগাযোগ|meta\s*connect|মেটা\s*কানেক্ট)/.test(normalized)) {
    return {
      type: 'OPEN_META',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'সামাজিক যোগাযোগ (Meta Connect) বিভাগ খোলা হবে।',
      summaryEn: 'Opening Meta Connect Centre.',
    };
  }

  // 1d. In-Lesson interactive voice commands
  if (_context.currentView === 'lesson') {
    if (/(আরও\s*সহজ|সহজ\s*করে\s*বোঝাও|simpler|explain\s*simply|easy\s*version)/.test(normalized)) {
      return {
        type: 'LESSON_SIMPLER',
        rawText: trimmed,
        normalizedText: normalized,
        summaryBn: 'এই পাঠটির আরও সহজ সারসংক্ষেপ দেখানো হবে।',
        summaryEn: 'Showing the simpler explanation of this lesson.',
      };
    }
    if (/(পড়ে\s*শোনাও|পাঠটা\s*শোনাও|read\s*aloud|read\s*this\s*lesson)/.test(normalized)) {
      return {
        type: 'LESSON_READ_ALOUD',
        rawText: trimmed,
        normalizedText: normalized,
        summaryBn: 'পাঠটি বাংলায় পড়ে শোনানো হবে।',
        summaryEn: 'Reading this lesson aloud.',
      };
    }
    if (/(প্রশ্ন\s*করো|কুইজ|quiz|test\s*me)/.test(normalized)) {
      return {
        type: 'LESSON_QUIZ',
        rawText: trimmed,
        normalizedText: normalized,
        summaryBn: 'পাঠের কুইজ অংশে নিয়ে যাওয়া হবে।',
        summaryEn: 'Jumping to this lesson’s interactive quiz.',
      };
    }
    if (/(আবার\s*বলো|আবার\s*শোনাও|repeat\s*this\s*lesson|repeat\s*lesson)/.test(normalized)) {
      return {
        type: 'LESSON_REPEAT',
        rawText: trimmed,
        normalizedText: normalized,
        summaryBn: 'পাঠটির মূল কথা আবার পড়ে শোনানো হবে।',
        summaryEn: 'Repeating this lesson aloud.',
      };
    }
  }

  // 1e. Restart Video & Exit Fullscreen
  if (/(প্রথম\s*থেকে\s*চালাও|শুরু\s*থেকে\s*চালাও|restart\s*video|start\s*over)/.test(normalized)) {
    return {
      type: 'RESTART_VIDEO',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ভিডিওটি একদম শুরু থেকে আবার চালানো হবে।',
      summaryEn: 'Restarting video from the beginning.',
    };
  }

  if (/(বড়\s*পর্দা\s*বন্ধ|ফুল\s*স্ক্রিন\s*বন্ধ|exit\s*full\s*screen|exit\s*fullscreen)/.test(normalized)) {
    return {
      type: 'EXIT_FULLSCREEN',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'বড় পর্দা (ফুল স্ক্রিন) বন্ধ করা হবে।',
      summaryEn: 'Exiting fullscreen mode.',
    };
  }

  // 2. Fullscreen toggle
  if (/(বড়\s*পর্দা|ফুল\s*স্ক্রিন|ফুলস্ক্রিন|boro\s*porda|full\s*screen|fullscreen)/.test(normalized)) {
    return {
      type: 'FULLSCREEN',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'বড় পর্দা (ফুল স্ক্রিন) চালু/বন্ধ করা হবে।',
      summaryEn: 'Toggling fullscreen video view.',
    };
  }

  // 2b. External Google Maps / Google Search / YouTube Search handoffs
  if (
    /(কাছের\s*হাসপাতাল|কাছের\s*ফার্মেসি|কাছের\s*ওষুধের\s*দোকান|nearby\s*hospital|nearby\s*pharmacy|google\s*maps|গুগল\s*ম্যাপ|maps\s*এ|maps\s*e\b)/.test(
      normalized,
    )
  ) {
    const cleanedMapQ =
      normalized
        .replace(/(google\s*maps|গুগল\s*ম্যাপ|maps\s*এ|maps\s*e|দেখাও|খোঁজো|show|find)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim() || trimmed;
    return {
      type: 'GOOGLE_MAPS',
      rawText: trimmed,
      normalizedText: normalized,
      query: cleanedMapQ,
      summaryBn: `"${cleanedMapQ}" গুগল ম্যাপসে খোঁজার বাহ্যিক লিংক খোলা হবে।`,
      summaryEn: `Opening external Google Maps search for "${cleanedMapQ}".`,
    };
  }

  if (/(গুগলে\s*খোঁজো|গুগল\s*সার্চ|google\s*এ\s*খুঁজে|google\s*e\s*khuje|search\s*google|google\s*search)/.test(normalized)) {
    const q =
      normalized
        .replace(/(গুগলে\s*খোঁজো|গুগল\s*সার্চ|google\s*এ\s*খুঁজে\s*দাও|google\s*এ\s*খুঁজে|google\s*e\s*khuje\s*dao|search\s*google|google\s*search)/g, '')
        .trim() || trimmed;
    return {
      type: 'GOOGLE_SEARCH',
      rawText: trimmed,
      normalizedText: normalized,
      query: q,
      summaryBn: `"${q}" গুগলে খোঁজার লিংক প্রস্তুত করা হবে।`,
      summaryEn: `Preparing Google Search handoff for "${q}".`,
    };
  }

  if (
    /(ইউটিউবে\s*খোঁজো|ইউটিউবে\s*দেখাও|youtube\s*এ|youtube\s*e\s*(?:khojo|dekhao)|search\s*on\s*youtube|search\s*youtube)/.test(
      normalized,
    )
  ) {
    const q =
      normalized
        .replace(/(ইউটিউবে\s*খোঁজো|ইউটিউবে\s*দেখাও|youtube\s*এ|youtube\s*e\s*khojo|youtube\s*e\s*dekhao|search\s*on\s*youtube|search\s*youtube|দেখাও|খোঁজো)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim() || trimmed;
    return {
      type: 'YOUTUBE_HANDOFF',
      rawText: trimmed,
      normalizedText: normalized,
      query: q,
      summaryBn: `"${q}" ইউটিউবে খোঁজার বাহ্যিক লিংক খোলা হবে।`,
      summaryEn: `Preparing external YouTube search handoff for "${q}".`,
    };
  }

  // 2c. App Navigation: Library, Continue Learning, Settings, Assistant
  if (/(শেখা\s*চালিয়ে\s*যান|আগের\s*পাঠ|continue\s*learning)/.test(normalized)) {
    return {
      type: 'CONTINUE_LEARNING',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'আপনার আগের শেখার পাঠটি আবার খোলা হবে।',
      summaryEn: 'Resuming your last opened learning lesson.',
    };
  }

  if (/(আমার\s*লাইব্রেরি|সংরক্ষিত\s*পাঠ|saved\s*lessons?|my\s*library)/.test(normalized)) {
    return {
      type: 'OPEN_LIBRARY',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'আপনার লাইব্রেরি (সংরক্ষিত ভিডিও ও পাঠ) খোলা হবে।',
      summaryEn: 'Opening My Library (saved videos & lessons).',
    };
  }

  if (/(সেটিংস|settings\s*খোলো|open\s*settings|^settings$)/.test(normalized)) {
    return {
      type: 'OPEN_SETTINGS',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'অ্যাক্সেসিবিলিটি সেটিংস খোলা হবে।',
      summaryEn: 'Opening accessibility settings.',
    };
  }

  if (/(সঞ্জোগ\s*সহায়ক|sanjog\s*assistant|আমি\s*বুঝতে\s*পারছি\s*না|কীভাবে\s*ভিডিও\s*চালাব)/.test(normalized)) {
    return {
      type: 'OPEN_ASSISTANT',
      rawText: trimmed,
      normalizedText: normalized,
      query: trimmed,
      summaryBn: 'সঞ্জোগ সহায়ক খুলে আপনার প্রশ্নের উত্তর দেওয়া হবে।',
      summaryEn: 'Opening Sanjog Assistant to help you.',
    };
  }

  // 2d. Learn & Grow topic routing (Bengali, Banglish & English)
  const hasLearnIntentVerb =
    /(শেখাও|শিখতে\s*চাই|শিখব|শিখুন|জানতে\s*চাই|বোঝাও|বাঁচতে\s*চাই|বাঁচতে\s*শেখাও|পাঠ\s*দেখাও|teach\s*me|learn|how\s*to|tutorial|lesson|lessons|course)/.test(
      normalized,
    );
  const detectedLessonCat = detectLessonCategoryInIntent(normalized);

  if (
    detectedLessonCat &&
    (hasLearnIntentVerb ||
      /(প্রতারণা|স্ক্যাম|otp|upi|ইউটিউব|ইনস্টাগ্রাম|রিলস|হোয়াটসঅ্যাপ\s*বিজনেস|ফেসবুক|মেসেঞ্জার|অনলাইন\s*ব্যবসা|টাকা\s*সঞ্চয়|বাজেট|বিনিয়োগ|এআই|\bai\b|কৃত্রিম\s*বুদ্ধিমত্তা|ডিপফেক|ডিজিটাল\s*মার্কেটিং|ফ্রিল্যান্সিং|সাইবার\s*নিরাপত্তা|scam|fraud|youtube|instagram|whatsapp\s*business|facebook|messenger|finance|saving\s*money|online\s*business)/.test(
        normalized,
      ))
  ) {
    const lCat = LESSON_CATEGORY_MAP[detectedLessonCat];
    return {
      type: 'LEARN_TOPIC',
      rawText: trimmed,
      normalizedText: normalized,
      lessonCategory: detectedLessonCat,
      query: trimmed,
      summaryBn: `"${lCat.titleBn}" বিভাগের সহজ বাংলা পাঠ দেখানো হবে।`,
      summaryEn: `Opening "${lCat.titleEn}" lessons in Learn & Grow.`,
    };
  }

  if (/(শিখুন\s*ও\s*এগিয়ে\s*চলুন|শেখার\s*পাঠ|learn\s*and\s*grow|beginner\s*lessons?|open\s*learn)/.test(normalized)) {
    return {
      type: 'OPEN_LEARN',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'শিখুন ও এগিয়ে চলুন (Learn & Grow) বিভাগ খোলা হবে।',
      summaryEn: 'Opening the Learn & Grow hub.',
    };
  }

  // 3. Favorites / Saved videos & Browse All
  if (
    /(পছন্দের\s*ভিডিও|পছন্দের\s*তালিকা|প্রিয়\s*ভিডিও|সেভ\s*করা|সংরক্ষিত\s*ভিডিও|pochonder\s*video|saved\s*videos?|favorites?|favourites?|my\s*list)/.test(
      normalized,
    )
  ) {
    return {
      type: 'SHOW_FAVORITES',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'আপনার পছন্দের সংরক্ষিত ভিডিওগুলো দেখানো হবে।',
      summaryEn: 'Opening your saved favourite videos.',
    };
  }

  if (/(সব\s*ভিডিও|সকল\s*ভিডিও|পুরো\s*তালিকা|sob\s*video|all\s*videos|show\s*all)/.test(normalized)) {
    return {
      type: 'BROWSE_ALL',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'সংযোগের সব ভিডিও দেখানো হবে।',
      summaryEn: 'Showing all available videos.',
    };
  }

  // 4. Navigation: Back / Previous / Next (before seek so "ফিরে যাও" never conflicts)
  if (
    /(ফিরে\s*যাও|ফিরে\s*এসো|ফিরে\s*চলো|হোমে\s*যাও|হোমে\s*ফেরো|তালিকায়\s*ফেরো|পিছনে\s*ফেরো|phire\s*jao|back\s*koro|home\s*e?\s*jao|go\s*back|back\s*to\s*results|home\s*screen|^back$)/.test(
      normalized,
    ) &&
    !/(সেকেন্ড|sec|second)/.test(normalized)
  ) {
    return {
      type: 'GO_BACK',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'আগের পৃষ্ঠায় ফিরে যাওয়া হবে।',
      summaryEn: 'Going back to the previous screen.',
    };
  }

  if (/(পরের\s*ভিডিও|পরবর্তী\s*ভিডিও|পরেরটা|পরের\s*গান|porer\s*video|porer\s*ta|next\s*video|^next$)/.test(normalized)) {
    return {
      type: 'NEXT_VIDEO',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'পরের ভিডিওটি চালানো হবে।',
      summaryEn: 'Playing the next video.',
    };
  }

  if (/(আগের\s*ভিডিও|পূর্ববর্তী\s*ভিডিও|আগেরটা|আগের\s*গান|ager\s*video|ager\s*ta|previous\s*video|prev\s*video|^previous$)/.test(normalized)) {
    return {
      type: 'PREV_VIDEO',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'আগের ভিডিওটি চালানো হবে।',
      summaryEn: 'Playing the previous video.',
    };
  }

  // 5. Seek Forward / Backward
  if (
    /(এগিয়ে\s*যাও|এগিয়ে\s*দাও|এগোও|আগে\s*যাও|সামনে\s*যাও|সামনে\s*টানো|egiye\s*jao|age\s*jao|samne\s*jao|forward|skip\s*ahead|fast\s*forward|seek\s*forward)/.test(
      normalized,
    )
  ) {
    const seconds = extractSeconds(normalized, 10);
    return {
      type: 'SEEK_FORWARD',
      rawText: trimmed,
      normalizedText: normalized,
      seconds,
      summaryBn: `ভিডিওটি ${toBengaliDigits(seconds)} সেকেন্ড এগিয়ে নেওয়া হবে।`,
      summaryEn: `Skipping forward ${seconds} seconds.`,
    };
  }

  if (
    /(পিছিয়ে\s*যাও|পিছিয়ে\s*দাও|পেছনে\s*যাও|পিছনে\s*যাও|পিছনে\s*টানো|পেছনে\s*টানো|pichiye\s*jao|pechone\s*jao|pichone\s*jao|rewind|seek\s*back|go\s*back\s*\d+|back\s*\d+\s*sec)/.test(
      normalized,
    )
  ) {
    const seconds = extractSeconds(normalized, 10);
    return {
      type: 'SEEK_BACKWARD',
      rawText: trimmed,
      normalizedText: normalized,
      seconds,
      summaryBn: `ভিডিওটি ${toBengaliDigits(seconds)} সেকেন্ড পিছিয়ে নেওয়া হবে।`,
      summaryEn: `Rewinding ${seconds} seconds.`,
    };
  }

  // 6. Playback Speed
  if (
    /(আস্তে\s*চালাও|আস্তে\s*করো|ধীরে\s*চালাও|ধীরে\s*করো|ধীরে\s*বাজাও|স্লো\s*করো|কম\s*গতি|aste\s*chalao|aste\s*koro|dhire\s*chalao|slow\s*koro|slow\s*down|slower|play\s*slow|slow\s*speed)/.test(
      normalized,
    )
  ) {
    return {
      type: 'SPEED_SLOWER',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ভিডিওর গতি কমানো হবে (০.৭৫×)।',
      summaryEn: 'Slowing playback speed (0.75x).',
    };
  }

  if (
    /(জোরে\s*চালাও|তাড়াতাড়ি\s*চালাও|দ্রুত\s*চালাও|ফাস্ট\s*করো|গতি\s*বাড়াও|jore\s*chalao|fast\s*koro|faster|speed\s*up|play\s*fast)/.test(
      normalized,
    )
  ) {
    return {
      type: 'SPEED_FASTER',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ভিডিওর গতি বাড়ানো হবে (১.২৫×)।',
      summaryEn: 'Increasing playback speed (1.25x).',
    };
  }

  if (/(স্বাভাবিক\s*গতি|নরমাল\s*স্পিড|নরমাল\s*করো|normal\s*speed|normal\s*koro|reset\s*speed)/.test(normalized)) {
    return {
      type: 'SPEED_NORMAL',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ভিডিও স্বাভাবিক গতিতে (১×) চলবে।',
      summaryEn: 'Resetting playback speed to normal (1x).',
    };
  }

  // 7. Volume controls
  if (/(আওয়াজ\s*বাড়াও|শব্দ\s*বাড়াও|ভলিউম\s*বাড়াও|সাউন্ড\s*বাড়াও|awaj\s*barao|sound\s*barao|volume\s*barao|volume\s*up|louder)/.test(normalized)) {
    return {
      type: 'VOLUME_UP',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'শব্দের মাত্রা বাড়ানো হবে।',
      summaryEn: 'Increasing volume.',
    };
  }

  if (/(আওয়াজ\s*কমাও|শব্দ\s*কমাও|ভলিউম\s*কমাও|সাউন্ড\s*কমাও|awaj\s*komao|sound\s*komao|volume\s*komao|volume\s*down|quieter)/.test(normalized)) {
    return {
      type: 'VOLUME_DOWN',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'শব্দের মাত্রা কমানো হবে।',
      summaryEn: 'Lowering volume.',
    };
  }

  if (/(নিঃশব্দ|আওয়াজ\s*বন্ধ|শব্দ\s*বন্ধ|সাউন্ড\s*বন্ধ|মিউট|chup\s*koro|sound\s*off|\bmute\b)/.test(normalized) && !/\bunmute\b/.test(normalized)) {
    return {
      type: 'MUTE',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'শব্দ নিঃশব্দ করা হবে।',
      summaryEn: 'Muting audio.',
    };
  }

  if (/(আওয়াজ\s*চালু|শব্দ\s*চালু|সাউন্ড\s*চালু|আনমিউট|sound\s*on|\bunmute\b)/.test(normalized)) {
    return {
      type: 'UNMUTE',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'শব্দ আবার চালু করা হবে।',
      summaryEn: 'Unmuting audio.',
    };
  }

  // 8. Pause / Stop playback
  if (
    /(ভিডিও\s*বন্ধ|ভিডিওটা\s*বন্ধ|ভিডিওটা\s*থামাও|ভিডিও\s*থামাও|থামিয়ে\s*দাও|একটু\s*থামো|থামাও|থামান|থামো|রোখো|পজ\s*করো|পজ\s*করুন|পস\s*করো|^পজ$|বন্ধ\s*করো|বন্ধ\s*করুন|pause\s*koro|bondho\s*koro|stop\s*koro|thamaw|thamo|\bpause\b|\bstop\s*video\b|^stop$)/.test(
      normalized,
    )
  ) {
    return {
      type: 'PAUSE',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ভিডিওটি থামানো হবে।',
      summaryEn: 'Pausing the video.',
    };
  }

  // 9. Resume playback (distinguished from playing a specific category or ordinal!)
  if (
    /(আবার\s*চালাও|আবার\s*চালু|আবার\s*শুরু|পুনরায়\s*চালাও|চালিয়ে\s*যাও|চালিয়ে\s*দাও|^প্লে\s*করো$|^চালু\s*করো$|^শুরু\s*করো$|abar\s*chalao|play\s*koro|chalu\s*koro|resume\s*koro|\bresume\b|\bplay\s*again\b|\bcontinue\b|^play$)/.test(
      normalized,
    )
  ) {
    return {
      type: 'RESUME',
      rawText: trimmed,
      normalizedText: normalized,
      summaryBn: 'ভিডিওটি আবার চালু করা হবে।',
      summaryEn: 'Resuming video playback.',
    };
  }

  // 10. Select video by ordinal ("প্রথম ভিডিওটা চালাও", "দ্বিতীয়টা", "first video ta chalao")
  const hasSelectionCue =
    /(ভিডিও|নম্বর|নং|চালাও|দেখাও|খোলো|play|open|select|watch|video|number|chalao|dekhao|প্রথম|দ্বিতীয়|দ্বিতিয়|তৃতীয়|তৃতিয়|চতুর্থ|পঞ্চম|ষষ্ঠ|prothom|ditiyo|tritiyo|choturtho|ponchom|first|second|third|fourth|fifth|sixth)/.test(
      normalized,
    );
  if (hasSelectionCue) {
    for (const ordinal of ORDINAL_PATTERNS) {
      if (ordinal.patterns.some((re) => re.test(normalized))) {
        return {
          type: 'SELECT_INDEX',
          rawText: trimmed,
          normalizedText: normalized,
          index: ordinal.index,
          summaryBn: `${toBengaliDigits(ordinal.index)} নম্বর ভিডিওটি চালানো হবে।`,
          summaryEn: `Playing video #${ordinal.index}.`,
        };
      }
    }
  }

  // 11. Specific video alias match first, then broad category search
  const directAlias = detectDirectVideoAlias(normalized);
  if (directAlias) {
    return {
      type: 'SEARCH',
      rawText: trimmed,
      normalizedText: normalized,
      category: directAlias.category,
      query: directAlias.query,
      summaryBn: `"${directAlias.query}" সম্পর্কিত ভিডিও খোঁজা হবে।`,
      summaryEn: `Searching for videos matching "${directAlias.query}".`,
    };
  }

  const detectedCategory = detectCategory(normalized);
  if (detectedCategory) {
    const cat = CATEGORY_MAP[detectedCategory];
    return {
      type: 'SEARCH',
      rawText: trimmed,
      normalizedText: normalized,
      category: detectedCategory,
      query: cat.labelBn,
      summaryBn: `"${cat.labelBn}" বিভাগের ভিডিও খোঁজা হবে।`,
      summaryEn: `Searching for "${cat.labelEn}" videos.`,
    };
  }

  // 12. Explicit search intent with a meaningful topic not in catalogue (so user sees real "No results" with recovery)
  const hasExplicitSearchVerb =
    /(দেখাও|দেখান|খুঁজে\s*দাও|খুজে\s*দাও|খোঁজো|চালাও|শোনাও|dekhao|chalao|khuje\s*dao|show|find|search|watch|play)/.test(
      normalized,
    );
  const cleanedTopic = stripSearchFillerWords(normalized);
  const vagueTokens = new Set([
    'হ্যালো',
    'নমস্কার',
    'কেমন আছো',
    'কেমন আছেন',
    'কিছু',
    'কিছু একটা',
    'একটা কিছু',
    'বলো',
    'কিছু একটা বলো',
    'হ্যালো কিছু একটা',
    'হ্যালো কিছু একটা বলো',
    'hello',
    'hi',
    'hey',
    'how are you',
    'something',
    'anything',
    'hmm',
    'umm',
    'test',
    'testing',
  ]);

  if (
    hasExplicitSearchVerb &&
    cleanedTopic.length >= 2 &&
    !vagueTokens.has(cleanedTopic) &&
    !vagueTokens.has(normalized)
  ) {
    return {
      type: 'SEARCH',
      rawText: trimmed,
      normalizedText: normalized,
      query: cleanedTopic,
      summaryBn: `"${cleanedTopic}" নিয়ে ভিডিও খোঁজা হবে।`,
      summaryEn: `Searching catalogue for "${cleanedTopic}".`,
    };
  }

  // 13. Unclear intent -> ask ONE short clarifying question, NEVER guess
  return {
    type: 'CLARIFY',
    rawText: trimmed,
    normalizedText: normalized,
    summaryBn: 'আমি নিশ্চিত নই আপনি কী দেখতে চান।',
    summaryEn: 'I am not sure what you would like to watch.',
    clarifyQuestionBn: 'আপনি কি বাংলা গল্প, রবীন্দ্রসঙ্গীত, নাকি রান্নার ভিডিও দেখতে চান?',
    clarifyQuestionEn: 'Would you like Bengali stories, Rabindra Sangeet, or cooking videos?',
  };
}
