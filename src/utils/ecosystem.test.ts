import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSON_CATEGORIES, LESSONS } from '../data/lessons';
import { META_PLATFORMS } from '../data/metaPlatforms';
import { generateAssistantReply } from './assistantEngine';
import {
  buildGoogleMapsUrl,
  buildGoogleSearchUrl,
  buildTelHref,
  buildWhatsAppUrl,
  buildYouTubeSearchUrl,
  isSafeExternalUrl,
  validatePhoneNumber,
} from './externalHandoffs';
import { parseVoiceIntent } from './intentParser';
import { searchLessons } from './lessonSearch';

test('Learn & Grow has all 11 categories and at least 2 genuine lessons with quizzes per category', () => {
  assert.equal(LESSON_CATEGORIES.length, 11);
  assert.ok(LESSONS.length >= 24, `Expected >=24 lessons, got ${LESSONS.length}`);

  for (const cat of LESSON_CATEGORIES) {
    const items = LESSONS.filter((l) => l.categoryId === cat.id);
    assert.ok(items.length >= 2, `Category ${cat.id} should have at least 2 lessons`);
  }

  for (const lesson of LESSONS) {
    assert.ok(lesson.titleBn.length > 5);
    assert.ok(lesson.titleEn.length > 5);
    assert.ok(lesson.contentBn.length >= 2);
    assert.ok(lesson.simpleSummaryBn.length > 10);
    assert.ok(lesson.quiz.length >= 3, `Lesson ${lesson.id} should have >=3 quiz questions`);
    for (const q of lesson.quiz) {
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.optionsBn.length);
      assert.equal(q.optionsBn.length, q.optionsEn.length);
    }
    for (const src of lesson.sources) {
      assert.equal(isSafeExternalUrl(src.url), true, `Unsafe URL in ${lesson.id}: ${src.url}`);
    }
  }
});

test('Meta Connect Centre lists all 7 platforms with accurate non-fake connection statuses', () => {
  const ids = META_PLATFORMS.map((p) => p.id);
  for (const expected of [
    'whatsapp',
    'whatsapp_business',
    'facebook',
    'facebook_pages',
    'instagram',
    'instagram_professional',
    'messenger',
  ]) {
    assert.ok(ids.includes(expected as (typeof ids)[number]), `Missing Meta platform ${expected}`);
  }
  // Never claim an account is connected without an actual OAuth flow
  for (const platform of META_PLATFORMS) {
    assert.notEqual(platform.status, 'connected_api');
    assert.equal(isSafeExternalUrl(platform.externalUrl), true);
  }
});

test('searchLessons matches Bengali, Banglish, and English queries accurately', () => {
  assert.ok(searchLessons({ query: 'সাইবার প্রতারণা' }).some((l) => l.categoryId === 'scam_awareness'));
  assert.ok(searchLessons({ query: 'OTP fraud' }).some((l) => l.id === 'scam-upi-otp-kyc'));
  assert.ok(searchLessons({ query: 'ইউটিউব শেখাও' }).some((l) => l.categoryId === 'youtube_mastery'));
  assert.ok(searchLessons({ query: 'ইনস্টাগ্রাম' }).some((l) => l.categoryId === 'instagram_mastery'));
  assert.ok(searchLessons({ query: 'এআই শেখাও' }).some((l) => l.categoryId === 'learn_ai'));
  assert.ok(searchLessons({ query: 'টাকা সঞ্চয়' }).some((l) => l.categoryId === 'money_finance'));
  assert.ok(searchLessons({ query: 'হোয়াটসঅ্যাপ বিজনেস' }).some((l) => l.id === 'meta-whatsapp-business-mastery'));
  assert.ok(searchLessons({ query: 'ডিজিটাল অ্যারেস্ট' }).some((l) => l.id === 'scam-digital-arrest-jobs'));
});

