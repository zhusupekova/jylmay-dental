import { HUSHBAY_CONFIG, CHAPTERS } from '../data/hushbayConfig';

interface HushbayHeaderProps {
  currentChapter: number;
  dark: boolean;
  inPartB: boolean;
  onLogoClick: () => void;
  onGoTreatments: () => void;
  onGoPracticalSection: (id: 'prices' | 'visit') => void;
  onOpenBooking: (reason?: string) => void;
}

export function HushbayHeader({
  currentChapter,
  dark,
  inPartB,
  onLogoClick,
  onGoTreatments,
  onGoPracticalSection,
  onOpenBooking,
}: HushbayHeaderProps) {
  const isDark = dark && !inPartB;
  const progressPct = inPartB ? 100 : ((currentChapter + 1) / CHAPTERS.length) * 100;

  return (
    <header
      style={{
        color: isDark ? '#efeae0' : '#1d1f1d',
        backgroundColor: inPartB
          ? 'rgba(245,239,227,.97)'
          : isDark
            ? 'rgba(18,34,30,.72)'
            : 'rgba(251,253,253,.74)',
        borderBottomColor: isDark ? 'rgba(255,255,255,.1)' : 'rgba(20,36,42,.08)',
      }}
      className="fixed inset-x-0 top-0 z-60 flex h-[72px] items-center justify-between gap-8 border-b px-[var(--padx)] transition-colors duration-500"
    >
      {/* Zone 1: Single-line brand mark */}
      <button
        type="button"
        onClick={onLogoClick}
        className="flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap border-0 bg-transparent p-0 text-inherit focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2f7a60]"
        aria-label="JYLMAY — на главный экран"
      >
        <span className="block h-6 w-6 shrink-0">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-full w-full"
          >
            <path d="M7 3.6C4.6 3.6 3 5.4 3 7.9c0 2.4.7 4 1.4 5.7.6 1.5.8 3.3 1.3 5 .3 1.1.8 1.6 1.4 1.6.7 0 1.1-.6 1.4-1.8l.6-2.5c.3-1.1 1-1.6 2.9-1.6s2.6.5 2.9 1.6l.6 2.5c.3 1.2.7 1.8 1.4 1.8.6 0 1.1-.5 1.4-1.6.5-1.7.7-3.5 1.3-5 .7-1.7 1.4-3.3 1.4-5.7 0-2.5-1.6-4.3-4-4.3-1.5 0-2.5.6-3.5 1.2-.6.3-1.2.5-2 .5s-1.4-.2-2-.5C9.5 4.2 8.5 3.6 7 3.6z" />
            <path d="M5.2 10.1c1.1-.9 2.2-.9 3.3 0s2.2.9 3.3 0 2.2-.9 3.3 0 2.2.9 3.3 0" />
          </svg>
        </span>
        <span className="font-serif-display text-[26px] font-medium tracking-[0.02em] sm:text-[29px]">
          {HUSHBAY_CONFIG.brand.shortName}
        </span>
      </button>

      {/* Zone 2: Clean single-line text nav */}
      <nav
        aria-label="Основная навигация"
        className="hidden items-center gap-7 text-[15px] font-medium md:flex"
      >
        <button
          type="button"
          onClick={onGoTreatments}
          className="flex min-h-[44px] shrink-0 cursor-pointer items-center whitespace-nowrap border-0 bg-transparent p-0 text-inherit underline-offset-4 transition-colors duration-150 hover:text-[#4f7356] hover:underline"
        >
          Услуги
        </button>
        <button
          type="button"
          onClick={() => onGoPracticalSection('prices')}
          className="flex min-h-[44px] shrink-0 cursor-pointer items-center whitespace-nowrap border-0 bg-transparent p-0 text-inherit underline-offset-4 transition-colors duration-150 hover:text-[#4f7356] hover:underline"
        >
          Тарифы
        </button>
        <button
          type="button"
          onClick={() => onGoPracticalSection('visit')}
          className="flex min-h-[44px] shrink-0 cursor-pointer items-center whitespace-nowrap border-0 bg-transparent p-0 text-inherit underline-offset-4 transition-colors duration-150 hover:text-[#4f7356] hover:underline"
        >
          Адрес
        </button>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={() => onOpenBooking()}
          className="flex min-h-[44px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border-0 bg-[#9fdcc3] px-5 text-[15px] font-semibold text-[#1d3a2f] transition-colors duration-150 hover:bg-[#8bd2b5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7a60]"
        >
          Записаться
        </button>
      </div>

      {/* Subtle hairline story progress indicator */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-transparent"
      >
        <div
          className="h-full transition-[width] duration-500 ease-out"
          style={{
            width: `${progressPct}%`,
            backgroundColor: isDark ? '#8ff0d0' : '#2f7a60',
          }}
        />
      </div>
    </header>
  );
}
