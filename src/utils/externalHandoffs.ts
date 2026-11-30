import type { LanguageMode, LessonItem, VideoItem } from '../types/sanjog';

export interface PhoneValidationResult {
  valid: boolean;
  e164Digits?: string;
  displayPhone?: string;
  errorBn?: string;
  errorEn?: string;
}

const VERIFIED_INDIAN_HELPLINES = new Set(['1930', '112']);

/**
 * Validate phone numbers strictly before generating wa.me or tel: handoff links.
 * Never invents numbers. Accepts:
 *  - Indian 10-digit mobile numbers starting with 6-9 (explicitly normalized to +91)
 *  - International E.164 numbers with + or country code (10 to 15 digits total)
 */
export function validatePhoneNumber(input: string): PhoneValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      errorBn: 'অনুগ্রহ করে একটি বৈধ ফোন নম্বর লিখুন।',
      errorEn: 'Please enter a valid phone number.',
    };
  }

  // Reject alphabets or unsafe characters (allow digits, spaces, +, -, parentheses)
  if (/[^0-9+\s()-]/.test(trimmed)) {
    return {
      valid: false,
      errorBn: 'ফোন নম্বরে শুধু সংখ্যা এবং প্রয়োজনে "+" চিহ্ন ব্যবহার করুন।',
      errorEn: 'Phone numbers may contain only digits, spaces, hyphens, and an optional leading "+".',
    };
  }

  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');

  // Reject obviously repeated dummy digits like 0000000000
  if (/^(\d)\1{7,}$/.test(digits)) {
    return {
      valid: false,
      errorBn: 'এটি সঠিক ফোন নম্বর নয়। অনুগ্রহ করে আসল মোবাইল নম্বর লিখুন।',
      errorEn: 'This does not look like a valid phone number. Please enter a real mobile number.',
    };
  }

  // Case 1: Local 10-digit Indian mobile number (starts with 6, 7, 8, or 9)
  if (!hasPlus && digits.length === 10) {
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return {
        valid: false,
        errorBn: '১০ সংখ্যার ভারতীয় মোবাইল নম্বর ৬, ৭, ৮ বা ৯ দিয়ে শুরু হতে হবে (অথবা দেশের কোড সহ "+..." লিখুন)।',
        errorEn: 'A 10-digit Indian mobile number must start with 6, 7, 8, or 9 (or include a country code like +91).',
      };
    }
    const e164 = `91${digits}`;
    return {
      valid: true,
      e164Digits: e164,
      displayPhone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
    };
  }

  // Case 2: Leading 0 + 10-digit Indian mobile (e.g. 09876543210)
  if (!hasPlus && digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) {
    const local = digits.slice(1);
    const e164 = `91${local}`;
    return {
      valid: true,
      e164Digits: e164,
      displayPhone: `+91 ${local.slice(0, 5)} ${local.slice(5)}`,
    };
  }

  // Case 3: International number with country code (10–15 digits, cannot start with 0)
  if (digits.length >= 10 && digits.length <= 15 && !digits.startsWith('0')) {
    const display =
      digits.startsWith('91') && digits.length === 12
        ? `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`
        : `+${digits}`;
    return {
      valid: true,
      e164Digits: digits,
      displayPhone: display,
    };
  }

  return {
    valid: false,
    errorBn: 'ফোন নম্বরটি অসম্পূর্ণ বা ভুল। ১০ সংখ্যার ভারতীয় মোবাইল নম্বর অথবা "+৯১..." ফরম্যাটে লিখুন।',
    errorEn: 'Phone number length is invalid. Enter a 10-digit Indian mobile number or international format (e.g., +91 98765 43210).',
  };
}

/**
 * Strictly validate outbound URLs to block javascript:, data:, vbscript:, etc.
 */
