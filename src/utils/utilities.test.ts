import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AUDIO_ITEMS } from '../data/audioItems';
import { ECOSYSTEM_APPS } from '../data/ecosystemApps';
import { VIDEOS } from '../data/videos';
import {
  calculateDiscount,
  calculateGst,
  calculatePercentageChange,
  calculatePercentageOf,
  evaluateExpression,
  parseSpokenMathQuery,
} from './calculator';
import { buildMailtoHref, buildSmsHref, isSafeExternalUrl } from './externalHandoffs';
import { formatIndiaDateTime, INDIA_TIMEZONE } from './indiaClock';
import { parseVoiceIntent } from './intentParser';

// =========================================================
// PHASE 39A — SAFE LOCAL CALCULATOR (18 REQUIRED TEST CASES)
// =========================================================
test('Calculator: basic arithmetic, decimals, negative numbers, precedence, parentheses', () => {
  assert.equal(evaluateExpression('2 + 2').value, 4);
  assert.equal(evaluateExpression('200 - 75').value, 125);
  assert.equal(evaluateExpression('12 * 8').value, 96);
  assert.equal(evaluateExpression('144 / 12').value, 12);
  assert.equal(evaluateExpression('0.1 + 0.2').value, 0.3);
  assert.equal(evaluateExpression('0.1 + 0.2').formattedEn, '0.3');
  assert.equal(evaluateExpression('-15 + 40').value, 25);
  assert.equal(evaluateExpression('5 * -3').value, -15);
  assert.equal(evaluateExpression('2 + 3 * 4').value, 14);
  assert.equal(evaluateExpression('(2 + 3) * 4').value, 20);
  assert.equal(evaluateExpression('৫০ + ২৫').value, 75);
});

test('Calculator: percentage, discount, percentage change, and GST inclusive/exclusive', () => {
  assert.equal(calculatePercentageOf(10, 500), 50);
  assert.equal(calculatePercentageOf(15, 200), 30);

  const change = calculatePercentageChange(100, 125);
  assert.equal(change.ok, true);
  if (change.ok) {
    assert.equal(change.diff, 25);
    assert.equal(change.percentChange, 25);
  }
  const zeroChange = calculatePercentageChange(0, 50);
  assert.equal(zeroChange.ok, false);

  const disc = calculateDiscount(1000, 20);
  assert.equal(disc.savings, 200);
  assert.equal(disc.finalPrice, 800);

  const gstExcl = calculateGst(1000, 18, 'exclusive');
  assert.equal(gstExcl.gstAmount, 180);
  assert.equal(gstExcl.totalAmount, 1180);

  const gstIncl = calculateGst(1180, 18, 'inclusive');
  assert.equal(gstIncl.baseAmount, 1000);
  assert.equal(gstIncl.gstAmount, 180);
});

