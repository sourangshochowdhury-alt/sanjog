import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  Check,
  Clock,
  Copy,
  Delete,
  ExternalLink,
  Globe,
  Info,
  Mail,
  MessageSquare,
  Percent,
  Settings,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ECOSYSTEM_APPS } from '../data/ecosystemApps';
import type { AccessibilitySettings, EcosystemAppItem } from '../types/sanjog';
import {
  calculateDiscount,
  calculateGst,
  calculatePercentageChange,
  calculatePercentageOf,
  evaluateExpression,
  formatCalcNumber,
  MAX_EXPRESSION_LENGTH,
} from '../utils/calculator';
import { buildMailtoHref, buildSmsHref, isSafeExternalUrl } from '../utils/externalHandoffs';
import { formatIndiaDateTime } from '../utils/indiaClock';
import { toBengaliDigits } from '../utils/webvtt';

export interface ToolsVoiceSignal {
  id: number;
  tab?: 'calculator' | 'clock' | 'apps';
  expression?: string;
  resultTextBn?: string;
  resultTextEn?: string;
  action?: 'clear' | 'copy' | 'speak_time' | 'speak_date';
}

interface EverydayToolsViewProps {
  settings: AccessibilitySettings;
  voiceSignal: ToolsVoiceSignal | null;
  isSpeaking: boolean;
  onSpeak: (text: string, locale: 'bn-IN' | 'en-IN') => void;
  onStopSpeaking: () => void;
  onOpenLessonById: (lessonId: string) => void;
  onOpenSettings: () => void;
}

type ToolTab = 'calculator' | 'clock' | 'apps';
type HelperKind = 'percent_of' | 'percent_change' | 'discount' | 'gst';

function tierBadgeClass(tier: EcosystemAppItem['tier']): string {
  switch (tier) {
    case 'tier1_local':
      return 'bg-[#ECF8EF] text-[#154C26] border-[#B8D8C0]';
    case 'tier2_handoff':
      return 'bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)] border-[var(--sanjog-lavender-500)]/50';
    case 'tier3_api_unconfigured':
    case 'tier4_proposal':
    default:
      return 'bg-[#FFF8EB] text-[#7A4B08] border-[#E6C596]';
  }
}