export function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('tel:')) {
    const target = trimmed.slice(4);
    return VERIFIED_INDIAN_HELPLINES.has(target) || /^\+\d{10,15}$/.test(target);
  }
  if (trimmed.startsWith('sms:')) {
    const bodyPart = trimmed.slice(4);
    return !/[<>]/.test(bodyPart) && !/javascript:/i.test(bodyPart);
  }
  if (trimmed.startsWith('mailto:')) {
    const mailPart = trimmed.slice(7);
    return !/[<>]/.test(mailPart) && !/javascript:/i.test(mailPart);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Official WhatsApp Click-to-Chat URL pattern:
 * https://wa.me/<international-number>?text=<url-encoded-message>
 * or https://wa.me/?text=<url-encoded-message> when user will pick recipient inside WhatsApp.
 */
export function buildWhatsAppUrl(message: string, e164Digits?: string): string {
  const cleanedMessage = message.trim();
  const encoded = encodeURIComponent(cleanedMessage);
  if (e164Digits) {
    const safeDigits = e164Digits.replace(/\D/g, '');
    if (safeDigits.length >= 10 && safeDigits.length <= 15 && !safeDigits.startsWith('0')) {
      return `https://wa.me/${safeDigits}?text=${encoded}`;
    }
  }
  return `https://wa.me/?text=${encoded}`;
}

/**
 * Safe sms: draft handoff builder (never auto-sends; opens device SMS composer).
 */
export function buildSmsHref(message: string, e164Digits?: string): string {
  const encoded = encodeURIComponent(message.trim());
  if (e164Digits) {
    const safeDigits = e164Digits.replace(/\D/g, '');
    if (safeDigits.length >= 10 && safeDigits.length <= 15 && !safeDigits.startsWith('0')) {
      return `sms:+${safeDigits}?body=${encoded}`;
    }
  }
  return `sms:?body=${encoded}`;
}

/**
 * Safe mailto: draft handoff builder (never auto-sends; opens default mail app).
 */
export function buildMailtoHref(subject: string, body: string, recipientEmail?: string): string {
  const cleanEmail =
    recipientEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(recipientEmail.trim())
      ? recipientEmail.trim()
      : '';
  const params = new URLSearchParams();
  if (subject.trim()) params.set('subject', subject.trim());
  if (body.trim()) params.set('body', body.trim());
  const qs = params.toString();
  return `mailto:${cleanEmail}${qs ? `?${qs}` : ''}`;
}

/**
 * Safe tel: handoff builder for verified Indian helplines (1930, 112) or validated E.164 numbers.
 */
export function buildTelHref(phoneOrHelpline: string): string | null {
  const trimmed = phoneOrHelpline.trim();
  if (VERIFIED_INDIAN_HELPLINES.has(trimmed)) {
    return `tel:${trimmed}`;
  }
  const result = validatePhoneNumber(trimmed);
  if (!result.valid || !result.e164Digits) {
    return null;
  }
  return `tel:+${result.e164Digits}`;
}

export function buildYouTubeSearchUrl(query: string): string {
  const cleaned = query.trim() || 'Bengali educational videos';
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(cleaned)}`;
}

export function buildGoogleSearchUrl(query: string): string {
  const cleaned = query.trim() || 'Digital safety India';
  return `https://www.google.com/search?q=${encodeURIComponent(cleaned)}`;
}

export function buildGoogleMapsUrl(placeQuery: string, locationText?: string): string {
  const parts = [placeQuery.trim(), locationText?.trim()].filter(Boolean).join(' near ');
  const finalQuery = parts || 'Hospital near me';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(finalQuery)}`;
}

export function buildGoogleTranslateUrl(text: string, targetLang: 'bn' | 'en' = 'bn'): string {
  const cleaned = text.trim();
  return `https://translate.google.com/?sl=auto&tl=${targetLang}&text=${encodeURIComponent(cleaned)}&op=translate`;
}

export function getAppBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://localhost:3000';
}

export function buildVideoShareMessage(video: VideoItem, language: LanguageMode): {
  text: string;
  url: string;
} {
  const url = `${getAppBaseUrl()}/?video=${encodeURIComponent(video.id)}`;
  const text =
    language === 'bn'
      ? `সংযোগ (Sanjog) থেকে একটি সুন্দর বাংলা ভিডিও শেয়ার করছি:\n"${video.bengaliTitle}"\nদেখতে নিচের লিংকে চাপুন:\n${url}`
      : `Sharing a Bengali video from Sanjog:\n"${video.englishTitle}"\nWatch here:\n${url}`;
  return { text, url };
}

export function buildLessonShareMessage(lesson: LessonItem, language: LanguageMode): {
  text: string;
  url: string;
} {
  const url = `${getAppBaseUrl()}/?lesson=${encodeURIComponent(lesson.id)}`;
  const text =
    language === 'bn'
      ? `সংযোগ (Sanjog) থেকে একটি দরকারি ডিজিটাল শিক্ষার পাঠ শেয়ার করছি:\n"${lesson.titleBn}"\nসহজ বাংলায় পড়তে ও শুনতে দেখুন:\n${url}`
      : `Sharing a helpful digital learning lesson from Sanjog:\n"${lesson.titleEn}"\nRead and listen here:\n${url}`;
  return { text, url };
}

export function buildScamGuideShareMessage(language: LanguageMode): {
  text: string;
  url: string;
} {
  const url = 'https://cybercrime.gov.in/';
  const text =
    language === 'bn'
      ? `অনলাইন প্রতারণা থেকে সাবধান থাকুন:\n• কখনো কাউকে OTP, UPI PIN, ATM PIN বা পাসওয়ার্ড দেবেন না।\n• ফোনে বা ভিডিও কলে পুলিশ/ব্যাংক পরিচয়ে টাকা চাইলে বিশ্বাস করবেন না।\n• আর্থিক সাইবার প্রতারণা হলে দ্রুত ১৯৩০ নম্বরে ফোন করুন অথবা সরকারি পোর্টাল ${url} এ অভিযোগ করুন।`
      : `Stay safe from online scams:\n• Never share OTP, UPI PIN, ATM PIN, or passwords with anyone.\n• Do not transfer money under pressure from fake police or bank calls.\n• For financial cyber fraud in India, call 1930 quickly or report at ${url}`;
  return { text, url };
}

export function buildTrustedHelpMessage(contactName: string | undefined, language: LanguageMode): string {
  if (language === 'bn') {
    const greeting = contactName ? `${contactName}, ` : '';
    return `${greeting}আমার একটু সাহায্যের প্রয়োজন আছে। সময় পেলে অনুগ্রহ করে আমাকে ফোন করবেন বা কথা বলবেন।`;
  }
  const greeting = contactName ? `Hi ${contactName}, ` : '';
  return `${greeting}I need a little help with something today. Please call or message me when you get a moment.`;
}
