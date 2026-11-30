import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  MessageSquareHeart,
  Send,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import type { AssistantAction, AssistantMessage, LanguageMode } from '../types/sanjog';
import { generateAssistantReply } from '../utils/assistantEngine';

interface SanjogAssistantDrawerProps {
  isOpen: boolean;
  language: LanguageMode;
  onClose: () => void;
  onSpeak: (text: string, locale: 'bn-IN' | 'en-IN') => void;
  onExecuteAction: (action: AssistantAction) => void;
}

const QUICK_QUESTIONS = [
  {
    bn: 'আমি বুঝতে পারছি না কীভাবে ভিডিও চালাব।',
    en: 'How do I play a video?',
  },
  {
    bn: 'কেউ ফোন করে OTP চাইছে। কী করব?',
    en: 'Someone called asking for my OTP.',
  },
  {
    bn: 'আমি AI শিখতে চাই।',
    en: 'I want to learn AI.',
  },
  {
    bn: 'কোন শেয়ারে টাকা বিনিয়োগ করব?',
    en: 'Which stock should I invest in?',
  },
  {
    bn: 'হোয়াটসঅ্যাপে ভিডিও শেয়ার করব কীভাবে?',
    en: 'How do I share on WhatsApp?',
  },
];

const INITIAL_MESSAGE: AssistantMessage = {
  id: 'asst-welcome',
  role: 'assistant',
  textBn:
    'নমস্কার! আমি সঞ্জোগ সহায়ক—আমি অফলাইনেও কাজ করি। ভিডিও দেখা, অনলাইন প্রতারণা থেকে বাঁচা, ইউটিউব, ইনস্টাগ্রাম, হোয়াটসঅ্যাপ, AI শেখা বা টাকা সঞ্চয় নিয়ে যেকোনো প্রশ্ন করতে পারেন।',
  textEn:
    'Namaskar! I am Sanjog Assistant—I work locally even offline. Ask me how to watch videos, stay safe from online scams, learn YouTube, Instagram, WhatsApp, AI, or budgeting.',
  badgeBn: 'স্থানীয় সহায়ক · অফলাইনেও সচল',
  badgeEn: 'Local Assistant · Offline Ready',
};

export function SanjogAssistantDrawer({
  isOpen,
  language,
  onClose,
  onSpeak,
  onExecuteAction,
}: SanjogAssistantDrawerProps) {
  const isBn = language === 'bn';
  const [messages, setMessages] = useState<AssistantMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const submitPrompt = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      textBn: cleaned,
      textEn: cleaned,
    };
    const reply = generateAssistantReply(cleaned);
    setMessages((prev) => [...prev, userMsg, reply]);
    setInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="assistant-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-[var(--sanjog-surface)] text-[var(--sanjog-ink-primary)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--sanjog-border)] bg-[var(--sanjog-navy-900)] px-5 py-4 text-[#FAF7F0]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D6CCFA]/20 text-[#D6CCFA]">
              <MessageSquareHeart className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="assistant-drawer-title" className="text-xl font-bold">
                {isBn ? 'সঞ্জোগ সহায়ক' : 'Sanjog Assistant'}
              </h2>
              <p className="text-xs text-[#D6CCFA]">
                {isBn
                  ? 'স্থানীয় নির্ধারিত সহায়ক · সাধারণ শিক্ষা ও দিকনির্দেশনা'
                  : 'Local deterministic companion · General guidance only'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'সহায়ক বন্ধ করুন' : 'Close assistant'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl p-4 text-base leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                    : msg.isUrgentSafety
                      ? 'border-2 border-[#B42318] bg-[#FEF3F2] text-[#7A271A]'
                      : 'border border-[var(--sanjog-border)] bg-[var(--sanjog-surface-soft)] text-[var(--sanjog-ink-primary)]'
                }`}
              >
                {msg.role === 'assistant' && msg.badgeBn && (
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                        msg.isUrgentSafety
                          ? 'bg-[#B42318] text-white'
                          : 'bg-[var(--sanjog-lavender-200)] text-[var(--sanjog-navy-900)]'
                      }`}
                    >
                      {msg.isUrgentSafety && <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>{isBn ? msg.badgeBn : msg.badgeEn}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        onSpeak(isBn ? msg.textBn : msg.textEn, isBn ? 'bn-IN' : 'en-IN')
                      }
                      aria-label={isBn ? 'উত্তরটি শুনুন' : 'Listen to reply'}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] px-2.5 py-1 text-xs font-bold text-[var(--sanjog-ink-primary)]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isBn ? 'শুনুন' : 'Listen'}</span>
                    </button>
                  </div>
                )}

                <p>{isBn ? msg.textBn : msg.textEn}</p>

                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {msg.actions.map((act) => (
                      <button
                        key={`${act.kind}-${act.target}`}
                        type="button"
                        onClick={() => {
                          onExecuteAction(act);
                          onClose();
                        }}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold ${
                          act.kind === 'call_helpline'
                            ? 'bg-[#B42318] text-white'
                            : 'bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                        }`}
                      >
                        <span>{isBn ? act.labelBn : act.labelEn}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Quick Questions — expanded on first open, compact horizontal strip once conversation starts */}
        <div className="border-t border-[var(--sanjog-border)] bg-[var(--sanjog-ivory-100)] px-4 py-2.5">
          <p className="mb-1.5 text-xs font-bold text-[var(--sanjog-ink-secondary)]">
            {isBn ? 'এক চাপে জিজ্ঞাসা করুন:' : 'Quick questions:'}
          </p>
          <div
            className={
              messages.length > 1
                ? 'flex gap-2 overflow-x-auto pb-1'
                : 'flex flex-wrap gap-2'
            }
          >
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q.en}
                type="button"
                onClick={() => submitPrompt(isBn ? q.bn : q.en)}
                className={`min-h-[38px] rounded-xl border border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] px-3 py-1.5 text-left text-sm font-semibold text-[var(--sanjog-ink-primary)] hover:border-[var(--sanjog-lavender-500)] ${
                  messages.length > 1 ? 'shrink-0 whitespace-nowrap' : ''
                }`}
              >
                {isBn ? q.bn : q.en}
              </button>
            ))}
          </div>
        </div>

        {/* Input Form (Wispr Flow / Voice Typing Compatible) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(input);
          }}
          className="border-t border-[var(--sanjog-border)] bg-[var(--sanjog-surface)] p-4"
        >
          <label htmlFor="assistant-chat-input" className="sr-only">
            {isBn ? 'আপনার প্রশ্ন লিখুন' : 'Type your question'}
          </label>
          <div className="flex gap-2">
            <input
              id="assistant-chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isBn
                  ? 'এখানে লিখুন বা ভয়েস টাইপ করুন (OTP/পাসওয়ার্ড দেবেন না)...'
                  : 'Type or dictate a question (never share OTPs/passwords)...'
              }
              className="min-h-[48px] flex-1 rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface-soft)] px-4 py-2 text-base text-[var(--sanjog-ink-primary)]"
            />
            <button
              type="submit"
              aria-label={isBn ? 'প্রশ্ন পাঠান' : 'Send question'}
              className="sanjog-primary-btn inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[var(--sanjog-navy-900)] px-4 text-[#FAF7F0]"
            >
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