test('phone validation, WhatsApp wa.me encoding, tel: allowlisting, and URL safety block invalid inputs', () => {
  const validIn = validatePhoneNumber('9876543210');
  assert.equal(validIn.valid, true);
  assert.equal(validIn.e164Digits, '919876543210');

  const validIntl = validatePhoneNumber('+91 98765 43210');
  assert.equal(validIntl.valid, true);
  assert.equal(validIntl.e164Digits, '919876543210');

  assert.equal(validatePhoneNumber('').valid, false);
  assert.equal(validatePhoneNumber('12345').valid, false);
  assert.equal(validatePhoneNumber('abc9876543210').valid, false);
  assert.equal(validatePhoneNumber('0000000000').valid, false);
  assert.equal(validatePhoneNumber('1234567890').valid, false); // Indian mobile starts 6-9

  const waWithPhone = buildWhatsAppUrl('নমস্কার! ভিডিও দেখুন', '919876543210');
  assert.ok(waWithPhone.startsWith('https://wa.me/919876543210?text='));
  assert.ok(waWithPhone.includes(encodeURIComponent('নমস্কার! ভিডিও দেখুন')));

  const waNoPhone = buildWhatsAppUrl('Hello from Sanjog');
  assert.equal(waNoPhone, 'https://wa.me/?text=Hello%20from%20Sanjog');

  assert.equal(buildTelHref('1930'), 'tel:1930');
  assert.equal(buildTelHref('112'), 'tel:112');
  assert.equal(buildTelHref('9876543210'), 'tel:+919876543210');
  assert.equal(buildTelHref('javascript:alert(1)'), null);

  assert.equal(isSafeExternalUrl('https://cybercrime.gov.in/'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.ok(buildYouTubeSearchUrl('রবীন্দ্রসঙ্গীত').startsWith('https://www.youtube.com/results?search_query='));
  assert.ok(buildGoogleSearchUrl('UPI safety').startsWith('https://www.google.com/search?q='));
  assert.ok(buildGoogleMapsUrl('Hospital', 'Kolkata').startsWith('https://www.google.com/maps/search/?api=1&query='));
});

test('expanded voice intent parser handles Learn & Grow, Meta WhatsApp, Safety, and Lesson commands', () => {
  assert.equal(parseVoiceIntent('এই ভিডিওটা হোয়াটসঅ্যাপে পাঠাও।').type, 'WHATSAPP_SHARE');
  assert.equal(parseVoiceIntent('আমার পরিবারের কাউকে সাহায্যের মেসেজ পাঠাতে চাই।').type, 'TRUSTED_HELP_MESSAGE');
  assert.equal(parseVoiceIntent('আমাকে অনলাইন প্রতারণা থেকে বাঁচতে শেখাও।').type, 'LEARN_TOPIC');
  assert.equal(parseVoiceIntent('আমাকে অনলাইন প্রতারণা থেকে বাঁচতে শেখাও।').lessonCategory, 'scam_awareness');
  assert.equal(parseVoiceIntent('আমি AI শিখতে চাই।').lessonCategory, 'learn_ai');
  assert.equal(parseVoiceIntent('আমাকে Instagram শেখাও।').lessonCategory, 'instagram_mastery');
  assert.equal(parseVoiceIntent('আমাকে টাকা সঞ্চয় করতে শেখাও।').lessonCategory, 'money_finance');
  assert.equal(parseVoiceIntent('আমার সঙ্গে অনলাইন প্রতারণা হয়েছে।').type, 'SCAM_EMERGENCY');
  assert.equal(parseVoiceIntent('আমার সাহায্য দরকার।').type, 'OPEN_SAFETY');
  assert.equal(parseVoiceIntent('আরও সহজ করে বোঝাও।', { currentView: 'lesson' }).type, 'LESSON_SIMPLER');
  assert.equal(parseVoiceIntent('আমাকে প্রশ্ন করো।', { currentView: 'lesson' }).type, 'LESSON_QUIZ');
});

test('local Sanjog Assistant prioritizes 1930/cybercrime on active scams and includes finance disclaimer', () => {
  const otpReply = generateAssistantReply('কেউ ফোন করে OTP চাইছে। কী করব?');
  assert.equal(otpReply.isUrgentSafety, true);
  assert.ok(otpReply.textBn.includes('১৯৩০'));
  assert.ok(otpReply.textBn.includes('cybercrime.gov.in'));

  const policeReply = generateAssistantReply('আমাকে ভিডিও কলে পুলিশ বলে টাকা চাইছে।');
  assert.equal(policeReply.isUrgentSafety, true);
  assert.ok(policeReply.textBn.includes('ডিজিটাল অ্যারেস্ট'));

  const financeReply = generateAssistantReply('কোন শেয়ারে টাকা বিনিয়োগ করব?');
  assert.ok(financeReply.textBn.includes('পরামর্শ দিই না'));

  const aiReply = generateAssistantReply('আমি AI শিখতে চাই।');
  assert.ok(aiReply.actions?.some((a) => a.target === 'ai-basics-prompts'));
});
