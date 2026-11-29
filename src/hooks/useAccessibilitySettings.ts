import { useEffect, useState } from 'react';
import type { AccessibilitySettings } from '../types/sanjog';

const STORAGE_KEY = 'sanjog_accessibility_preferences_v1';

function getDefaultReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const DEFAULT_SETTINGS: AccessibilitySettings = {
  language: 'bn',
  fontSize: 'normal',
  highContrast: false,
  reducedMotion: false,
  speechRate: 1,
  captionsDefault: true,
  speechLocale: 'bn-IN',
};

function loadInitialSettings(): AccessibilitySettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SETTINGS,
        reducedMotion: getDefaultReducedMotion(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
    return {
      language: parsed.language === 'en' ? 'en' : 'bn',
      fontSize:
        parsed.fontSize === 'large' || parsed.fontSize === 'xlarge' ? parsed.fontSize : 'normal',
      highContrast: Boolean(parsed.highContrast),
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : getDefaultReducedMotion(),
      speechRate:
        parsed.speechRate === 0.75 || parsed.speechRate === 1.25 ? parsed.speechRate : 1,
      captionsDefault:
        typeof parsed.captionsDefault === 'boolean' ? parsed.captionsDefault : true,
      speechLocale: parsed.speechLocale === 'en-IN' ? 'en-IN' : 'bn-IN',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useAccessibilitySettings() {
  const [settings, setSettings] = useState<AccessibilitySettings>(loadInitialSettings);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-font-scale', settings.fontSize);
    root.lang = settings.language;
    root.classList.toggle('high-contrast', settings.highContrast);
    root.classList.toggle('reduced-motion', settings.reducedMotion);

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota / privacy mode errors gracefully
    }
  }, [settings]);

  const updateSettings = (patch: Partial<AccessibilitySettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const resetSettings = () => {
    setSettings({
      ...DEFAULT_SETTINGS,
      reducedMotion: getDefaultReducedMotion(),
    });
  };

  return { settings, updateSettings, resetSettings };
}
