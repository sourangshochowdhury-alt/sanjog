import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUtterance, parseVoiceIntent } from './intentParser';
import { buildWebVttContent, findActiveCaptionCue, formatTime, toBengaliDigits } from './webvtt';

test('normalizes Bengali decomposed nukta characters and Bengali digits accurately', () => {
  assert.equal(normalizeUtterance('দশ সেকেন্ড এগি\u09AF\u09BCে যাও!'), 'দশ সেকেন্ড এগিয়ে যাও');
  assert.equal(normalizeUtterance('তা\u09A1\u09BCাতা\u09A1\u09BCি চালাও'), 'তাড়াতাড়ি চালাও');
  assert.equal(normalizeUtterance('১৫ সেকেন্ড এগিয়ে যাও'), '15 সেকেন্ড এগিয়ে যাও');
});

test('recognizes Bengali, mixed Banglish, and English search utterances deterministically', () => {
  const story = parseVoiceIntent('একটা বাংলা গল্প দেখাও');
  assert.equal(story.type, 'SEARCH');
  assert.equal(story.category, 'bengali_stories');

  const tagore = parseVoiceIntent('রবীন্দ্রসঙ্গীত চালাও');
  assert.equal(tagore.type, 'SEARCH');
  assert.equal(tagore.category, 'rabindra_sangeet');

  const edu = parseVoiceIntent('শিক্ষামূলক ভিডিও খুঁজে দাও');
  assert.equal(edu.type, 'SEARCH');
  assert.equal(edu.category, 'educational');

  const cooking = parseVoiceIntent('রান্নার ভিডিও দেখাও');
  assert.equal(cooking.type, 'SEARCH');
  assert.equal(cooking.category, 'cooking');

  const banglishStory = parseVoiceIntent('bangla golpo dekhao');
  assert.equal(banglishStory.type, 'SEARCH');
  assert.equal(banglishStory.category, 'bengali_stories');

  const sweets = parseVoiceIntent('পাটিসাপটা পিঠে বানানো দেখাও');
  assert.equal(sweets.type, 'SEARCH');
  assert.equal(sweets.category, 'cooking');

  const news = parseVoiceIntent('ajker bangla khobor dekhao');
  assert.equal(news.type, 'SEARCH');
  assert.equal(news.category, 'news');
});

test('recognizes ordinal video selection in Bengali, Banglish, and English', () => {
  assert.equal(parseVoiceIntent('প্রথম ভিডিওটা চালাও').index, 1);
  assert.equal(parseVoiceIntent('দ্বিতীয় ভিডিওটা চালাও').index, 2);
  assert.equal(parseVoiceIntent('first video টা চালাও').index, 1);
  assert.equal(parseVoiceIntent('prothom video chalao').index, 1);
  assert.equal(parseVoiceIntent('ditiyo video').index, 2);
  assert.equal(parseVoiceIntent('৩ নম্বর ভিডিও').index, 3);
  assert.equal(parseVoiceIntent('ষষ্ঠ ভিডিওটা চালাও').index, 6);
});