test('Calculator: division by zero, repeated decimals, consecutive operators, long/malformed inputs, zero eval', () => {
  const divZero = evaluateExpression('10 / 0');
  assert.equal(divZero.ok, false);
  assert.ok(divZero.errorEn?.toLowerCase().includes('zero'));

  assert.equal(evaluateExpression('1.2.3 + 4').ok, false);
  assert.equal(evaluateExpression('5 ++ 2').ok, false);
  assert.equal(evaluateExpression('5 */ 2').ok, false);
  assert.equal(evaluateExpression('(2 + 3').ok, false);
  assert.equal(evaluateExpression('2 + 3)').ok, false);
  assert.equal(evaluateExpression('alert(1)').ok, false);
  assert.equal(evaluateExpression('process.exit(1)').ok, false);
  assert.equal(evaluateExpression('1+'.repeat(80) + '1').ok, false);
  assert.equal(evaluateExpression('('.repeat(15) + '1' + ')'.repeat(15)).ok, false);

  // Static audit: calculator.ts executable code must NEVER call eval() or new Function()
  const calcSource = fs
    .readFileSync(path.resolve('src/utils/calculator.ts'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  assert.equal(/\beval\s*\(/.test(calcSource), false, 'calculator.ts must not use eval()');
  assert.equal(/\bnew\s+Function\s*\(/.test(calcSource), false, 'calculator.ts must not use new Function()');
});

test('Calculator: spoken Bengali, mixed, English math and ambiguous math clarification', () => {
  const r1 = parseSpokenMathQuery('দুই যোগ দুই কত?');
  assert.equal(r1.status, 'ok');
  assert.equal(r1.value, 4);

  const r2 = parseSpokenMathQuery('পাঁচশো টাকার দশ শতাংশ কত?');
  assert.equal(r2.status, 'ok');
  assert.equal(r2.value, 50);

  const r3 = parseSpokenMathQuery('এক হাজার টাকার উপর আঠারো শতাংশ GST কত?');
  assert.equal(r3.status, 'ok');
  assert.equal(r3.value, 180);

  const r4 = parseSpokenMathQuery('দুইশো থেকে পঁচাত্তর বিয়োগ করো।');
  assert.equal(r4.status, 'ok');
  assert.equal(r4.value, 125);

  const r5 = parseSpokenMathQuery('What is ten percent of five hundred?');
  assert.equal(r5.status, 'ok');
  assert.equal(r5.value, 50);

  // Ambiguous math must ask for clarification instead of guessing
  assert.equal(parseSpokenMathQuery('দুই যোগ').status, 'clarify');
  assert.equal(parseSpokenMathQuery('দশ শতাংশ').status, 'clarify');
});

// =========================================================
// PHASE 39B — LIVE INDIA CLOCK (Asia/Kolkata)
// =========================================================
test('India Clock: strictly formats Asia/Kolkata including midnight rollover across UTC dates', () => {
  assert.equal(INDIA_TIMEZONE, 'Asia/Kolkata');

  // 2026-06-15T19:00:00Z = 2026-06-16 00:30:00 IST (next day in India!)
  const utcEvening = new Date('2026-06-15T19:00:00Z');
  const istInfo = formatIndiaDateTime(utcEvening, false);
  assert.equal(istInfo.timeZone, 'Asia/Kolkata');
  assert.equal(istInfo.isoDateIST, '2026-06-16');
  assert.ok(istInfo.timeEn.startsWith('00:30'));
  assert.equal(istInfo.weekdayEn, 'Tuesday');
  assert.ok(istInfo.spokenTimeBn.includes('ভারতে এখন সময়'));
  assert.ok(istInfo.spokenDateBn.includes('মঙ্গলবার'));

  // 12-hour vs 24-hour check at 14:15 UTC = 19:45 IST (7:45 pm)
  const utcAfternoon = new Date('2026-06-15T14:15:00Z');
  const h12 = formatIndiaDateTime(utcAfternoon, true);
  const h24 = formatIndiaDateTime(utcAfternoon, false);
  assert.ok(h12.timeEn.toLowerCase().includes('pm'));
  assert.ok(h24.timeEn.startsWith('19:45'));
});

// =========================================================
// PHASE 6 & 7 — FULL VOICE INTENT COVERAGE (BN / MIXED / EN)
// =========================================================
test('Voice Intent Engine: Phase 6/7 Bengali, Mixed, and English utility & accessibility commands', () => {
  assert.equal(parseVoiceIntent('এখন কয়টা বাজে?').type, 'TELL_INDIA_TIME');
  assert.equal(parseVoiceIntent('ভারতে এখন কয়টা বাজে?').type, 'TELL_INDIA_TIME');
  assert.equal(parseVoiceIntent('Show India time.').type, 'TELL_INDIA_TIME');
  assert.equal(parseVoiceIntent('আজ কত তারিখ?').type, 'TELL_INDIA_DATE');
  assert.equal(parseVoiceIntent('আজ কী বার?').type, 'TELL_INDIA_DATE');
  assert.equal(parseVoiceIntent('What is the date in India?').type, 'TELL_INDIA_DATE');
  assert.equal(parseVoiceIntent('Open clock.').type, 'OPEN_CLOCK');

  assert.equal(parseVoiceIntent('দুই যোগ দুই কত?').type, 'CALCULATE_VOICE');
  assert.equal(parseVoiceIntent('পাঁচশো টাকার দশ শতাংশ কত?').type, 'CALCULATE_VOICE');
  assert.equal(parseVoiceIntent('এক হাজার টাকার উপর আঠারো শতাংশ GST কত?').type, 'CALCULATE_VOICE');
  assert.equal(parseVoiceIntent('দুইশো থেকে পঁচাত্তর বিয়োগ করো।').type, 'CALCULATE_VOICE');
  assert.equal(parseVoiceIntent('Calculator খোলো।').type, 'OPEN_CALCULATOR');
  assert.equal(parseVoiceIntent('Clear করো।').type, 'CALC_CLEAR');
  assert.equal(parseVoiceIntent('ফলাফলটা কপি করো।').type, 'CALC_COPY');
  assert.equal(parseVoiceIntent('দুই যোগ').type, 'CLARIFY');
  assert.equal(parseVoiceIntent('দশ শতাংশ').type, 'CLARIFY');

  assert.equal(parseVoiceIntent('লেখাগুলো বড় করো।').type, 'INCREASE_FONT');
  assert.equal(parseVoiceIntent('Increase text size.').type, 'INCREASE_FONT');
  assert.equal(parseVoiceIntent('আমাকে সাহায্য করো।').type, 'OPEN_HELP');
  assert.equal(parseVoiceIntent('Open help.').type, 'OPEN_HELP');
  assert.equal(parseVoiceIntent('অডিও শোনাও').type, 'OPEN_LISTEN');

  assert.equal(parseVoiceIntent('Maps-এ pharmacy দেখাও।').type, 'GOOGLE_MAPS');
  assert.equal(parseVoiceIntent('YouTube-এ বাংলা গল্প দেখাও।').type, 'YOUTUBE_HANDOFF');
  assert.equal(parseVoiceIntent('Google-এ খুঁজে দাও।').type, 'GOOGLE_SEARCH');
});

// =========================================================
// PHASE 40 — ECOSYSTEM APPS & SAFE SMS / MAILTO HANDOFFS
// =========================================================
test('Phase 40 Ecosystem Apps: valid tiers, safe SMS/mailto builders, zero javascript: links', () => {
  assert.ok(ECOSYSTEM_APPS.length >= 8);
  assert.ok(ECOSYSTEM_APPS.some((a) => a.id === 'digilocker-india'));
  assert.ok(ECOSYSTEM_APPS.some((a) => a.id === 'umang-india'));
  assert.ok(ECOSYSTEM_APPS.some((a) => a.id === 'india-upi-safety'));

  for (const app of ECOSYSTEM_APPS) {
    if (app.actionUrl) {
      assert.equal(isSafeExternalUrl(app.actionUrl), true, `Unsafe URL on ${app.id}`);
    }
  }

  const sms = buildSmsHref('Hello family', '919876543210');
  assert.ok(sms.startsWith('sms:+919876543210?body='));
  assert.equal(isSafeExternalUrl(sms), true);

  const mail = buildMailtoHref('Help needed', 'Please call me', 'family@example.com');
  assert.ok(mail.startsWith('mailto:family@example.com?'));
  assert.equal(isSafeExternalUrl(mail), true);

  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('sms:<script>alert(1)</script>'), false);
});

// =========================================================
// PHASE 41 — VIDEO & AUDIO CATALOGUE INTEGRITY & UNIQUENESS
// =========================================================
test('Phase 41 Media Integrity: 18 unique MP4s, 18 unique public thumbnails, 8 unique audio tracks & covers', () => {
  const videoUrls = new Set<string>();
  const thumbUrls = new Set<string>();

  for (const v of VIDEOS) {
    assert.ok(!videoUrls.has(v.videoUrl), `Duplicate videoUrl found: ${v.videoUrl}`);
    videoUrls.add(v.videoUrl);

    assert.ok(v.thumbnail, `Missing thumbnail on ${v.id}`);
    assert.ok(v.thumbnail.startsWith('/images/videos/'), `Non-public thumbnail path on ${v.id}: ${v.thumbnail}`);
    assert.ok(!thumbUrls.has(v.thumbnail), `Duplicate thumbnail found: ${v.thumbnail}`);
    thumbUrls.add(v.thumbnail);

    const mp4Path = path.resolve('public', v.videoUrl.replace(/^\//, ''));
    const imgPath = path.resolve('public', v.thumbnail.replace(/^\//, ''));
    assert.equal(fs.existsSync(mp4Path), true, `Missing MP4 file on disk: ${mp4Path}`);
    assert.equal(fs.existsSync(imgPath), true, `Missing thumbnail file on disk: ${imgPath}`);
    assert.ok(fs.statSync(mp4Path).size > 100_000, `MP4 file unexpectedly tiny: ${mp4Path}`);
  }

  assert.equal(AUDIO_ITEMS.length, 8);
  const audioUrls = new Set<string>();
  for (const a of AUDIO_ITEMS) {
    assert.ok(!audioUrls.has(a.audioUrl), `Duplicate audioUrl found: ${a.audioUrl}`);
    audioUrls.add(a.audioUrl);
    const m4aPath = path.resolve('public', a.audioUrl.replace(/^\//, ''));
    const covPath = path.resolve('public', a.coverUrl.replace(/^\//, ''));
    assert.equal(fs.existsSync(m4aPath), true, `Missing audio file on disk: ${m4aPath}`);
    assert.equal(fs.existsSync(covPath), true, `Missing audio cover on disk: ${covPath}`);
    assert.ok(a.attribution.length > 10);
    assert.ok(a.license.length > 3);
  }
});
