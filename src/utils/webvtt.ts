import type { CaptionCue } from '../types/sanjog';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

export function formatTime(seconds: number, language: 'bn' | 'en' = 'bn'): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return language === 'bn' ? '০:০০' : '0:00';
  }
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;
  return language === 'bn' ? toBengaliDigits(formatted) : formatted;
}

function formatVttTimestamp(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.round((seconds - Math.floor(seconds)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function buildWebVttContent(cues: CaptionCue[], language: 'bn' | 'en' = 'bn'): string {
  const lines = ['WEBVTT', ''];
  cues.forEach((cue, idx) => {
    lines.push(String(idx + 1));
    lines.push(`${formatVttTimestamp(cue.startSeconds)} --> ${formatVttTimestamp(cue.endSeconds)}`);
    lines.push(language === 'bn' ? cue.textBn : cue.textEn);
    lines.push('');
  });
  return lines.join('\n');
}

export function findActiveCaptionCue(cues: CaptionCue[], currentTime: number): CaptionCue | null {
  if (!cues.length) return null;
  for (const cue of cues) {
    if (currentTime >= cue.startSeconds && currentTime <= cue.endSeconds) {
      return cue;
    }
  }
  return null;
}
