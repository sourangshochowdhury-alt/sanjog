import type { AssistantMessage } from '../types/sanjog';
import { normalizeUtterance } from './intentParser';

/**
 * Deterministic Local Sanjog Assistant (সঞ্জোগ সহায়ক).
 * Works 100% locally and offline without requiring external AI API keys.
 * Prioritises official cybercrime / emergency guidance on active fraud signals,
 * never asks for OTPs/PINs/passwords, and clearly separates official info from general guidance.
 */
export function generateAssistantReply(rawInput: string): AssistantMessage {
  const id = `asst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const norm = normalizeUtterance(rawInput);

  // 1. Active Scam / OTP / Fake Police / Lost Money -> IMMEDIATE Official Safety Priority
  if (
    /(otp|ওটিপি|পুলিশ|ডিজিটাল\s*অ্যারেস্ট|digital\s*arrest|প্রতারণা\s*হয়েছে|ঠকে\s*গেছি|টাকা\s*কেটে|টাকা\s*চাইছে|scammed|fraud\s*happened|cybercrime|সাইবার\s*অপরাধ|১৯৩০|1930)/.test(
      norm,
    )
  ) {
    const isOtp = /(otp|ওটিপি|পিন|pin)/.test(norm);
    const isPolice = /(পুলিশ|ডিজিটাল\s*অ্যারেস্ট|digital\s*arrest|ভিডিও\s*কল)/.test(norm);

    const textBn = isOtp
      ? 'আপনার OTP, UPI PIN বা পাসওয়ার্ড কখনো কাউকে দেবেন না। ফোনটি এখনই কেটে দিন এবং ব্যাংকের অফিসিয়াল অ্যাপ বা শাখায় যাচাই করুন। যদি টাকা কেটে গিয়ে থাকে, দ্রুত সরকারি সাইবার হেল্পলাইন ১৯৩০-এ ফোন করুন এবং cybercrime.gov.in-এ অভিযোগ জানান।'
      : isPolice
        ? 'এটি প্রতারণার স্পষ্ট লক্ষণ—ভারতে ভিডিও কলে "ডিজিটাল অ্যারেস্ট" বলে কিছু নেই। আতঙ্কিত হয়ে টাকা পাঠাবেন না। কলটি কেটে পরিবারের সাথে কথা বলুন এবং প্রয়োজনে ১৯৩০ বা cybercrime.gov.in-এ জানান।'
        : 'শান্ত থাকুন—এখনই কোনো নতুন OTP, PIN বা টাকা পাঠাবেন না। ভারতে আর্থিক সাইবার প্রতারণার জন্য দ্রুত সরকারি হেল্পলাইন ১৯৩০ নম্বরে ফোন করুন, আপনার ব্যাংকের কার্ড/UPI বন্ধ করুন এবং https://cybercrime.gov.in/ পোর্টালে অভিযোগ করুন। মনে রাখবেন: সংযোগ নিজে অভিযোগ দায়ের করে না এবং টাকা ফেরতের নিশ্চয়তা দেয় না।';

    const textEn = isOtp
      ? 'Never share your OTP, UPI PIN, or password with anyone. Hang up immediately and verify via your official bank app or branch. If money was debited, call India’s official helpline 1930 quickly and report at cybercrime.gov.in.'
      : isPolice
        ? 'This is a known scam tactic—"digital arrest" over video call does not exist in India. Do not transfer money. Hang up, speak with family, and report via 1930 or cybercrime.gov.in.'
        : 'Stay calm and stop all transfers—never share OTPs, PINs, or passwords. For financial cyber fraud in India, call 1930 quickly, freeze your card/UPI with your bank, and report at https://cybercrime.gov.in/. Sanjog does not file reports on your behalf or guarantee fund recovery.';

    return {
      id,
      role: 'assistant',
      textBn,
      textEn,
      badgeBn: 'অফিশিয়াল জরুরি নিরাপত্তা নির্দেশিকা',
      badgeEn: 'Official Safety Guidance',
      isUrgentSafety: true,
      actions: [
        {
          labelBn: '১৯৩০-এ কল নিশ্চিত করুন',
          labelEn: 'Confirm Call to 1930',
          kind: 'call_helpline',
          target: '1930',
        },
        {
          labelBn: 'সাহায্য ও নিরাপত্তা হাব খুলুন',
          labelEn: 'Open Help & Safety Hub',
          kind: 'open_safety',
          target: 'safety',
        },
        {
          labelBn: 'প্রতারণা সচেতনতা পাঠ পড়ুন',
          labelEn: 'Read Scam Awareness Lesson',
          kind: 'open_lesson',
          target: 'scam-upi-otp-kyc',
        },
      ],
    };
  }

  // 2. Physical Emergency
  if (/(জরুরি\s*সাহায্য|emergency|১১২|112|অ্যাম্বুলেন্স|হাসপাতাল|বিপদে)/.test(norm)) {
    return {
      id,
      role: 'assistant',
      textBn:
        'জরুরি শারীরিক বা পুলিশ সহায়তার জন্য ভারতের জাতীয় জরুরি নম্বর ১১২ ব্যবহার করুন। সংযোগ সরাসরি জরুরি পরিষেবা পাঠায় না—কল করার আগে নিশ্চিতকরণ পর্দায় নম্বর দেখে তবেই কল করুন।',
      textEn:
        'For urgent physical, police, or ambulance emergencies in India, use the official national emergency number 112. Sanjog does not dispatch emergency services—please confirm the call directly on your device.',
      badgeBn: 'জরুরি সহায়তা তথ্য',
      badgeEn: 'Emergency Information',
      isUrgentSafety: true,
      actions: [
        {
          labelBn: '১১২ কল নিশ্চিত করুন',
          labelEn: 'Confirm Call to 112',
          kind: 'call_helpline',
          target: '112',
        },
        {
          labelBn: 'সাহায্য ও নিরাপত্তা খুলুন',
          labelEn: 'Open Help & Safety',
          kind: 'open_safety',
          target: 'safety',
        },
      ],
    };
  }

  // 3. WhatsApp / Meta / Trusted Circle / Sharing
  if (
    /(হোয়াটসঅ্যাপ|whatsapp|ফেসবুক|facebook|মেসেঞ্জার|messenger|মেটা|meta|আপনজন|পরিবার|শেয়ার\s*(কর|পাঠা|লিংক|ভিডিও|পাঠ))/.test(
      norm,
    )
  ) {
    return {
      id,
      role: 'assistant',
      textBn:
        'আপনি "সামাজিক যোগাযোগ (Meta Connect)" অংশ থেকে নিরাপদে হোয়াটসঅ্যাপে ভিডিও বা পাঠ শেয়ার করতে পারেন, "আমার আপনজন" তালিকায় পরিবারের নম্বর যোগ করতে পারেন এবং হোয়াটসঅ্যাপ বিজনেস, ফেসবুক ও মেসেঞ্জারের বাংলা পাঠ শিখতে পারেন।',
      textEn:
        'In Meta Connect (সামাজিক যোগাযোগ), you can prepare WhatsApp share links with explicit confirmation, add session-only Trusted Circle contacts, and read Bengali mastery lessons for WhatsApp Business, Facebook, and Messenger.',
      badgeBn: 'সামাজিক যোগাযোগ নির্দেশিকা',
      badgeEn: 'Meta Connect Guide',
      actions: [
        {
          labelBn: 'সামাজিক যোগাযোগ (Meta Connect) খুলুন',
          labelEn: 'Open Meta Connect',
          kind: 'open_meta',
          target: 'meta',
        },
        {
          labelBn: 'হোয়াটসঅ্যাপ বিজনেস পাঠ পড়ুন',
          labelEn: 'Read WhatsApp Business Lesson',
          kind: 'open_lesson',
          target: 'meta-whatsapp-business-mastery',
        },
      ],
    };
  }

  // 4. Finance / Money / Investment advice guardrail
  if (/(টাকা|সঞ্চয়|বাজেট|বিনিয়োগ|শেয়ার|মিউচুয়াল|লোন|emi|finance|money|saving|invest|stock|rbi|sebi)/.test(norm)) {
    return {
      id,
      role: 'assistant',
      textBn:
        'আমি ব্যক্তিগত বিনিয়োগ বা শেয়ার কেনার পরামর্শ দিই না—তবে সহজ বাংলায় মাসিক বাজেট, জরুরি সঞ্চয়, নমিনি এবং RBI ও SEBI-এর নির্ভরযোগ্য আর্থিক শিক্ষার পাঠ আপনাকে দেখাতে পারি।',
      textEn:
        'I cannot provide personalised financial or stock recommendations, as this is for general education only. I can open our Bengali financial literacy lessons with official RBI and SEBI resources on budgeting, emergency funds, and avoiding investment scams.',
      badgeBn: 'সাধারণ আর্থিক শিক্ষা (পরামর্শ নয়)',
      badgeEn: 'Financial Education Only',
      actions: [
        {
          labelBn: 'বাজেট ও সঞ্চয় পাঠ পড়ুন',
          labelEn: 'Read Budgeting & Saving Lesson',
          kind: 'open_lesson',
          target: 'fin-budget-saving',
        },
        {
          labelBn: 'সঞ্চয় বনাম বিনিয়োগ পাঠ',
          labelEn: 'Read Saving vs Investing',
          kind: 'open_lesson',
          target: 'fin-investing-credit-safety',
        },
      ],
    };
  }

  // 5. Learn AI
  if (/(^|\s)(ai|এআই|কৃত্রিম\s*বুদ্ধিমত্তা|প্রম্পট|prompt|chatgpt|gemini|ডিপফেক|deepfake)(\s|$)/.test(norm)) {
    return {
      id,
      role: 'assistant',
      textBn:
        'চমৎকার! আমরা একদম শুরু থেকে শিখব। প্রথমে জানব AI কী, কীভাবে সহজ বাংলায় পরিষ্কার প্রশ্ন (Prompt) লিখতে হয় এবং কীভাবে AI-এর উত্তর যাচাই ও গোপনীয়তা রক্ষা করতে হয়।',
      textEn:
        'Wonderful! Let us start from the basics: what AI is, how to write clear Bengali or English prompts, and how to fact-check answers and stay safe from deepfakes.',
      badgeBn: 'এআই শিক্ষা সহায়ক',
      badgeEn: 'Learn AI Guide',
      actions: [
        {
          labelBn: 'এআই ও প্রম্পট পাঠ শুরু করুন',
          labelEn: 'Start Learn AI Lesson',
          kind: 'open_lesson',
          target: 'ai-basics-prompts',
        },
        {
          labelBn: 'এআই নিরাপত্তা ও ডিপফেক পাঠ',
          labelEn: 'AI Safety & Deepfakes',
          kind: 'open_lesson',
          target: 'ai-safety-factcheck',
        },
      ],
    };
  }

  // 6. YouTube or Instagram
  if (/(ইউটিউব|youtube|\byt\b)/.test(norm)) {
    return {
      id,
      role: 'assistant',
      textBn:
        'ইউটিউবে নিরাপদে ভিডিও খোঁজা, সাবটাইটেল চালু করা এবং নিজের চ্যানেল শুরু করার জন্য দুটি সহজ বাংলা পাঠ আছে। নিচে চাপ দিয়ে এখনই পড়তে বা শুনতে পারেন।',
      textEn:
        'We have two beginner-friendly YouTube lessons covering safe viewing, captions, speed controls, and starting a channel responsibly.',
      badgeBn: 'ইউটিউব শিক্ষা',
      badgeEn: 'YouTube Mastery',
      actions: [
        {
          labelBn: 'ইউটিউব দর্শক গাইড',
          labelEn: 'YouTube Viewer Guide',
          kind: 'open_lesson',
          target: 'yt-viewer-safety',
        },
        {
          labelBn: 'নিজের চ্যানেল তৈরি শিখুন',
          labelEn: 'Start a YouTube Channel',
          kind: 'open_lesson',
          target: 'yt-creator-basics',
        },
      ],
    };
  }

  if (/(ইনস্টাগ্রাম|instagram|রিলস|reels|insta)/.test(norm)) {
    return {
      id,
      role: 'assistant',
      textBn:
        'ইনস্টাগ্রাম প্রাইভেসি, ব্লক/রিপোর্ট, এবং রিলস তৈরির দুটি সহজ বাংলা পাঠ প্রস্তুত আছে। কোনো ইনস্টাগ্রাম পাসওয়ার্ড ছাড়াই আপনি সব শিখতে পারবেন।',
      textEn:
        'Our two Instagram lessons cover Private Accounts, blocking/reporting scams, and creating captioned Reels—completely independently without needing your Instagram login.',
      badgeBn: 'ইনস্টাগ্রাম শিক্ষা',
      badgeEn: 'Instagram Mastery',
      actions: [
        {
          labelBn: 'ইনস্টাগ্রাম নিরাপত্তা পাঠ',
          labelEn: 'Instagram Privacy & Safety',
          kind: 'open_lesson',
          target: 'ig-everyday-safety',
        },
        {
          labelBn: 'রিলস ও ক্রিয়েটর শিক্ষা',
          labelEn: 'Reels & Creator Basics',
          kind: 'open_lesson',
          target: 'ig-reels-creator',
        },
      ],
    };
  }

  // 7. Online Business
  if (/(ব্যবসা|business|বিক্রি|দোকান|প্যাকিং|লাভ|startup)/.test(norm)) {
    return {
      id,
      role: 'assistant',
      textBn:
        'ছোট অনলাইন ব্যবসা শুরু করা, খরচ ও লাভের সহজ হিসাব এবং হোয়াটসঅ্যাপ বিজনেস ক্যাটালগ তৈরির বাস্তব বাংলা পাঠ আমাদের কাছে আছে।',
      textEn:
        'Explore our practical lessons on starting a local small business, calculating cost and gross profit, taking daylight product photos, and setting up WhatsApp Business.',
      badgeBn: 'অনলাইন ব্যবসা শিক্ষা',
      badgeEn: 'Online Business Guide',
      actions: [
        {
          labelBn: 'ব্যবসা ও দাম-লাভের হিসাব',
          labelEn: 'Business & Pricing Lesson',
          kind: 'open_lesson',
          target: 'biz-start-pricing',
        },
        {
          labelBn: 'হোয়াটসঅ্যাপ বিজনেস পাঠ',
          labelEn: 'WhatsApp Business Lesson',
          kind: 'open_lesson',
          target: 'meta-whatsapp-business-mastery',
        },
      ],
    };
  }

  // 8. How to watch / use Sanjog / confused
  if (/(বুঝতে\s*পারছি\s*না|কীভাবে|কিভাবে|ভিডিও\s*চালাব|সাহায্য|help|how\s*to|confused|wispr|ডিক্টেশন)/.test(norm)) {
    return {
      id,
      role: 'assistant',
      textBn:
        'কোনো সমস্যা নেই! ভিডিও দেখতে "কথা বলুন" চেপে বাংলা গল্প বা রবীন্দ্রসঙ্গীতের মতো নাম বলুন, অথবা নিচের যেকোনো বোতামে চাপ দিন। আপনি চাইলে কীবোর্ডের ভয়েস টাইপিং বা Wispr Flow দিয়েও টেক্সট বক্সে লিখতে পারেন।',
      textEn:
        'No problem at all! Press "Speak Now" and say a topic like Bengali stories or Rabindra Sangeet, type in the text box (compatible with Wispr Flow and device voice typing), or tap one of the quick buttons below.',
      badgeBn: 'সঞ্জোগ ব্যবহার সহায়তা',
      badgeEn: 'Sanjog Companion Help',
      actions: [
        {
          labelBn: 'বাংলা গল্প দেখুন',
          labelEn: 'Browse Bengali Stories',
          kind: 'search_videos',
          target: 'bengali_stories',
        },
        {
          labelBn: 'শিখুন ও এগিয়ে চলুন খুলুন',
          labelEn: 'Open Learn & Grow',
          kind: 'open_learn_category',
          target: 'all',
        },
        {
          labelBn: 'সাহায্য ও নিরাপত্তা',
          labelEn: 'Help & Safety Hub',
          kind: 'open_safety',
          target: 'safety',
        },
      ],
    };
  }

  // 9. Calm default response with helpful next actions
  return {
    id,
    role: 'assistant',
    textBn:
      'আমি সঞ্জোগ সহায়ক—স্থানীয়ভাবে (অফলাইনেও) কাজ করি। আপনি আমাকে ভিডিও খোঁজা, অনলাইন প্রতারণা থেকে বাঁচা, ইউটিউব, ইনস্টাগ্রাম, হোয়াটসঅ্যাপ বিজনেস, AI শেখা বা টাকা সঞ্চয় নিয়ে প্রশ্ন করতে পারেন।',
    textEn:
      'I am Sanjog Assistant (working locally, even offline). Ask me how to watch videos, avoid online scams, learn YouTube, Instagram, WhatsApp Business, AI, budgeting, or reach emergency safety resources.',
    badgeBn: 'স্থানীয় সঞ্জোগ সহায়ক',
    badgeEn: 'Local Sanjog Assistant',
    actions: [
      {
        labelBn: 'ভিডিও দেখুন',
        labelEn: 'Watch Videos',
        kind: 'open_watch',
        target: 'watch',
      },
      {
        labelBn: 'শিখুন ও এগিয়ে চলুন',
        labelEn: 'Learn & Grow',
        kind: 'open_learn_category',
        target: 'all',
      },
      {
        labelBn: 'সামাজিক যোগাযোগ (Meta)',
        labelEn: 'Meta Connect',
        kind: 'open_meta',
        target: 'meta',
      },
      {
        labelBn: 'সাহায্য ও নিরাপত্তা',
        labelEn: 'Help & Safety',
        kind: 'open_safety',
        target: 'safety',
      },
    ],
  };
}