test('recognizes all Bengali, Banglish, and English playback control commands', () => {
  assert.equal(parseVoiceIntent('ভিডিও বন্ধ করো').type, 'PAUSE');
  assert.equal(parseVoiceIntent('ভিডিওটা থামাও।').type, 'PAUSE');
  assert.equal(parseVoiceIntent('একটু থামো').type, 'PAUSE');
  assert.equal(parseVoiceIntent('পজ করো').type, 'PAUSE');
  assert.equal(parseVoiceIntent('ভিডিওটা pause করো').type, 'PAUSE');
  assert.equal(parseVoiceIntent('pause koro').type, 'PAUSE');

  assert.equal(parseVoiceIntent('আবার চালাও').type, 'RESUME');
  assert.equal(parseVoiceIntent('abar chalao').type, 'RESUME');
  assert.equal(parseVoiceIntent('resume video').type, 'RESUME');

  const fwd = parseVoiceIntent('দশ সেকেন্ড এগিয়ে যাও');
  assert.equal(fwd.type, 'SEEK_FORWARD');
  assert.equal(fwd.seconds, 10);

  const banglishFwd = parseVoiceIntent('15 second age jao');
  assert.equal(banglishFwd.type, 'SEEK_FORWARD');
  assert.equal(banglishFwd.seconds, 15);

  const back = parseVoiceIntent('দশ সেকেন্ড পিছিয়ে যাও');
  assert.equal(back.type, 'SEEK_BACKWARD');
  assert.equal(back.seconds, 10);

  const banglishBack = parseVoiceIntent('dosh second pechone jao');
  assert.equal(banglishBack.type, 'SEEK_BACKWARD');
  assert.equal(banglishBack.seconds, 10);

  assert.equal(parseVoiceIntent('আস্তে চালাও').type, 'SPEED_SLOWER');
  assert.equal(parseVoiceIntent('slow koro').type, 'SPEED_SLOWER');
  assert.equal(parseVoiceIntent('তাড়াতাড়ি চালাও').type, 'SPEED_FASTER');
  assert.equal(parseVoiceIntent('normal speed').type, 'SPEED_NORMAL');

  assert.equal(parseVoiceIntent('সাবটাইটেল দেখাও').type, 'CAPTIONS_ON');
  assert.equal(parseVoiceIntent('সাবটাইটেল বন্ধ করো').type, 'CAPTIONS_OFF');
  assert.equal(parseVoiceIntent('subtitle on করো').type, 'CAPTIONS_ON');
  assert.equal(parseVoiceIntent('subtitle bondho koro').type, 'CAPTIONS_OFF');

  assert.equal(parseVoiceIntent('বড় পর্দা করো').type, 'FULLSCREEN');
  assert.equal(parseVoiceIntent('fullscreen').type, 'FULLSCREEN');
  assert.equal(parseVoiceIntent('আমার পছন্দের ভিডিও দেখাও').type, 'SHOW_FAVORITES');
  assert.equal(parseVoiceIntent('সব ভিডিও দেখাও').type, 'BROWSE_ALL');

  assert.equal(parseVoiceIntent('আওয়াজ বাড়াও').type, 'VOLUME_UP');
  assert.equal(parseVoiceIntent('sound komao').type, 'VOLUME_DOWN');
  assert.equal(parseVoiceIntent('আগের ভিডিও').type, 'PREV_VIDEO');
  assert.equal(parseVoiceIntent('পরের ভিডিও').type, 'NEXT_VIDEO');
  assert.equal(parseVoiceIntent('ফিরে যাও').type, 'GO_BACK');
  assert.equal(parseVoiceIntent('phire jao').type, 'GO_BACK');
});

test('never guesses on unclear intent and asks one short clarifying question', () => {
  const unclear = parseVoiceIntent('হ্যালো কিছু একটা বলো');
  assert.equal(unclear.type, 'CLARIFY');
  assert.ok(unclear.clarifyQuestionBn && unclear.clarifyQuestionBn.includes('?'));
  assert.ok(unclear.clarifyQuestionEn && unclear.clarifyQuestionEn.includes('?'));

  const greeting = parseVoiceIntent('নমস্কার কেমন আছেন');
  assert.equal(greeting.type, 'CLARIFY');

  const empty = parseVoiceIntent('   ');
  assert.equal(empty.type, 'CLARIFY');
});

test('formats WebVTT captions and Bengali digits accurately', () => {
  assert.equal(toBengaliDigits('12:05'), '১২:০৫');
  assert.equal(formatTime(75, 'bn'), '১:১৫');
  assert.equal(formatTime(75, 'en'), '1:15');

  const cues = [
    { startSeconds: 0, endSeconds: 5, textBn: 'নমস্কার', textEn: 'Hello' },
    { startSeconds: 5, endSeconds: 10, textBn: 'স্বাগতম', textEn: 'Welcome' },
  ];
  const vtt = buildWebVttContent(cues, 'bn');
  assert.ok(vtt.startsWith('WEBVTT'));
  assert.ok(vtt.includes('00:00:00.000 --> 00:00:05.000'));
  assert.ok(vtt.includes('নমস্কার'));
  assert.equal(findActiveCaptionCue(cues, 7)?.textBn, 'স্বাগতম');
  assert.equal(findActiveCaptionCue(cues, 15), null);
});
