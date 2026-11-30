import {
  Bookmark,
  BookOpen,
  Calculator,
  Headphones,
  Home,
  MessageCircle,
  MessageSquareHeart,
  PlayCircle,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import type { LanguageMode, ViewMode } from '../types/sanjog';

export type TopNavTarget =
  | 'home'
  | 'results'
  | 'listen'
  | 'tools'
  | 'learn'
  | 'meta'
  | 'safety'
  | 'library';

interface TopBarProps {
  language: LanguageMode;
  currentView: ViewMode;
  onNavigate: (view: TopNavTarget) => void;
  onOpenAssistant: () => void;
  onOpenDemo: () => void;
  onOpenSettings: () => void;
}

export function TopBar({
  language,
  currentView,
  onNavigate,
  onOpenAssistant,
  onOpenDemo,
  onOpenSettings,
}: TopBarProps) {
  const isBn = language === 'bn';

  const navItems: Array<{
    id: TopNavTarget;
    labelBn: string;
    labelEn: string;
    isActive: boolean;
    Icon: typeof Home;
  }> = [
    {
      id: 'home',
      labelBn: 'হোম',
      labelEn: 'Home',
      isActive: currentView === 'home',
      Icon: Home,
    },
    {
      id: 'results',
      labelBn: 'দেখুন',
      labelEn: 'Watch',
      isActive: currentView === 'results' || currentView === 'player',
      Icon: PlayCircle,
    },
    {
      id: 'listen',
      labelBn: 'শুনুন',
      labelEn: 'Listen',
      isActive: currentView === 'listen',
      Icon: Headphones,
    },
    {
      id: 'tools',
      labelBn: 'সরঞ্জাম',
      labelEn: 'Tools',
      isActive: currentView === 'tools',
      Icon: Calculator,
    },
    {
      id: 'learn',
      labelBn: 'শিখুন',
      labelEn: 'Learn',
      isActive: currentView === 'learn' || currentView === 'lesson',
      Icon: BookOpen,
    },
    {
      id: 'meta',
      labelBn: 'যোগাযোগ',
      labelEn: 'Meta',
      isActive: currentView === 'meta',
      Icon: MessageCircle,
    },
    {
      id: 'safety',
      labelBn: 'নিরাপত্তা',
      labelEn: 'Safety',
      isActive: currentView === 'safety',
      Icon: ShieldAlert,
    },
    {
      id: 'library',
      labelBn: 'সংগ্রহ',
      labelEn: 'Library',
      isActive: currentView === 'library',
      Icon: Bookmark,
    },
  ];

  return (
    <header
      className="sticky top-0 z-30 border-b border-[var(--sanjog-border)] bg-[var(--sanjog-ivory-50)]/95 backdrop-blur-md"
      role="banner"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label={isBn ? 'সংযোগ হোম পৃষ্ঠায় যান' : 'Go to Sanjog home'}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-1 text-left text-lg font-bold tracking-tight text-[var(--sanjog-ink-primary)] transition-colors hover:text-[var(--sanjog-lavender-600)] sm:gap-2 sm:text-2xl"
        >
          <span>সংযোগ</span>
          <span className="hidden font-normal opacity-50 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden text-lg font-semibold sm:inline sm:text-xl">Sanjog</span>
        </button>

        {/* Zone 2: Desktop Primary Navigation */}
        <nav
          aria-label={isBn ? 'প্রধান নেভিগেশন' : 'Primary navigation'}
          className="hidden items-center gap-3 lg:flex xl:gap-5"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={item.isActive ? 'page' : undefined}
              className={`min-h-[44px] shrink-0 whitespace-nowrap border-b-2 px-1 text-sm font-bold transition-colors xl:text-base ${
                item.isActive
                  ? 'border-[var(--sanjog-lavender-600)] text-[var(--sanjog-ink-primary)]'
                  : 'border-transparent text-[var(--sanjog-ink-secondary)] hover:text-[var(--sanjog-ink-primary)]'
              }`}
            >
              {isBn ? item.labelBn : item.labelEn}
            </button>
          ))}
        </nav>

        {/* Zone 3: Companion Assistant, Demo & Settings */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenAssistant}
            aria-label={isBn ? 'সঞ্জোগ সহায়ক খুলুন' : 'Open Sanjog Assistant'}
            className="sanjog-secondary-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--sanjog-lavender-500)] bg-[var(--sanjog-lavender-200)]/60 px-2.5 py-2 text-sm font-bold text-[var(--sanjog-navy-900)] transition-colors hover:bg-[var(--sanjog-lavender-200)] sm:px-3.5 sm:text-base"
          >
            <MessageSquareHeart className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">{isBn ? 'সহায়ক' : 'Assistant'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDemo}
            className="sanjog-secondary-btn inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-[var(--sanjog-border-strong)] bg-[var(--sanjog-surface)] px-2.5 py-2 text-sm font-semibold text-[var(--sanjog-ink-primary)] hover:bg-[var(--sanjog-surface-soft)] sm:px-3.5 sm:text-base"
          >
            {isBn ? 'ডেমো' : 'Demo'}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={isBn ? 'সেটিংস খুলুন' : 'Open accessibility settings'}
            className="sanjog-primary-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--sanjog-navy-900)] px-2.5 py-2 text-sm font-semibold text-[var(--sanjog-ivory-50)] transition-colors hover:bg-[var(--sanjog-navy-700)] sm:px-3.5 sm:text-base"
          >
            <Settings className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{isBn ? 'সেটিংস' : 'Settings'}</span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Primary Navigation Strip (4×2 clean grid so 320px/360px/390px never crowd) */}
      <nav
        aria-label={isBn ? 'মোবাইল নেভিগেশন' : 'Mobile navigation'}
        className="border-t border-[var(--sanjog-border)] bg-[var(--sanjog-ivory-100)] px-2 py-1.5 lg:hidden"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-4 gap-1 sm:grid-cols-8">
          {navItems.map((item) => {
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={item.isActive ? 'page' : undefined}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-xs font-bold transition-colors ${
                  item.isActive
                    ? 'bg-[var(--sanjog-navy-900)] text-[#FAF7F0]'
                    : 'text-[var(--sanjog-ink-secondary)] hover:bg-[var(--sanjog-surface)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{isBn ? item.labelBn : item.labelEn}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
