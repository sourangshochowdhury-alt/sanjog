import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import { VIDEOS } from '../data/videos';
import type { CategoryId, ParsedIntent, ViewMode } from '../types/sanjog';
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