export function EverydayToolsView({
  settings,
  voiceSignal,
  isSpeaking,
  onSpeak,
  onStopSpeaking,
  onOpenLessonById,
  onOpenSettings,
}: EverydayToolsViewProps) {
  const isBn = settings.language === 'bn';

  const [activeTab, setActiveTab] = useState<ToolTab>('calculator');

  // --- India Clock State (strictly single interval + unmount cleanup) ---
  const [now, setNow] = useState<Date>(() => new Date());
  const [hour12, setHour12] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const indiaTime = useMemo(() => formatIndiaDateTime(now, hour12), [now, hour12]);

  // --- Safe Local Calculator State ---
  const [expression, setExpression] = useState('');
  const [resultDisplay, setResultDisplay] = useState<string>('0');
  const [calcError, setCalcError] = useState<string | null>(null);
  const [voiceMathNote, setVoiceMathNote] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Everyday Helpers State
  const [helperKind, setHelperKind] = useState<HelperKind>('percent_of');
  const [pctValue, setPctValue] = useState('10');
  const [baseAmount, setBaseAmount] = useState('500');
  const [newAmount, setNewAmount] = useState('600');
  const [gstRate, setGstRate] = useState('18');
  const [gstMode, setGstMode] = useState<'exclusive' | 'inclusive'>('exclusive');

  // SMS / Email Draft Modal State (Phase 40 Tier 2 handoff)
  const [draftMode, setDraftMode] = useState<'sms' | 'email' | null>(null);
  const [draftTo, setDraftTo] = useState('');
  const [draftSubject, setDraftSubject] = useState('');
  const [draftBody, setDraftBody] = useState('');

  const handleClearAll = useCallback(() => {
    setExpression('');
    setResultDisplay('0');
    setCalcError(null);
    setVoiceMathNote(null);
    setCopyStatus(null);
  }, []);

  const handleClearEntry = useCallback(() => {
    setCalcError(null);
    setVoiceMathNote(null);
    setExpression((prev) => {
      const trimmed = prev.trimEnd();
      const idx = Math.max(
        trimmed.lastIndexOf('+'),
        trimmed.lastIndexOf('-'),
        trimmed.lastIndexOf('*'),
        trimmed.lastIndexOf('/'),
      );
      if (idx === -1) return '';
      return trimmed.slice(0, idx + 1);
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setCalcError(null);
    setExpression((prev) => prev.slice(0, -1));
  }, []);

  const handleAppend = useCallback(
    (token: string) => {
      setCalcError(null);
      setVoiceMathNote(null);
      setCopyStatus(null);
      setExpression((prev) => {
        if (prev.length >= MAX_EXPRESSION_LENGTH) {
          setCalcError(
            isBn
              ? `সর্বোচ্চ ${toBengaliDigits(MAX_EXPRESSION_LENGTH)} অক্ষরের বেশি লেখা যাবে না।`
              : `Maximum length of ${MAX_EXPRESSION_LENGTH} characters reached.`,
          );
          return prev;
        }
        // Guard against repeated decimals within the current numeric token
        if (token === '.') {
          const lastSeg = prev.split(/[+\-*/()]/).pop() ?? '';
          if (lastSeg.includes('.')) return prev;
          return prev + (lastSeg === '' ? '0.' : '.');
        }
        return prev + token;
      });
    },
    [isBn],
  );

  const handleToggleSign = useCallback(() => {
    setCalcError(null);
    setExpression((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) {
        if (resultDisplay !== '0' && !Number.isNaN(Number(resultDisplay))) {
          return resultDisplay.startsWith('-') ? resultDisplay.slice(1) : `-${resultDisplay}`;
        }
        return '-';
      }
      if (trimmed.startsWith('-')) return trimmed.slice(1);
      return `-(${trimmed})`;
    });
  }, [resultDisplay]);

  const handleEvaluate = useCallback(
    (overrideExpr?: string) => {
      const target = overrideExpr !== undefined ? overrideExpr : expression;
      const res = evaluateExpression(target);
      if (!res.ok || res.formattedEn === undefined) {
        setCalcError(isBn ? (res.errorBn ?? 'অবৈধ হিসাব।') : (res.errorEn ?? 'Invalid expression.'));
        return;
      }
      setCalcError(null);
      setResultDisplay(res.formattedEn);
    },
    [expression, isBn],
  );

  const handleCopyResult = useCallback(async () => {
    const textToCopy = resultDisplay;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        setCopyStatus({
          ok: true,
          text: isBn
            ? `ফলাফল (${toBengaliDigits(textToCopy)}) কপি করা হয়েছে।`
            : `Copied result (${textToCopy}) to clipboard.`,
        });
      } else {
        setCopyStatus({
          ok: false,
          text: isBn
            ? 'এই ব্রাউজারে স্বয়ংক্রিয় কপি সমর্থিত নয়। ফলাফলটি সিলেক্ট করে কপি করুন।'
            : 'Clipboard API is unavailable in this browser. Please copy the number manually.',
        });
      }
    } catch {
      setCopyStatus({
        ok: false,
        text: isBn
          ? 'ক্লিপবোর্ড অনুমতি পাওয়া যায়নি। ফলাফলটি সিলেক্ট করে কপি করুন।'
          : 'Clipboard permission was denied. You can copy the result manually.',
      });
    }
  }, [resultDisplay, isBn]);

  // Respond to each Voice Command strictly once per unique signal id
  const lastHandledSignalIdRef = useRef<number>(0);
  useEffect(() => {
    if (!voiceSignal || voiceSignal.id === lastHandledSignalIdRef.current) return;
    lastHandledSignalIdRef.current = voiceSignal.id;
    if (voiceSignal.tab) {
      setActiveTab(voiceSignal.tab);
    }
    if (voiceSignal.action === 'clear') {
      handleClearAll();
      return;
    }
    if (voiceSignal.action === 'copy') {
      void handleCopyResult();
      return;
    }
    if (voiceSignal.action === 'speak_time') {
      const fresh = formatIndiaDateTime(new Date(), hour12);
      onSpeak(isBn ? fresh.spokenTimeBn : fresh.spokenTimeEn, isBn ? 'bn-IN' : 'en-IN');
      return;
    }
    if (voiceSignal.action === 'speak_date') {
      const fresh = formatIndiaDateTime(new Date(), hour12);
      onSpeak(isBn ? fresh.spokenDateBn : fresh.spokenDateEn, isBn ? 'bn-IN' : 'en-IN');
      return;
    }
    if (voiceSignal.expression) {
      setExpression(voiceSignal.expression);
      const res = evaluateExpression(voiceSignal.expression);
      if (res.ok && res.formattedEn !== undefined) {
        setResultDisplay(res.formattedEn);
        setCalcError(null);
      }
      if (voiceSignal.resultTextBn || voiceSignal.resultTextEn) {
        const note = isBn
          ? (voiceSignal.resultTextBn ?? voiceSignal.resultTextEn ?? '')
          : (voiceSignal.resultTextEn ?? voiceSignal.resultTextBn ?? '');
        setVoiceMathNote(note);
      }
    }
  }, [voiceSignal, handleClearAll, handleCopyResult, hour12, isBn, onSpeak]);

  // Physical Keyboard Support when Calculator Tab is active and not typing in an input
  useEffect(() => {
    if (activeTab !== 'calculator') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (/^[0-9]$/.test(e.key) || ['+', '-', '*', '/', '.', '(', ')', '%'].includes(e.key)) {
        e.preventDefault();
        handleAppend(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClearAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, handleAppend, handleEvaluate, handleBackspace, handleClearAll]);

  // Helper Calculation Output
  const helperOutput = useMemo(() => {
    const p = Number(pctValue);
    const a = Number(baseAmount);
    const b = Number(newAmount);
    const g = Number(gstRate);

    if (helperKind === 'percent_of') {
      if (!Number.isFinite(p) || !Number.isFinite(a)) return null;
      const val = calculatePercentageOf(p, a);
      return {
        primaryBn: `${toBengaliDigits(a)}-এর ${toBengaliDigits(p)}% = ${formatCalcNumber(val, 'bn')}`,
        primaryEn: `${p}% of ${a} = ${formatCalcNumber(val, 'en')}`,
        secondaryBn: `মোট যোগ করলে: ${formatCalcNumber(a + val, 'bn')} · বিয়োগ করলে: ${formatCalcNumber(a - val, 'bn')}`,
        secondaryEn: `Added: ${formatCalcNumber(a + val, 'en')} · Subtracted: ${formatCalcNumber(a - val, 'en')}`,
        numericResult: String(val),
      };
    }

    if (helperKind === 'percent_change') {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
      const res = calculatePercentageChange(a, b);
      if (!res.ok) {
        return { errorBn: res.errorBn, errorEn: res.errorEn };
      }
      const sign = res.percentChange > 0 ? '+' : '';
      return {
        primaryBn: `পরিবর্তন: ${sign}${formatCalcNumber(res.percentChange, 'bn')}%`,
        primaryEn: `Change: ${sign}${formatCalcNumber(res.percentChange, 'en')}%`,
        secondaryBn: `পার্থক্য: ${formatCalcNumber(res.diff, 'bn')}`,
        secondaryEn: `Difference: ${formatCalcNumber(res.diff, 'en')}`,
        numericResult: String(res.percentChange),
      };
    }

    if (helperKind === 'discount') {
      if (!Number.isFinite(a) || !Number.isFinite(p)) return null;
      const d = calculateDiscount(a, p);
      return {
        primaryBn: `ছাড়ের পর দাম: ₹${formatCalcNumber(d.finalPrice, 'bn')}`,
        primaryEn: `Final Price: ₹${formatCalcNumber(d.finalPrice, 'en')}`,
        secondaryBn: `আপনার সাশ্রয় (${toBengaliDigits(p)}%): ₹${formatCalcNumber(d.savings, 'bn')}`,
        secondaryEn: `You Save (${p}%): ₹${formatCalcNumber(d.savings, 'en')}`,
        numericResult: String(d.finalPrice),
      };
    }

    // GST
    if (!Number.isFinite(a) || !Number.isFinite(g) || g < 0) return null;
    const gst = calculateGst(a, g, gstMode);
    return {
      primaryBn:
        gstMode === 'exclusive'
          ? `মোট বিল (GST সহ): ₹${formatCalcNumber(gst.totalAmount, 'bn')}`
          : `মূল দাম (GST বাদে): ₹${formatCalcNumber(gst.baseAmount, 'bn')}`,
      primaryEn:
        gstMode === 'exclusive'
          ? `Total Bill (incl. GST): ₹${formatCalcNumber(gst.totalAmount, 'en')}`
          : `Base Amount (excl. GST): ₹${formatCalcNumber(gst.baseAmount, 'en')}`,
      secondaryBn: `GST (${toBengaliDigits(g)}%): ₹${formatCalcNumber(gst.gstAmount, 'bn')} · মূল অঙ্ক: ₹${formatCalcNumber(gst.baseAmount, 'bn')}`,
      secondaryEn: `GST (${g}%): ₹${formatCalcNumber(gst.gstAmount, 'en')} · Base: ₹${formatCalcNumber(gst.baseAmount, 'en')}`,
      numericResult: String(gstMode === 'exclusive' ? gst.totalAmount : gst.gstAmount),
    };
  }, [helperKind, pctValue, baseAmount, newAmount, gstRate, gstMode]);

  const handleOpenAppAction = (app: EcosystemAppItem) => {
    if (app.actionKind === 'sms_handoff') {
      setDraftMode('sms');
      setDraftTo('');
      setDraftSubject('');
      setDraftBody(
        isBn
          ? 'নমস্কার, আমার একটু সাহায্যের প্রয়োজন। সময় পেলে অনুগ্রহ করে ফোন করবেন।'
          : 'Hello, I need a little help today. Please call me when you are free.',
      );
      return;
    }
    if (app.actionKind === 'email_handoff') {
      setDraftMode('email');
      setDraftTo('');
      setDraftSubject(isBn ? 'সংযোগ থেকে বার্তা' : 'Message from Sanjog');
      setDraftBody(
        isBn
          ? 'নমস্কার,\n\nআমার একটু সহায়তা প্রয়োজন। অনুগ্রহ করে যোগাযোগ করবেন।\n\nধন্যবাদ।'
          : 'Hello,\n\nI would appreciate a little help with something today. Please get in touch.\n\nThank you.',
      );
      return;
    }
    if (app.actionKind === 'open_lesson' && app.relatedLessonId) {
      onOpenLessonById(app.relatedLessonId);
      return;
    }
    if (app.actionKind === 'open_settings') {
      onOpenSettings();
      return;
    }
    if (app.actionKind === 'external_url' && app.actionUrl && isSafeExternalUrl(app.actionUrl)) {
      const a = document.createElement('a');
      a.href = app.actionUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
  };

  const displayExprFormatted = expression
    .replace(/\*/g, ' × ')
    .replace(/\//g, ' ÷ ')
    .replace(/\+/g, ' + ')
    .replace(/-/g, ' − ')
    .replace(/\s+/g, ' ')
    .trim();

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <section className="sanjog-navy-panel rounded-3xl bg-gradient-to-br from-[#0B1326] via-[#131F3E] to-[#1D2D59] p-6 text-[#FAF7F0] shadow-xl sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-base font-semibold text-[#D6CCFA]">
              {isBn ? 'দৈনন্দিন সরঞ্জাম · Everyday Tools' : 'Everyday Tools · দৈনন্দিন সরঞ্জাম'}
            </p>
            <h1 className="sanjog-display mt-2 text-3xl font-bold leading-tight text-[#FAF7F0] sm:text-4xl">
              {isBn
                ? 'ক্যালকুলেটর, ভারতীয় সময় (IST) ও দৈনন্দিন অ্যাপ'
                : 'Accessible Calculator, Live India Clock (IST) & Everyday Apps'}
            </h1>
            <p className="mt-3 text-lg leading-relaxed text-[#E6E0D3]">
              {isBn
                ? 'বাজারের হিসাব, শতাংশ ও GST গণনা, ভারতের সঠিক সময় ও তারিখ এবং SMS, ইমেইল ও সরকারি পোর্টাল—সব এক সহজ জায়গায়।'
                : 'Everyday calculations, percentage & GST helpers, live Asia/Kolkata India time & date, and safe handoffs to SMS, email, and Indian public digital services.'}
            </p>
          </div>

          {/* Live Compact IST Widget Always Visible in Header */}
          <div
            data-testid="india-clock-mini"
            className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-left backdrop-blur-xs"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#D6CCFA]">
              IST · Asia/Kolkata
            </p>
            <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#FAF7F0]">
              {isBn ? indiaTime.timeBn : indiaTime.timeEn}
            </p>
            <p className="mt-0.5 text-sm text-[#E6E0D3]">
              {isBn
                ? `${indiaTime.weekdayBn}, ${indiaTime.dateBn}`
                : `${indiaTime.weekdayEn}, ${indiaTime.dateEn}`}
            </p>
          </div>
        </div>

        {/* Tool Tabs */}
        <div
          role="tablist"
          aria-label={isBn ? 'দৈনন্দিন সরঞ্জাম বিভাগ' : 'Everyday tool sections'}
          className="mt-6 flex flex-wrap gap-2.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'calculator'}
            onClick={() => setActiveTab('calculator')}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-5 py-2.5 text-base font-bold transition-colors ${
              activeTab === 'calculator'
                ? 'bg-[#FAF7F0] text-[#0B1326]'
                : 'border border-white/25 bg-white/10 text-[#FAF7F0] hover:bg-white/20'
            }`}
          >
            <Calculator className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'ক্যালকুলেটর ও GST' : 'Calculator & GST'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'clock'}
            onClick={() => setActiveTab('clock')}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-5 py-2.5 text-base font-bold transition-colors ${
              activeTab === 'clock'
                ? 'bg-[#FAF7F0] text-[#0B1326]'
                : 'border border-white/25 bg-white/10 text-[#FAF7F0] hover:bg-white/20'
            }`}
          >
            <Clock className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'ভারতীয় ঘড়ি ও তারিখ (IST)' : 'India Clock & Date (IST)'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'apps'}
            onClick={() => setActiveTab('apps')}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-5 py-2.5 text-base font-bold transition-colors ${
              activeTab === 'apps'
                ? 'bg-[#FAF7F0] text-[#0B1326]'
                : 'border border-white/25 bg-white/10 text-[#FAF7F0] hover:bg-white/20'
            }`}
          >
            <Globe className="h-5 w-5" aria-hidden="true" />
            <span>{isBn ? 'দৈনন্দিন অ্যাপ ও সরকারি সেবা' : 'Everyday Apps & Services'}</span>
          </button>
        </div>
      </section>

      {/* TAB 1: ACCESSIBLE LOCAL CALCULATOR */}
      {activeTab === 'calculator' && (
        <section
          aria-labelledby="calculator-heading"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          {/* Left: Standard Keypad */}
          <div className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-5 sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="calculator-heading"
                className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)]"
              >
                {isBn ? 'সহজ বাংলা ক্যালকুলেটর' : 'Accessible Calculator'}
              </h2>
              <span className="rounded-xl bg-[#ECF8EF] px-3 py-1 text-xs font-bold text-[#154C26]">
                {isBn ? 'অফলাইনে কাজ করে' : 'Works Offline'}
              </span>
            </div>

            {/* Display Screen */}
            <div
              data-testid="calculator-display"
              className="mt-4 rounded-2xl border-2 border-[var(--sanjog-navy-900)] bg-[var(--sanjog-ivory-100)] p-5 text-right"
            >
              <div
                aria-label={isBn ? 'গণিতের সমীকরণ' : 'Mathematical expression'}
                className="font-mono-tabular min-h-[28px] break-all text-lg font-semibold text-[var(--sanjog-ink-secondary)]"
              >
                {displayExprFormatted
                  ? isBn
                    ? toBengaliDigits(displayExprFormatted)
                    : displayExprFormatted
                  : isBn
                    ? 'হিসাব লিখুন বা বোতামে চাপ দিন'
                    : 'Enter a calculation'}
              </div>

              <div
                data-testid="calculator-result"
                aria-live="polite"
                className="font-mono-tabular mt-2 break-all text-4xl font-bold text-[var(--sanjog-ink-primary)] sm:text-5xl"
              >
                {isBn ? toBengaliDigits(resultDisplay) : resultDisplay}
              </div>

              {voiceMathNote && (
                <p className="mt-2 text-left text-base font-semibold text-[var(--sanjog-lavender-600)]">
                  {voiceMathNote}
                </p>
              )}
            </div>

            {calcError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-[#F2B8B5] bg-[#FEF3F2] px-4 py-3 text-base font-semibold text-[#7A271A]"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B42318]" aria-hidden="true" />
                <span>{calcError}</span>
              </div>
            )}

            {copyStatus && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-3 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${
                  copyStatus.ok
                    ? 'border-[#B8D8C0] bg-[#ECF8EF] text-[#154C26]'
                    : 'border-[#E6C596] bg-[#FFF8EB] text-[#7A4B08]'
                }`}
              >
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copyStatus.text}</span>
              </div>
            )}

            {/* Utility Action Row: Copy & Speak Result */}
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopyResult}
                className="sanjog-secondary-btn inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-4 py-2 text-base font-bold text-[var(--sanjog-ink-primary)]"
              >
                <Copy className="h-5 w-5" aria-hidden="true" />
                <span>{isBn ? 'ফলাফল কপি করুন' : 'Copy Result'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isSpeaking) {
                    onStopSpeaking();
                  } else {
                    onSpeak(
                      isBn
                        ? `ফলাফল হলো ${toBengaliDigits(resultDisplay)}`
                        : `The result is ${resultDisplay}`,
                      isBn ? 'bn-IN' : 'en-IN',
                    );
                  }
                }}
                className="sanjog-secondary-btn inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--sanjog-lavender-500)] bg-[var(--sanjog-lavender-200)]/50 px-4 py-2 text-base font-bold text-[var(--sanjog-navy-900)]"
              >
                {isSpeaking ? (
                  <VolumeX className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                )}
                <span>{isBn ? 'ফলাফল শুনুন' : 'Speak Result'}</span>
              </button>
            </div>

            {/* Large Touch-Friendly Keypad (5 rows × 4 columns) */}
            <div className="mt-5 grid grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={handleClearAll}
                aria-label={isBn ? 'সব মুছুন (Clear All)' : 'Clear All'}
                className="min-h-[56px] rounded-2xl border border-[#F2B8B5] bg-[#FEF3F2] text-lg font-bold text-[#912018] hover:bg-[#FCE8E6]"
              >
                C
              </button>
              <button
                type="button"
                onClick={handleClearEntry}
                aria-label={isBn ? 'শেষ অংশ মুছুন (Clear Entry)' : 'Clear Entry'}
                className="sanjog-secondary-btn min-h-[56px] rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] text-lg font-bold text-[var(--sanjog-ink-primary)]"
              >
                CE
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label={isBn ? 'এক ঘর মুছুন (Backspace)' : 'Backspace'}
                className="sanjog-secondary-btn inline-flex min-h-[56px] items-center justify-center rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)]"
              >
                <Delete className="h-6 w-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleAppend('/')}
                aria-label={isBn ? 'ভাগ (Divide)' : 'Divide'}
                className="min-h-[56px] rounded-2xl bg-[var(--sanjog-lavender-200)] text-2xl font-bold text-[var(--sanjog-navy-900)] hover:bg-[var(--sanjog-lavender-400)]"
              >
                ÷
              </button>

              {/* Row 2: ( ) % × */}
              <button
                type="button"
                onClick={() => handleAppend('(')}
                aria-label={isBn ? 'খোলা বন্ধনী' : 'Open parenthesis'}
                className="sanjog-secondary-btn min-h-[54px] rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-xl font-bold"
              >
                (
              </button>
              <button
                type="button"
                onClick={() => handleAppend(')')}
                aria-label={isBn ? 'বন্ধ বন্ধনী' : 'Close parenthesis'}
                className="sanjog-secondary-btn min-h-[54px] rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-xl font-bold"
              >
                )
              </button>
              <button
                type="button"
                onClick={() => handleAppend('%')}
                aria-label={isBn ? 'শতাংশ (Percent)' : 'Percent'}
                className="sanjog-secondary-btn min-h-[54px] rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-xl font-bold"
              >
                %
              </button>
              <button
                type="button"
                onClick={() => handleAppend('*')}
                aria-label={isBn ? 'গুণ (Multiply)' : 'Multiply'}
                className="min-h-[54px] rounded-2xl bg-[var(--sanjog-lavender-200)] text-2xl font-bold text-[var(--sanjog-navy-900)] hover:bg-[var(--sanjog-lavender-400)]"
              >
                ×
              </button>

              {/* Digits 7-9, - */}
              {['7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleAppend(d)}
                  aria-label={d}
                  className="sanjog-secondary-btn min-h-[58px] rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] text-2xl font-bold text-[var(--sanjog-ink-primary)] hover:bg-[var(--sanjog-surface-soft)]"
                >
                  {isBn ? toBengaliDigits(d) : d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleAppend('-')}
                aria-label={isBn ? 'বিয়োগ (Subtract)' : 'Subtract'}
                className="min-h-[58px] rounded-2xl bg-[var(--sanjog-lavender-200)] text-2xl font-bold text-[var(--sanjog-navy-900)] hover:bg-[var(--sanjog-lavender-400)]"
              >
                −
              </button>

              {/* Digits 4-6, + */}
              {['4', '5', '6'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleAppend(d)}
                  aria-label={d}
                  className="sanjog-secondary-btn min-h-[58px] rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] text-2xl font-bold text-[var(--sanjog-ink-primary)] hover:bg-[var(--sanjog-surface-soft)]"
                >
                  {isBn ? toBengaliDigits(d) : d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleAppend('+')}
                aria-label={isBn ? 'যোগ (Add)' : 'Add'}
                className="min-h-[58px] rounded-2xl bg-[var(--sanjog-lavender-200)] text-2xl font-bold text-[var(--sanjog-navy-900)] hover:bg-[var(--sanjog-lavender-400)]"
              >
                +
              </button>

              {/* Digits 1-3, ± */}
              {['1', '2', '3'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleAppend(d)}
                  aria-label={d}
                  className="sanjog-secondary-btn min-h-[58px] rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] text-2xl font-bold text-[var(--sanjog-ink-primary)] hover:bg-[var(--sanjog-surface-soft)]"
                >
                  {isBn ? toBengaliDigits(d) : d}
                </button>
              ))}
              <button
                type="button"
                onClick={handleToggleSign}
                aria-label={isBn ? 'ধনাত্মক/ঋণাত্মক চিহ্ন পরিবর্তন' : 'Toggle positive or negative sign'}
                className="sanjog-secondary-btn min-h-[58px] rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] text-xl font-bold text-[var(--sanjog-ink-primary)]"
              >
                ±
              </button>

              {/* Row 6: 0, ., = (span 2) */}
              <button
                type="button"
                onClick={() => handleAppend('0')}
                aria-label="0"
                className="sanjog-secondary-btn min-h-[58px] rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] text-2xl font-bold text-[var(--sanjog-ink-primary)] hover:bg-[var(--sanjog-surface-soft)]"
              >
                {isBn ? '০' : '0'}
              </button>
              <button
                type="button"
                onClick={() => handleAppend('.')}
                aria-label={isBn ? 'দশমিক (Decimal point)' : 'Decimal point'}
                className="sanjog-secondary-btn min-h-[58px] rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] text-2xl font-bold text-[var(--sanjog-ink-primary)]"
              >
                .
              </button>
              <button
                type="button"
                onClick={() => handleEvaluate()}
                aria-label={isBn ? 'সমান — ফলাফল দেখুন (Equals)' : 'Equals'}
                className="sanjog-primary-btn col-span-2 min-h-[58px] rounded-2xl bg-[var(--sanjog-navy-900)] text-2xl font-bold text-[#FAF7F0] hover:bg-[var(--sanjog-navy-700)]"
              >
                =
              </button>
            </div>

            <p className="sanjog-muted-text mt-4 text-sm text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'কীবোর্ড সুবিধা: ০–৯, +, −, ×, ÷, (, ), %, Enter (=), Backspace ও Esc (Clear) সরাসরি ব্যবহার করা যাবে।'
                : 'Keyboard tip: Use 0–9, +, -, *, /, (, ), %, Enter (=), Backspace, and Esc (Clear).'}
            </p>
          </div>

          {/* Right: Everyday Practical Helpers (Percentage, Discount, GST) */}
          <div className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-5 sm:p-7 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <Percent className="h-6 w-6 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
              <h2 className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)]">
                {isBn ? 'দৈনন্দিন হিসাব সহায়ক' : 'Everyday Helpers'}
              </h2>
            </div>
            <p className="sanjog-muted-text mt-1 text-sm text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? 'শতাংশ, ছাড় (Discount) এবং GST সহজে হিসাব করুন'
                : 'Quick percentage, shopping discount, and Indian GST calculator'}
            </p>

            {/* Helper Mode Buttons */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'percent_of', bn: 'শতাংশ (%)', en: '% of Amount' },
                  { id: 'discount', bn: 'ছাড় (Discount)', en: 'Discount' },
                  { id: 'gst', bn: 'GST হিসাব', en: 'GST (India)' },
                  { id: 'percent_change', bn: 'বৃদ্ধি / হ্রাস %', en: '% Change' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setHelperKind(item.id)}
                  aria-pressed={helperKind === item.id}
                  className={`min-h-[46px] rounded-xl border px-3 py-2 text-sm font-bold ${
                    helperKind === item.id
                      ? 'border-[var(--sanjog-navy-900)] bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                      : 'border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)]'
                  }`}
                >
                  {isBn ? item.bn : item.en}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="helper-base-amount"
                  className="block text-base font-semibold text-[var(--sanjog-ink-primary)]"
                >
                  {helperKind === 'percent_change'
                    ? isBn
                      ? 'আগের মান / দাম (₹)'
                      : 'Original Value (₹)'
                    : isBn
                      ? 'মোট টাকা / সংখ্যা (₹)'
                      : 'Amount (₹)'}
                </label>
                <input
                  id="helper-base-amount"
                  type="number"
                  inputMode="decimal"
                  value={baseAmount}
                  onChange={(e) => setBaseAmount(e.target.value)}
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-ivory-50)] px-4 py-2 text-lg font-semibold"
                />
              </div>

              {(helperKind === 'percent_of' || helperKind === 'discount') && (
                <div>
                  <label
                    htmlFor="helper-percent"
                    className="block text-base font-semibold text-[var(--sanjog-ink-primary)]"
                  >
                    {helperKind === 'discount'
                      ? isBn
                        ? 'ছাড়ের হার (%)'
                        : 'Discount Rate (%)'
                      : isBn
                        ? 'শতাংশ (%)'
                        : 'Percentage (%)'}
                  </label>
                  <input
                    id="helper-percent"
                    type="number"
                    inputMode="decimal"
                    value={pctValue}
                    onChange={(e) => setPctValue(e.target.value)}
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-ivory-50)] px-4 py-2 text-lg font-semibold"
                  />
                </div>
              )}

              {helperKind === 'percent_change' && (
                <div>
                  <label
                    htmlFor="helper-new-amount"
                    className="block text-base font-semibold text-[var(--sanjog-ink-primary)]"
                  >
                    {isBn ? 'নতুন মান / দাম (₹)' : 'New Value (₹)'}
                  </label>
                  <input
                    id="helper-new-amount"
                    type="number"
                    inputMode="decimal"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-ivory-50)] px-4 py-2 text-lg font-semibold"
                  />
                </div>
              )}

              {helperKind === 'gst' && (
                <>
                  <div>
                    <label
                      htmlFor="helper-gst-rate"
                      className="block text-base font-semibold text-[var(--sanjog-ink-primary)]"
                    >
                      {isBn ? 'GST-এর হার (%)' : 'GST Rate (%)'}
                    </label>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {['5', '12', '18', '28'].map((slab) => (
                        <button
                          key={slab}
                          type="button"
                          onClick={() => setGstRate(slab)}
                          className={`min-h-[42px] rounded-xl border px-3.5 py-1.5 text-sm font-bold ${
                            gstRate === slab
                              ? 'border-[var(--sanjog-lavender-600)] bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)]'
                              : 'border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)]'
                          }`}
                        >
                          {isBn ? `${toBengaliDigits(slab)}%` : `${slab}%`}
                        </button>
                      ))}
                      <input
                        id="helper-gst-rate"
                        type="number"
                        inputMode="decimal"
                        value={gstRate}
                        onChange={(e) => setGstRate(e.target.value)}
                        aria-label={isBn ? 'নিজের মতো GST হার লিখুন' : 'Custom GST rate'}
                        className="min-h-[42px] w-24 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-ivory-50)] px-3 py-1.5 text-base font-semibold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGstMode('exclusive')}
                      aria-pressed={gstMode === 'exclusive'}
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-bold ${
                        gstMode === 'exclusive'
                          ? 'border-[var(--sanjog-navy-900)] bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                          : 'border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)]'
                      }`}
                    >
                      {isBn ? 'GST যোগ করুন (Exclusive)' : 'Add GST (Exclusive)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGstMode('inclusive')}
                      aria-pressed={gstMode === 'inclusive'}
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-bold ${
                        gstMode === 'inclusive'
                          ? 'border-[var(--sanjog-navy-900)] bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                          : 'border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)]'
                      }`}
                    >
                      {isBn ? 'GST অন্তর্ভুক্ত (Inclusive)' : 'Remove GST (Inclusive)'}
                    </button>
                  </div>
                </>
              )}

              {/* Helper Result Box */}
              {helperOutput && (
                <div
                  data-testid="helper-result"
                  role="status"
                  aria-live="polite"
                  className="rounded-2xl border-2 border-[var(--sanjog-lavender-500)] bg-[var(--sanjog-ivory-100)] p-5"
                >
                  {'errorBn' in helperOutput ? (
                    <p className="text-base font-bold text-[#912018]">
                      {isBn ? helperOutput.errorBn : helperOutput.errorEn}
                    </p>
                  ) : (
                    <>
                      <p className="text-xl font-bold text-[var(--sanjog-ink-primary)]">
                        {isBn ? helperOutput.primaryBn : helperOutput.primaryEn}
                      </p>
                      <p className="mt-1.5 text-base font-medium text-[var(--sanjog-ink-secondary)]">
                        {isBn ? helperOutput.secondaryBn : helperOutput.secondaryEn}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setResultDisplay(helperOutput.numericResult);
                          setExpression(helperOutput.numericResult);
                        }}
                        className="mt-3 inline-flex min-h-[42px] items-center rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-3.5 py-1.5 text-sm font-bold text-[var(--sanjog-navy-900)]"
                      >
                        {isBn ? 'মূল ক্যালকুলেটরে পাঠান' : 'Send to Main Calculator'}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: LIVE INDIA CLOCK & DATE (Asia/Kolkata) */}
      {activeTab === 'clock' && (
        <section
          aria-labelledby="india-clock-heading"
          className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6 sm:p-10"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-block rounded-xl bg-[var(--sanjog-lavender-200)] px-3.5 py-1.5 text-sm font-bold text-[var(--sanjog-navy-900)]">
                {isBn ? indiaTime.istLabelBn : indiaTime.istLabelEn}
              </span>
              <h2
                id="india-clock-heading"
                className="sanjog-display mt-3 text-2xl font-bold text-[var(--sanjog-ink-primary)] sm:text-3xl"
              >
                {isBn ? 'ভারতের বর্তমান সময় ও তারিখ' : 'Current Time & Date in India'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setHour12((prev) => !prev)}
              aria-pressed={!hour12}
              className="sanjog-secondary-btn min-h-[48px] rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-4 py-2 text-base font-bold text-[var(--sanjog-ink-primary)]"
            >
              {hour12
                ? isBn
                  ? '২৪-ঘণ্টা ফরম্যাটে দেখুন'
                  : 'Switch to 24-Hour Format'
                : isBn
                  ? '১২-ঘণ্টা ফরম্যাটে দেখুন'
                  : 'Switch to 12-Hour Format'}
            </button>
          </div>

          <div
            data-testid="india-clock-main"
            className="mt-6 rounded-3xl border-2 border-[var(--sanjog-navy-900)] bg-[var(--sanjog-ivory-100)] p-6 text-center sm:p-10"
          >
            <p className="font-mono-tabular text-5xl font-bold tracking-tight text-[var(--sanjog-ink-primary)] sm:text-7xl">
              {isBn ? indiaTime.timeBn : indiaTime.timeEn}
            </p>
            <p className="mt-4 text-2xl font-bold text-[var(--sanjog-lavender-600)] sm:text-3xl">
              {isBn ? indiaTime.weekdayBn : indiaTime.weekdayEn}
            </p>
            <p className="mt-2 text-xl font-semibold text-[var(--sanjog-ink-primary)] sm:text-2xl">
              {isBn ? indiaTime.dateBn : indiaTime.dateEn}
            </p>
            <p className="sanjog-muted-text mt-2 text-base text-[var(--sanjog-ink-secondary)]">
              {isBn
                ? `${indiaTime.weekdayEn}, ${indiaTime.dateEn} · ${indiaTime.timeEn} IST`
                : `${indiaTime.weekdayBn}, ${indiaTime.dateBn} · ${indiaTime.timeBn} IST`}
            </p>
          </div>

          {/* Voice Read-Aloud Buttons */}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                onSpeak(
                  isBn ? indiaTime.spokenTimeBn : indiaTime.spokenTimeEn,
                  isBn ? 'bn-IN' : 'en-IN',
                )
              }
              className="sanjog-primary-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[var(--sanjog-navy-900)] px-6 py-3 text-lg font-bold text-[#FAF7F0]"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'সময় পড়ে শোনাও' : 'Speak Current Time'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onSpeak(
                  isBn ? indiaTime.spokenDateBn : indiaTime.spokenDateEn,
                  isBn ? 'bn-IN' : 'en-IN',
                )
              }
              className="sanjog-secondary-btn inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-6 py-3 text-lg font-bold text-[var(--sanjog-ink-primary)]"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              <span>{isBn ? 'তারিখ ও বার শোনাও' : 'Speak Date & Day'}</span>
            </button>
          </div>

          {/* Honest Offline / Timezone Accuracy Note */}
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-4 text-sm text-[var(--sanjog-ink-secondary)]">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
            <p>
              {isBn
                ? 'সময় অঞ্চল ঘোষণা: এই ঘড়ি সর্বদা ভারতের প্রমাণ সময় (Asia/Kolkata · IST) দেখায়, আপনার ব্রাউজার যে দেশেই থাকুক না কেন। অফলাইনে সময়ের নির্ভুলতা আপনার ডিভাইসের সিস্টেম ঘড়ির উপর নির্ভর করে।'
                : 'Timezone notice: This clock always formats time in Indian Standard Time (Asia/Kolkata · IST) regardless of your browser timezone. When offline, accuracy relies on your device’s system clock.'}
            </p>
          </div>
        </section>
      )}

      {/* TAB 3: PHASE 40 — ADDITIONAL APPLICATION ECOSYSTEM & INDIAN PUBLIC SERVICES */}
      {activeTab === 'apps' && (
        <section aria-labelledby="ecosystem-apps-heading" className="space-y-6">
          <div className="sanjog-card rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#15803D]" aria-hidden="true" />
              <div>
                <h2
                  id="ecosystem-apps-heading"
                  className="sanjog-display text-2xl font-bold text-[var(--sanjog-ink-primary)]"
                >
                  {isBn
                    ? 'দৈনন্দিন অ্যাপ ও ভারতীয় সরকারি ডিজিটাল সেবা'
                    : 'Additional Everyday Apps & Indian Public Services'}
                </h2>
                <p className="sanjog-muted-text mt-1 text-base text-[var(--sanjog-ink-secondary)]">
                  {isBn
                    ? 'প্রতিটি পরিষেবায় স্পষ্টভাবে লেখা আছে এটি সম্পূর্ণ লোকাল (স্তর ১), নিরাপদ বাহ্যিক হ্যান্ডঅফ (স্তর ২), নাকি ভবিষ্যৎ প্রস্তাব (স্তর ৪)। সংযোগ কখনো UPI PIN, OTP বা সরকারি পাসওয়ার্ড চায় না।'
                    : 'Every service transparently states whether it is Tier 1 Local, Tier 2 External Handoff, or Tier 4 Future Proposal. Sanjog never requests UPI PINs, Aadhaar OTPs, or passwords.'}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive SMS / Email Draft Panel when selected */}
          {draftMode && (
            <div
              role="region"
              aria-label={draftMode === 'sms' ? 'SMS Draft' : 'Email Draft'}
              className="sanjog-card rounded-3xl border-2 border-[var(--sanjog-navy-900)] bg-[var(--sanjog-surface)] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-xl font-bold text-[var(--sanjog-ink-primary)]">
                  {draftMode === 'sms' ? (
                    <MessageSquare className="h-5 w-5 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
                  ) : (
                    <Mail className="h-5 w-5 text-[var(--sanjog-lavender-600)]" aria-hidden="true" />
                  )}
                  <span>
                    {draftMode === 'sms'
                      ? isBn
                        ? 'SMS বার্তা প্রস্তুত করুন (আপনার মেসেজ অ্যাপে খুলবে)'
                        : 'Prepare SMS Draft (Opens Device Messages App)'
                      : isBn
                        ? 'ইমেইল খসড়া প্রস্তুত করুন (আপনার মেইল অ্যাপে খুলবে)'
                        : 'Prepare Email Draft (Opens Default Mail App)'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setDraftMode(null)}
                  className="rounded-xl border border-[var(--sanjog-border)] px-3.5 py-1.5 text-sm font-bold"
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'}
                </button>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label htmlFor="eco-draft-to" className="block text-sm font-bold">
                    {draftMode === 'sms'
                      ? isBn
                        ? 'ফোন নম্বর (ঐচ্ছিক — না দিলে আপনার SMS অ্যাপে বেছে নেবেন)'
                        : 'Phone Number (optional — or pick inside your SMS app)'
                      : isBn
                        ? 'প্রাপকের ইমেইল (ঐচ্ছিক)'
                        : 'Recipient Email (optional)'}
                  </label>
                  <input
                    id="eco-draft-to"
                    type={draftMode === 'sms' ? 'tel' : 'email'}
                    value={draftTo}
                    onChange={(e) => setDraftTo(e.target.value)}
                    placeholder={draftMode === 'sms' ? '+91 98765 43210' : 'family@example.com'}
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-ivory-50)] px-4 py-2 text-base"
                  />
                </div>

                {draftMode === 'email' && (
                  <div>
                    <label htmlFor="eco-draft-subject" className="block text-sm font-bold">
                      {isBn ? 'বিষয় (Subject)' : 'Subject'}
                    </label>
                    <input
                      id="eco-draft-subject"
                      type="text"
                      value={draftSubject}
                      onChange={(e) => setDraftSubject(e.target.value)}
                      className="mt-1 min-h-[46px] w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-ivory-50)] px-4 py-2 text-base"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="eco-draft-body" className="block text-sm font-bold">
                    {isBn ? 'বার্তা (পাঠানোর আগে দেখে সম্পাদনা করুন)' : 'Message (review & edit before opening)'}
                  </label>
                  <textarea
                    id="eco-draft-body"
                    rows={3}
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-ivory-50)] px-4 py-2.5 text-base"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={
                      draftMode === 'sms'
                        ? buildSmsHref(draftBody, draftTo.replace(/\D/g, '') || undefined)
                        : buildMailtoHref(draftSubject, draftBody, draftTo)
                    }
                    className="sanjog-primary-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--sanjog-navy-900)] px-5 py-2.5 text-base font-bold text-[#FAF7F0]"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {draftMode === 'sms'
                        ? isBn
                          ? 'SMS অ্যাপে খুলুন'
                          : 'Open in SMS App'
                        : isBn
                          ? 'ইমেইল অ্যাপে খুলুন'
                          : 'Open in Mail App'}
                    </span>
                  </a>
                  <p className="text-sm text-[var(--sanjog-ink-secondary)]">
                    {isBn
                      ? 'সংযোগ নিজে থেকে বার্তা পাঠায় না—আপনার ডিভাইসের অ্যাপে গিয়ে পাঠান।'
                      : 'Sanjog never auto-sends—review and send inside your device app.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Ecosystem App Cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {ECOSYSTEM_APPS.map((app) => (
              <article
                key={app.id}
                className="sanjog-card flex flex-col justify-between rounded-3xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-6"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-[var(--sanjog-lavender-600)]">
                        {isBn ? app.categoryBn : app.categoryEn}
                      </p>
                      <h3 className="sanjog-display mt-1 text-xl font-bold text-[var(--sanjog-ink-primary)]">
                        {isBn ? app.nameBn : app.nameEn}
                      </h3>
                    </div>
                    <span
                      className={`rounded-xl border px-3 py-1 text-xs font-bold ${tierBadgeClass(app.tier)}`}
                    >
                      {isBn ? app.tierLabelBn : app.tierLabelEn}
                    </span>
                  </div>

                  <p className="mt-3 text-base leading-relaxed text-[var(--sanjog-ink-primary)]">
                    {isBn ? app.descriptionBn : app.descriptionEn}
                  </p>

                  <div className="mt-4 rounded-2xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] p-3.5 text-sm">
                    <p className="font-semibold text-[var(--sanjog-ink-primary)]">
                      {isBn ? app.whatWorksNowBn : app.whatWorksNowEn}
                    </p>
                    <p className="mt-1.5 text-xs text-[var(--sanjog-ink-secondary)]">
                      {isBn ? app.privacyNoteBn : app.privacyNoteEn}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[var(--sanjog-border)] pt-4">
                  {app.actionKind === 'proposal_only' ? (
                    <span className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] px-4 py-2 text-sm font-bold text-[var(--sanjog-ink-secondary)]">
                      {isBn ? app.actionLabelBn : app.actionLabelEn}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenAppAction(app)}
                      className="sanjog-primary-btn inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--sanjog-navy-900)] px-4 py-2 text-base font-bold text-[#FAF7F0]"
                    >
                      {app.actionKind === 'open_lesson' ? (
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                      ) : app.actionKind === 'open_settings' ? (
                        <Settings className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{isBn ? app.actionLabelBn : app.actionLabelEn}</span>
                    </button>
                  )}

                  {app.relatedLessonId && app.actionKind !== 'open_lesson' && (
                    <button
                      type="button"
                      onClick={() => onOpenLessonById(app.relatedLessonId!)}
                      className="sanjog-secondary-btn inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-4 py-2 text-sm font-bold text-[var(--sanjog-ink-primary)]"
                    >
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      <span>{isBn ? 'নিরাপত্তা পাঠ' : 'Safety Lesson'}</span>
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
