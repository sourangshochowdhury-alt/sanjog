import { Settings } from 'lucide-react';
import type { LanguageMode, ViewMode } from '../types/sanjog';

interface TopBarProps {
  language: LanguageMode;
  currentView: ViewMode;
  onGoHome: () => void;
  onOpenDemo: () => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
}

export function TopBar({
  language,
  currentView,
  onGoHome,
  onOpenDemo,
  onOpenHelp,
  onOpenSettings,
}: TopBarProps) {
  const isBn = language === 'bn';

  return (
    <header
      className="sticky top-0 z-30 border-b border-[var(--sanjog-border)] bg-[var(--sanjog-ivory-50)]/95 backdrop-blur-md"
      role="banner"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6 lg:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label={isBn ? 'সংযোগ হোম পৃষ্ঠায় যান' : 'Go to Sanjog home'}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-1 text-left text-lg font-bold tracking-tight text-[var(--sanjog-ink-primary)] transition-colors hover:text-[var(--sanjog-lavender-600)] sm:gap-2 sm:text-2xl"
        >
          <span>সংযোগ</span>
          <span className="hidden font-normal opacity-50 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden text-lg font-semibold sm:inline sm:text-xl">Sanjog</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label={isBn ? 'প্রধান নেভিগেশন' : 'Primary navigation'}
          className="flex items-center gap-3 sm:gap-7"
        >
          <button
            type="button"
            onClick={onGoHome}
            aria-current={currentView === 'home' ? 'page' : undefined}
            className={`min-h-[44px] shrink-0 whitespace-nowrap border-b-2 px-1 text-base font-medium transition-colors sm:text-lg ${
              currentView === 'home'
                ? 'border-[var(--sanjog-lavender-600)] text-[var(--sanjog-ink-primary)]'
                : 'border-transparent text-[var(--sanjog-ink-secondary)] hover:text-[var(--sanjog-ink-primary)]'
            }`}
          >
            {isBn ? 'হোম' : 'Home'}
          </button>

          <button
            type="button"
            onClick={onOpenDemo}
            className="min-h-[44px] shrink-0 whitespace-nowrap border-b-2 border-transparent px-1 text-base font-medium text-[var(--sanjog-ink-secondary)] transition-colors hover:border-[var(--sanjog-lavender-500)] hover:text-[var(--sanjog-ink-primary)] sm:text-lg"
          >
            {isBn ? 'ডেমো' : 'Demo'}
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            className="min-h-[44px] shrink-0 whitespace-nowrap border-b-2 border-transparent px-1 text-base font-medium text-[var(--sanjog-ink-secondary)] transition-colors hover:border-[var(--sanjog-lavender-500)] hover:text-[var(--sanjog-ink-primary)] sm:text-lg"
          >
            {isBn ? 'সহায়তা' : 'Help'}
          </button>
        </nav>

        {/* Zone 3: Single primary utility action */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={isBn ? 'সেটিংস খুলুন' : 'Open accessibility settings'}
            className="sanjog-primary-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--sanjog-navy-900)] px-3 py-2 text-base font-semibold text-[var(--sanjog-ivory-50)] transition-colors hover:bg-[var(--sanjog-navy-700)] sm:px-4"
          >
            <Settings className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{isBn ? 'সেটিংস' : 'Settings'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
