import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpeechLocale, VoiceError } from '../types/sanjog';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [altIndex: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onnomatch: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export type MicrophonePhase = 'idle' | 'starting' | 'listening' | 'speech_detected';

function mapRecognitionError(code: string): VoiceError {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return {
        code: 'permission_denied',
        titleBn: 'মাইক্রোফোনের অনুমতি বন্ধ আছে',
        titleEn: 'Microphone permission denied',
        messageBn:
          'ব্রাউজার থেকে মাইক্রোফোন ব্যবহারের অনুমতি দেওয়া হয়নি। অ্যাড্রেস বারের মাইক্রোফোন চিহ্ন থেকে অনুমতি দিন অথবা নিচের বক্সে লিখে জানান।',
        messageEn:
          'Microphone access was blocked. Allow microphone access from your browser address bar, or type your request below.',
      };
    case 'no-speech':
      return {
        code: 'no_speech',
        titleBn: 'কোনো কথা শোনা যায়নি',
        titleEn: 'No speech detected',
        messageBn:
          'আমরা কোনো কণ্ঠস্বর শুনতে পাইনি। একটু কাছে এসে শান্তভাবে ও স্পষ্ট করে আবার বলুন, অথবা নিচে লিখে জানান।',
        messageEn:
          'No speech was heard. Please speak calmly and clearly closer to your device, or type your request instead.',
      };
    case 'audio-capture':
      return {
        code: 'audio_capture',
        titleBn: 'মাইক্রোফোন খুঁজে পাওয়া যায়নি',
        titleEn: 'No microphone found',
        messageBn:
          'এই যন্ত্রে কোনো সক্রিয় মাইক্রোফোন পাওয়া যায়নি। নিচের লেখা বক্সে টাইপ করে সহজেই ভিডিও খুঁজুন।',
        messageEn:
          'No working microphone was detected on this device. You can type your request below instead.',
      };
    case 'network':
      return {
        code: 'network',
        titleBn: 'নেটওয়ার্ক সমস্যার কারণে কথা বোঝা যায়নি',
        titleEn: 'Network issue during speech recognition',
        messageBn:
          'ব্রাউজারের ভয়েস পরিষেবায় ইন্টারনেট সংযোগ প্রয়োজন। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন অথবা নিচে লিখে খুঁজুন।',
        messageEn:
          'Browser speech recognition needs an internet connection. Check your connection and retry, or type below.',
      };
    case 'aborted':
      return {
        code: 'aborted',
        titleBn: 'শোনা থামানো হয়েছে',
        titleEn: 'Listening stopped',
        messageBn: 'মাইক্রোফোন থামানো হয়েছে। আবার কথা বলতে "কথা বলুন" বোতামে চাপ দিন।',
        messageEn: 'Listening was stopped. Press "Speak Now" whenever you are ready.',
      };
    default:
      return {
        code: 'unknown',
        titleBn: 'কথা বুঝতে সাময়িক সমস্যা হয়েছে',
        titleEn: 'Speech recognition error',
        messageBn:
          'বাংলা বা বাংলা-ইংরেজি মিশ্র কথা বুঝতে সাময়িক সমস্যা হয়েছে। ধীরে ও স্পষ্ট করে আবার বলুন অথবা লিখে জানান।',
        messageEn:
          'There was trouble recognizing your speech. Please try again slowly, or type your request below.',
      };
  }
}

export interface UseSpeechRecognitionOptions {
  locale: SpeechLocale;
  onFinalTranscript: (transcript: string, alternatives: string[]) => void;
  onError: (error: VoiceError) => void;
}

export function useSpeechRecognition({
  locale,
  onFinalTranscript,
  onError,
}: UseSpeechRecognitionOptions) {
  const [isSupported, setIsSupported] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [micPhase, setMicPhase] = useState<MicrophonePhase>('idle');
  const [interimTranscript, setInterimTranscript] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const latestTranscriptRef = useRef('');
  const alternativesRef = useRef<string[]>([]);
  const hadErrorRef = useRef(false);
  const manualStopRef = useRef(false);
  const onFinalRef = useRef(onFinalTranscript);
  const onErrorRef = useRef(onError);

  onFinalRef.current = onFinalTranscript;
  onErrorRef.current = onError;

  const clearGuardTimer = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    const SpeechRec =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;
    setIsSupported(Boolean(SpeechRec));

    return () => {
      clearGuardTimer();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
      recognitionRef.current = null;
    };
  }, []);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    clearGuardTimer();
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if already stopped
    }
    setIsListening(false);
    setMicPhase('idle');
  }, []);

  const startListening = useCallback(() => {
    const SpeechRec =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;

    if (!SpeechRec) {
      setIsSupported(false);
      onErrorRef.current({
        code: 'unsupported',
        titleBn: 'এই ব্রাউজারে সরাসরি ভয়েস চেনা সমর্থিত নয়',
        titleEn: 'Voice recognition not supported in this browser',
        messageBn:
          'আপনার ব্রাউজারে সরাসরি মাইক্রোফোন ভয়েস চেনার সুবিধা নেই। অনুগ্রহ করে নিচের লেখা বক্সে বাংলা বা ইংরেজিতে লিখুন অথবা Chrome/Edge ব্যবহার করুন।',
        messageEn:
          'This browser does not support Web Speech recognition. Please use the text box below or open Sanjog in Chrome or Edge.',
      });
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      onErrorRef.current(mapRecognitionError('network'));
      return;
    }

    // Never leave an old recognition instance running in background
    clearGuardTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
    }

    const recognition = new SpeechRec();
    recognition.lang = locale;
    recognition.continuous = false; // Strict single-utterance capture — never listens in background
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    latestTranscriptRef.current = '';
    alternativesRef.current = [];
    hadErrorRef.current = false;
    manualStopRef.current = false;
    setInterimTranscript('');
    setMicPhase('starting');

    // Guard against browser ASR hanging silently
    timeoutRef.current = window.setTimeout(() => {
      try {
        recognition.stop();
      } catch {
        // Ignore
      }
    }, 15000);

    recognition.onstart = () => {
      setIsListening(true);
      setMicPhase('listening');
    };

    recognition.onspeechstart = () => {
      setMicPhase('speech_detected');
    };

    recognition.onspeechend = () => {
      // Single-utterance completion handled in onend
    };

    recognition.onnomatch = () => {
      if (!latestTranscriptRef.current) {
        hadErrorRef.current = true;
        onErrorRef.current(mapRecognitionError('no-speech'));
      }
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let combined = '';
      const altSet = new Set<string>();

      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const primary = result?.[0]?.transcript ?? '';
        combined += primary;

        if (i === event.results.length - 1 && result) {
          const altCount = Math.min(result.length ?? 1, 3);
          for (let k = 0; k < altCount; k += 1) {
            const candidate = (result[k]?.transcript ?? '').trim();
            if (candidate) altSet.add(candidate);
          }
        }
      }

      const trimmed = combined.trim();
      latestTranscriptRef.current = trimmed;
      if (trimmed) {
        altSet.delete(trimmed);
      }
      alternativesRef.current = Array.from(altSet).slice(0, 2);
      setInterimTranscript(trimmed);
      setMicPhase('speech_detected');
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      clearGuardTimer();
      hadErrorRef.current = true;
      setIsListening(false);
      setMicPhase('idle');
      setInterimTranscript('');
      // If user clicked Stop manually and already captured speech, prefer sending transcript instead of abort error
      if (event.error === 'aborted' && manualStopRef.current && latestTranscriptRef.current.trim()) {
        hadErrorRef.current = false;
        return;
      }
      onErrorRef.current(mapRecognitionError(event.error));
    };

    recognition.onend = () => {
      clearGuardTimer();
      setIsListening(false);
      setMicPhase('idle');
      const captured = latestTranscriptRef.current.trim();
      const alternatives = [...alternativesRef.current];
      setInterimTranscript('');
      if (!hadErrorRef.current) {
        if (captured.length > 0) {
          onFinalRef.current(captured, alternatives);
        } else if (!manualStopRef.current) {
          onErrorRef.current(mapRecognitionError('no-speech'));
        }
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      clearGuardTimer();
      setIsListening(false);
      setMicPhase('idle');
      onErrorRef.current(mapRecognitionError('unknown'));
    }
  }, [locale]);

  return {
    isSupported,
    isListening,
    micPhase,
    interimTranscript,
    startListening,
    stopListening,
  };
}
