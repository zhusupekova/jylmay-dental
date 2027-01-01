import { useEffect, useState, type ReactNode } from 'react';
import { HUSHBAY_CONFIG } from '../data/hushbayConfig';
import type { RepairStep, TreatmentPreviewId } from '../three/ToothStage';

interface StoryChaptersProps {
  chapter: number;
  isCalm: boolean;
  breatheProgress: number;
  isInhaling: boolean;
  waitingAlert: boolean;
  repairStep: RepairStep;
  activeTreatment: TreatmentPreviewId;
  onHoldStart: () => void;
  onHoldEnd: () => void;
  onOpenBooking: (reason?: string) => void;
  onSelectRepairStep: (step: RepairStep) => void;
  onHoverTreatment: (id: TreatmentPreviewId) => void;
  onGoPriceRow: (id: string) => void;
  onOpenPartB: () => void;
  onBookCelebration: () => void;
}

const REPAIR_STEPS: { id: RepairStep; label: string; hint: string }[] = [
  { id: 'numb', label: 'Гель', hint: 'Тёплый обезболивающий гель до укола — вы ничего не почувствуете.' },
  { id: 'clean', label: 'Очистка', hint: 'Мягко убираем только повреждённые ткани без лишнего давления.' },
  { id: 'fill', label: 'Пломба', hint: 'Подбираем оттенок A2 точно в цвет вашей натуральной эмали.' },
  { id: 'seal', label: 'Засветка', hint: '10 секунд мягкого синего света — и зуб снова как новый.' },
];

const CARD_ICONS: Record<string, ReactNode> = {
  fill: (
    <svg viewBox="0 0 40 40" className="h-8 w-8">
      <circle cx="20" cy="20" r="11" fill="none" stroke="#3f6b55" strokeWidth="2.4" />
      <circle cx="20" cy="20" r="4.5" fill="#3f6b55" />
    </svg>
  ),
  white: (
    <svg viewBox="0 0 40 40" className="h-8 w-8">
      <path
        d="M18 4 C19 14 22 17 32 18 C22 19 19 22 18 32 C17 22 14 19 4 18 C14 17 17 14 18 4 Z"
        fill="#3f6b55"
      />
    </svg>
  ),
  align: (
    <svg viewBox="0 0 48 24" className="h-8 w-10">
      <path
        d="M3 20 C3 8 9 8 9 14 C9 8 15 8 15 14 C15 8 21 8 21 14 C21 8 27 8 27 14 C27 8 33 8 33 14 C33 8 39 8 39 14 C39 8 45 8 45 20"
        stroke="#3f6b55"
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  ),
  implant: (
    <svg viewBox="0 0 24 40" className="h-8 w-5.5">
      <path
        d="M6 3 L18 3 M5 10 L19 8 M6 17 L18 15 M7 24 L17 22 M8 31 L16 29 M10 37 L14 36"
        stroke="#3f6b55"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  ),
  canal: (
    <svg viewBox="0 0 32 40" className="h-8 w-6.5">
      <path
        d="M6 4 C6 14 10 18 10 36 M26 4 C26 14 22 18 22 36 M6 4 C12 8 20 8 26 4"
        stroke="#3f6b55"
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  ),
  crown: (
    <svg viewBox="0 0 40 32" className="h-7.5 w-9">
      <path
        d="M4 26 L4 10 L12 18 L20 6 L28 18 L36 10 L36 26 Z"
        stroke="#3f6b55"
        strokeWidth="2.4"
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

export function StoryChapters({
  chapter,
  isCalm,
  breatheProgress,
  isInhaling,
  waitingAlert,
  repairStep,
  activeTreatment,
  onHoldStart,
  onHoldEnd,
  onOpenBooking,
  onSelectRepairStep,
  onHoverTreatment,
  onGoPriceRow,
  onOpenPartB,
  onBookCelebration,
}: StoryChaptersProps) {
  const [cureCount, setCureCount] = useState(10);
  const [clockSec, setClockSec] = useState(0);

  // Clock ticking in Ch 02
  useEffect(() => {
    if (chapter !== 1) return;
    const id = setInterval(() => setClockSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [chapter]);

  // 10s Curing light countdown during Ch 04 Seal
  useEffect(() => {
    if (chapter !== 3 || repairStep !== 'seal') {
      setCureCount(10);
      return;
    }
    setCureCount(10);
    const id = setInterval(() => {
      setCureCount((c) => (c > 0 ? c - 1 : 0));
    }, 350);
    return () => clearInterval(id);
  }, [chapter, repairStep]);

  const cardTreatments = HUSHBAY_CONFIG.treatments.filter((t) => t.card);
  const ringCircumference = 125.7;
  const dashOffset = ringCircumference * (1 - (isCalm && !isInhaling ? 1 : breatheProgress));

  const breatheLabel = isInhaling
    ? 'Медленный вдох...'
    : isCalm
      ? 'Спокойнее — подержите ещё раз'
      : 'Удерживайте и дышите';

  const activeRepairMeta = REPAIR_STEPS.find((r) => r.id === repairStep) ?? REPAIR_STEPS[0];

  return (
    <main className="relative h-full w-full overflow-hidden">
      {/* 01 BREATHE */}
      <section
        aria-labelledby="lh1"
        aria-hidden={chapter !== 0}
        className={`absolute inset-0 flex flex-col overflow-hidden pt-[calc(var(--hdr)+16px)] transition-opacity duration-500 ${
          chapter === 0 ? 'pointer-events-auto z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
        }`}
        style={{
          background: 'linear-gradient(180deg, #dfecf2 0%, #eef5f8 52%, #fbfdfd 100%)',
        }}
      >
        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between px-[var(--padx)] pb-8 lg:flex-row lg:items-center lg:pb-12">
          {/* Left Column */}
          <div className="flex w-full max-w-[560px] flex-col gap-4 lg:gap-5">
            <div className="text-[14px] font-medium text-[#3b4b51]">
              Бишкек, ул. Токтогула, 125 · Открыты сегодня, есть экстренные окна
            </div>

            <h1
              id="lh1"
              className="font-serif-display m-0 text-[clamp(44px,5.6vw,84px)] font-normal leading-[0.95] tracking-[-0.02em] text-[#13252c]"
              style={{ textWrap: 'balance' }}
            >
              <span className="block">Боитесь идти</span>
              <span className="block">к стоматологу?</span>
              <em className="relative block text-[#2f7a60]">
                <span
                  className={`inline-block transition-opacity duration-500 ${
                    isCalm ? 'opacity-0' : 'opacity-100'
                  }`}
                >
                  Он тоже.
                </span>
                <span
                  aria-hidden={!isCalm}
                  className={`absolute left-0 top-0 inline-block transition-opacity duration-500 ${
                    isCalm ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  Уже спокойнее.
                </span>
              </em>
            </h1>

            <p className="m-0 max-w-[38ch] text-[clamp(15px,1.2vw,18px)] leading-[1.5] text-[#3b4b51]">
              {HUSHBAY_CONFIG.brand.description}
            </p>

            {/* Quick-Book Card */}
            <div
              className="flex flex-col gap-3.5 rounded-[22px] border border-[rgba(23,56,66,.1)] bg-white p-5"
              style={{ boxShadow: '0 30px 60px -36px rgba(23,56,66,.35)' }}
            >
              <h2 className="m-0 text-[17px] font-semibold text-[#13252c]">
                Что вас беспокоит?
              </h2>
              <div className="no-scrollbar flex gap-2.5 overflow-x-auto py-0.5">
                <button
                  type="button"
                  onClick={() => onOpenBooking('emergency')}
                  className="flex min-h-[42px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border-[1.5px] border-[#e59a85] bg-[#fdebe4] px-4 text-[14px] font-semibold text-[#9c3a22] transition-all duration-150 hover:brightness-95"
                >
                  Болит сегодня
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBooking('checkup')}
                  className="flex min-h-[42px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border-[1.5px] border-[rgba(23,56,66,.2)] bg-white px-4 text-[14px] font-medium text-[#173842] transition-all duration-150 hover:border-[#2f7a60]"
                >
                  Осмотр и чистка
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBooking('white')}
                  className="flex min-h-[42px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border-[1.5px] border-[rgba(23,56,66,.2)] bg-white px-4 text-[14px] font-medium text-[#173842] transition-all duration-150 hover:border-[#2f7a60]"
                >
                  Отбеливание
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBooking('other')}
                  className="flex min-h-[42px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border-[1.5px] border-[rgba(23,56,66,.2)] bg-white px-4 text-[14px] font-medium text-[#173842] transition-all duration-150 hover:border-[#2f7a60]"
                >
                  Другое
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(23,56,66,.1)] pt-2.5 text-[14px] text-[#4f6066]">
                <span className="tabular-nums">Ближайшее окно: сегодня в 14:30</span>
                <a
                  href={HUSHBAY_CONFIG.contact.phoneHref}
                  className="font-semibold text-[#173842] underline decoration-1 underline-offset-4 hover:text-[#2f7a60] tabular-nums"
                >
                  {HUSHBAY_CONFIG.contact.phone}
                </a>
              </div>
            </div>

            <div className="hidden flex-wrap gap-x-4 gap-y-1 text-[13px] text-[#4f6066] sm:flex">
              <span>
                Рейтинг {HUSHBAY_CONFIG.rating.score} ★ ({HUSHBAY_CONFIG.rating.count} отзывов)
              </span>
              <span aria-hidden="true">·</span>
              <span>Анестезия всегда первой</span>
              <span aria-hidden="true">·</span>
              <span>Mbank / O!Деньги / Рассрочка</span>
            </div>
          </div>

          {/* Right Column: Breathe Wordmark + Breath Ring + Hold Button */}
          <div className="relative flex flex-1 flex-col items-center justify-end pb-2 lg:h-full lg:justify-between lg:pt-2">
            <span
              aria-hidden="true"
              className="font-serif-display pointer-events-none hidden select-none text-[clamp(72px,10vw,148px)] leading-[0.9] tracking-[-0.03em] text-[#173842] opacity-90 lg:block"
            >
              Выдохни.
            </span>

            {/* Mint Breathing Halo */}
            <div
              aria-hidden="true"
              style={{
                transform: `scale(${0.86 + breatheProgress * 0.28})`,
                borderColor: 'rgba(110,190,160,.45)',
                background: isInhaling
                  ? 'radial-gradient(circle, rgba(159,220,195,.58) 0%, rgba(220,244,234,.22) 64%, rgba(220,244,234,0) 74%)'
                  : 'radial-gradient(circle, rgba(220,244,234,.5) 0%, rgba(220,244,234,.16) 62%, rgba(220,244,234,0) 71%)',
              }}
              className="pointer-events-none absolute top-1/2 hidden h-[42vh] w-[42vh] -translate-y-1/2 rounded-full border-[1.5px] transition-transform duration-150 lg:block"
            />

            {/* Hold to breathe Pill Button */}
            <div className="relative z-30 mt-4 lg:mt-auto">
              <button
                type="button"
                onPointerDown={onHoldStart}
                onPointerUp={onHoldEnd}
                onPointerLeave={onHoldEnd}
                onPointerCancel={onHoldEnd}
                onKeyDown={(e) => {
                  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    e.preventDefault();
                    onHoldStart();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    onHoldEnd();
                  }
                }}
                className="flex min-h-[56px] cursor-pointer select-none items-center gap-3 rounded-full border-0 bg-white/95 py-1.5 pl-1.5 pr-6 text-[#173842] shadow-[0_14px_30px_-16px_rgba(23,56,66,.5),inset_0_0_0_1px_rgba(23,56,66,.08)] transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#3c8f72]"
              >
                <span className="relative block h-11 w-11 shrink-0">
                  <svg
                    viewBox="0 0 44 44"
                    width="44"
                    height="44"
                    aria-hidden="true"
                    className="-rotate-90"
                  >
                    <circle
                      cx="22"
                      cy="22"
                      r="20"
                      fill="#e3f4ec"
                      stroke="rgba(60,143,114,.2)"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx="22"
                      cy="22"
                      r="20"
                      fill="none"
                      stroke="#3c8f72"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    aria-hidden="true"
                    className="absolute left-[11px] top-[11px]"
                    fill="none"
                    stroke="#2f6f58"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3v8M12 11c-1.4-.9-2.9-.8-3.9.9C6.7 14.5 5 17.4 5 19.3c0 1 .9 1.6 1.9 1.3 2-.6 3.9-2 4.4-4.6M12 11c1.4-.9 2.9-.8 3.9.9 1.4 2.6 3.1 5.5 3.1 7.4 0 1-.9 1.6-1.9 1.3-2-.6-3.9-2-4.4-4.6" />
                  </svg>
                </span>
                <span className="whitespace-nowrap text-[15px] font-semibold tracking-[0.01em]">
                  {breatheLabel}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 02 WAITING ROOM */}
      <section
        aria-labelledby="lh2"
        aria-hidden={chapter !== 1}
        className={`absolute inset-0 flex flex-col overflow-hidden bg-[#e8edf0] pt-[calc(var(--hdr)+16px)] transition-opacity duration-500 ${
          chapter === 1 ? 'pointer-events-auto z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
        }`}
      >
        {/* Architectural wall molding & soft window glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[76%] h-px bg-[#c4cdd2]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 top-[76%] bg-gradient-to-b from-[#d3dadd] to-[#cbd3d7]"
        />

        {/* ECG Heartbeat Line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[48%] top-[70%] hidden h-11 w-[40vw] overflow-hidden lg:block"
        >
          <div className="animate-ecg flex h-full w-[200%]">
            {[0, 1].map((k) => (
              <svg key={k} viewBox="0 0 240 40" preserveAspectRatio="none" className="h-full w-1/2">
                <path
                  d="M0 20 L30 20 L36 12 L42 28 L48 4 L54 36 L60 20 L90 20 L96 14 L102 26 L108 20 L150 20 L156 10 L162 32 L168 2 L174 38 L180 20 L210 20 L216 15 L222 25 L228 20 L240 20"
                  stroke="#e2584f"
                  strokeWidth="1.4"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            ))}
          </div>
        </div>

        {/* Teal Waiting Room Armchair SVG */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[66%] top-[66%] hidden w-[290px] -translate-x-1/2 -translate-y-1/2 lg:block"
        >
          <svg viewBox="0 0 300 300" className="block h-auto w-full overflow-visible">
            <defs>
              <linearGradient id="chb" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#4d8c97" />
                <stop offset="1" stopColor="#3c7481" />
              </linearGradient>
              <linearGradient id="chs" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#4a8792" />
                <stop offset="1" stopColor="#376c78" />
              </linearGradient>
            </defs>
            <rect x="48" y="8" width="204" height="196" rx="42" fill="url(#chb)" />
            <rect x="24" y="180" width="252" height="62" rx="20" fill="url(#chs)" />
            <rect x="6" y="126" width="50" height="122" rx="24" fill="#5596a1" />
            <rect x="244" y="126" width="50" height="122" rx="24" fill="#467f8b" />
            <rect x="40" y="246" width="12" height="38" rx="3" fill="#2a3135" />
            <rect x="248" y="246" width="12" height="38" rx="3" fill="#2a3135" />
          </svg>
        </div>

        {/* Analog Clock */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute right-[12%] top-[16%] hidden h-[110px] w-[110px] lg:block ${
            waitingAlert ? 'animate-bounce' : ''
          }`}
        >
          <div className="relative h-full w-full rounded-full border-[5px] border-[#1f2224] bg-white shadow-lg">
            <div
              className="absolute left-[calc(50%-2px)] bottom-1/2 h-[24%] w-1 origin-bottom rounded bg-[#1f2224]"
              style={{ transform: 'rotate(310deg)' }}
            />
            <div
              className="absolute left-[calc(50%-1.5px)] bottom-1/2 h-[36%] w-[3px] origin-bottom rounded bg-[#1f2224]"
              style={{ transform: `rotate(${45 + clockSec * 0.5}deg)` }}
            />
            <div
              className="absolute left-[calc(50%-0.5px)] bottom-1/2 h-[40%] w-[1px] origin-bottom bg-[#e04a3f]"
              style={{ transform: `rotate(${clockSec * 6}deg)` }}
            />
            <div className="absolute left-[calc(50%-4px)] top-[calc(50%-4px)] h-2 w-2 rounded-full bg-[#e04a3f]" />
          </div>
          {waitingAlert && (
            <div className="absolute -inset-5 rounded-full border-2 border-dashed border-[#1f2224]/35" />
          )}
        </div>

        {/* Left Copy */}
        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] items-center px-[var(--padx)]">
          <div className="flex max-w-[520px] flex-col gap-5">
            <div className="text-[13px] font-medium tracking-[0.06em] text-[#5f6a70]">
              Зона ожидания
            </div>
            <h2
              id="lh2"
              className="font-serif-display m-0 text-[clamp(44px,6vw,92px)] font-normal leading-[0.94] tracking-[-0.025em] text-[#1b1d1f]"
              style={{ textWrap: 'balance' }}
            >
              <span className="block">Присаживайтесь.</span>
              <em className="block text-[#3c7481]">Выдохните.</em>
            </h2>
            <p className="m-0 text-[clamp(16px,1.4vw,20px)] text-[#566066]">
              Тёплый чай с чабрецом, тишина и никакого запаха больницы.
            </p>
            <div className="font-mono-hud inline-flex flex-col gap-1.5 self-start rounded-xl bg-[#15171a] px-4.5 py-3 text-[14px] tracking-[0.06em] shadow-md">
              <div className="flex flex-wrap gap-x-5 gap-y-1 tabular-nums">
                <span className="text-[#ff5a4e]" style={{ textShadow: '0 0 8px rgba(255,90,78,.6)' }}>
                  В КАБИНЕТЕ: {waitingAlert ? '046' : '044'}
                </span>
                <span className="text-[#f2c94c]" style={{ textShadow: '0 0 8px rgba(242,201,76,.6)' }}>
                  ТАЛОН 047
                </span>
              </div>
              <span
                className="text-[12px] text-[#7fe3c4]"
                style={{ textShadow: '0 0 8px rgba(127,227,196,.55)' }}
              >
                СЕЙЧАС ИГРАЕТ: ШУМ ИССЫК-КУЛЯ
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 03 DIAGNOSE */}
      <section
        aria-labelledby="lh3"
        aria-hidden={chapter !== 2}
        className={`absolute inset-0 flex flex-col overflow-hidden pt-[calc(var(--hdr)+16px)] transition-opacity duration-500 ${
          chapter === 2 ? 'pointer-events-auto z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
        }`}
        style={{
          backgroundColor: '#EAF2F6',
          backgroundImage:
            'radial-gradient(circle at 61% 14%, rgba(255,255,255,.95), rgba(255,255,255,0) 40%), radial-gradient(rgba(60,100,130,.16) 1.2px, transparent 1.5px)',
          backgroundSize: '100% 100%, 28px 28px',
        }}
      >
        {/* Dark X-Ray Panel with HUD Readouts */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[6%] top-[14%] hidden h-[78%] w-[52vw] overflow-hidden rounded-[28px] shadow-2xl lg:block"
          style={{
            backgroundColor: '#0B1E33',
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(95,208,255,.08) 0 1px, transparent 1px 44px), repeating-linear-gradient(90deg, rgba(95,208,255,.08) 0 1px, transparent 1px 44px), radial-gradient(circle at 38% 50%, rgba(70,184,255,.22), rgba(70,184,255,0) 52%)',
          }}
        >
          {/* Corner reticles */}
          <span className="absolute left-5 top-5 h-5 w-5 border-l-2 border-t-2 border-[#7fe3ff]/45" />
          <span className="absolute right-5 top-5 h-5 w-5 border-r-2 border-t-2 border-[#7fe3ff]/45" />
          <span className="absolute bottom-5 left-5 h-5 w-5 border-b-2 border-l-2 border-[#7fe3ff]/45" />
          <span className="absolute bottom-5 right-5 h-5 w-5 border-b-2 border-r-2 border-[#7fe3ff]/45" />

          <div className="font-mono-hud absolute left-[6%] top-[8%] flex items-center gap-2.5 text-[12px] tracking-[0.06em] text-[#7fe3ff] tabular-nums">
            <span className="h-[1px] w-6 bg-[#7fe3ff]" />
            <span>ДОЗА</span>
            <b className="font-medium text-white">0.012 mSv</b>
          </div>
          <div className="font-mono-hud absolute left-[62%] top-[18%] flex items-center gap-2.5 text-[12px] tracking-[0.06em] text-[#7fe3ff] tabular-nums">
            <span className="h-[1px] w-6 bg-[#7fe3ff]" />
            <span>ГЛУБИНА</span>
            <b className="font-medium text-white">1.4мм</b>
          </div>
          <div className="font-mono-hud absolute left-[64%] top-[28%] flex items-center gap-2.5 text-[12px] tracking-[0.06em] text-[#7fe3ff]">
            <span className="h-[1px] w-6 bg-[#7fe3ff]" />
            <span>ЭМАЛЬ</span>
            <b className="font-medium text-[#8ff0d0]">✓ ЦЕЛА</b>
          </div>
          <div className="font-mono-hud absolute left-[63%] top-[38%] flex items-center gap-2.5 text-[12px] tracking-[0.06em] text-[#7fe3ff]">
            <span className="h-[1px] w-6 bg-[#7fe3ff]" />
            <span>ПУЛЬПА</span>
            <b className="font-medium text-[#8ff0d0]">В НОРМЕ</b>
          </div>
          <div className="font-mono-hud absolute bottom-[8%] left-[6%] flex items-center gap-2.5 text-[12px] tracking-[0.06em] text-[#7fe3ff] tabular-nums">
            <span className="h-[1px] w-6 bg-[#7fe3ff]" />
            <span>ПЛОТНОСТЬ</span>
            <b className="font-medium text-white">88%</b>
          </div>
          <div className="font-mono-hud absolute bottom-[8%] right-[6%] rounded-lg bg-[#16222b] px-3 py-2 text-[12px] tracking-[0.05em] text-[#eaf2f6] ring-1 ring-white/15">
            Кариес — справа сверху
          </div>
        </div>

        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] items-center px-[var(--padx)]">
          <div className="flex max-w-[470px] flex-col gap-5">
            <div className="text-[13px] font-medium tracking-[0.06em] text-[#456273]">
              Диагностика
            </div>
            <h2
              id="lh3"
              className="font-serif-display m-0 text-[clamp(46px,6.2vw,106px)] font-normal leading-[0.94] tracking-[-0.025em] text-[#16222b]"
              style={{ textWrap: 'balance' }}
            >
              <span className="block">Точный взгляд.</span>
              <em className="block text-[#2f6f8f]">Видно всё.</em>
            </h2>
            <p className="m-0 text-[clamp(16px,1.4vw,20px)] leading-[1.48] text-[#45606e]">
              Зеркало, мягкий осмотр и цифровой снимок с минимальной дозой — лечим только то, что действительно нужно.
            </p>
          </div>
        </div>
      </section>

      {/* 04 REPAIR */}
      <section
        aria-labelledby="lh4"
        aria-hidden={chapter !== 3}
        className={`absolute inset-0 flex flex-col overflow-hidden bg-[#16302B] pt-[calc(var(--hdr)+16px)] transition-opacity duration-500 ${
          chapter === 3 ? 'pointer-events-auto z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
        }`}
      >
        {/* Warm Lamp Halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[66%] top-1/2 hidden h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full lg:block"
          style={{
            background:
              'radial-gradient(circle, rgba(255,246,226,.2) 0%, rgba(255,246,226,0) 62%)',
          }}
        />

        {/* Shade & Curing Countdown Overlays */}
        {repairStep === 'fill' && (
          <div className="font-mono-hud pointer-events-none absolute left-[66%] top-[24%] z-30 hidden -translate-x-1/2 rounded-full bg-[#fbf9f4] px-3.5 py-1.5 text-[13px] tracking-[0.04em] text-[#1e3d37] shadow-lg lg:block">
            A2 — точный тон
          </div>
        )}
        {repairStep === 'seal' && (
          <div
            className="font-mono-hud pointer-events-none absolute left-[76%] top-[26%] z-30 hidden text-[28px] font-medium text-[#bfe0ff] tabular-nums lg:block"
            style={{ textShadow: '0 0 14px rgba(90,169,255,.9)' }}
          >
            {cureCount}с
          </div>
        )}

        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] items-center px-[var(--padx)]">
          <div className="flex max-w-[500px] flex-col gap-5">
            <div className="text-[13px] font-medium tracking-[0.06em] text-[#9dbdb2]">
              Лечение
            </div>
            <h2
              id="lh4"
              className="font-serif-display m-0 text-[clamp(46px,6vw,108px)] font-normal leading-[0.94] tracking-[-0.025em] text-[#eef3ef]"
              style={{ textWrap: 'balance' }}
            >
              <span className="block">Вылечим сегодня.</span>
              <em className="block text-[#8ff0d0]">Бережно.</em>
            </h2>
            <p className="m-0 text-[clamp(16px,1.4vw,20px)] leading-[1.48] text-[#c4d4cd]">
              Сначала аппликационный гель. Затем пломба в цвет эмали и засветка — всё за один спокойный визит.
            </p>

            {/* 4 Interactive Replay Segment Bars */}
            <div className="flex flex-col gap-3">
              <div
                role="group"
                aria-label="Этапы лечения — нажмите, чтобы повторить"
                className="grid max-w-[440px] grid-cols-4 gap-3"
              >
                {REPAIR_STEPS.map((st, idx) => {
                  const activeIdx = REPAIR_STEPS.findIndex((x) => x.id === repairStep);
                  const filled = idx <= activeIdx;
                  const isCurrent = st.id === repairStep;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectRepairStep(st.id)}
                      className="flex min-h-[44px] cursor-pointer flex-col gap-2 border-0 bg-transparent py-2 text-left focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8ff0d0]"
                    >
                      <span className="block h-[3px] w-full overflow-hidden rounded-sm bg-white/20">
                        <span
                          className="block h-full origin-left bg-[#8ff0d0] transition-transform duration-500"
                          style={{ transform: `scaleX(${filled ? 1 : 0})` }}
                        />
                      </span>
                      <span
                        className={`text-[13px] font-medium transition-colors ${
                          isCurrent ? 'text-[#8ff0d0]' : 'text-[#d4e4dd]'
                        }`}
                      >
                        {st.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="m-0 min-h-[24px] text-[14px] text-[#9dbdb2]">
                {activeRepairMeta.hint}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 05 POLISH */}
      <section
        aria-labelledby="lh9"
        aria-hidden={chapter !== 4}
        className={`absolute inset-0 flex flex-col overflow-hidden pt-[calc(var(--hdr)+16px)] transition-opacity duration-500 ${
          chapter === 4 ? 'pointer-events-auto z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse at 60% 50%, #2d4238 0%, #1c2b25 55%, #141f1b 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[67%] top-1/2 hidden h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full lg:block"
          style={{
            background:
              'radial-gradient(circle, rgba(240,220,160,.16), rgba(240,220,160,0) 65%)',
          }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute left-[8%] top-[64%] h-[90px] w-[90px] rounded-full bg-white/5 blur-[4px]" />
          <div className="absolute left-[44%] top-[18%] h-[40px] w-[40px] rounded-full bg-white/7 blur-[2px]" />
          <div className="absolute left-[84%] top-[30%] h-[110px] w-[110px] rounded-full bg-white/4 blur-[5px]" />
          <div className="absolute left-[74%] top-[80%] h-[50px] w-[50px] rounded-full bg-white/6 blur-[3px]" />
        </div>

        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] items-center px-[var(--padx)]">
          <div className="flex max-w-[510px] flex-col gap-5">
            <div className="text-[13px] font-medium tracking-[0.06em] text-[#9fb1a7]">
              Финал визита
            </div>
            <h2
              id="lh9"
              className="font-serif-display m-0 text-[clamp(44px,6vw,100px)] font-normal leading-[0.94] tracking-[-0.025em] text-[#f3efe6]"
              style={{ textWrap: 'balance' }}
            >
              <span className="block">Гладкий блеск.</span>
              <em className="block text-[#a7dcc0]">Мягкое касание.</em>
            </h2>
            <p className="m-0 text-[clamp(16px,1.4vw,20px)] leading-[1.5] text-[#c9d2cc]">
              Мягкая полирующая чашечка, немного нити
              <br />
              и ни единой минуты спешки.
            </p>
          </div>
        </div>
      </section>

      {/* 06 TREATMENTS */}
      <section
        aria-labelledby="lh10"
        aria-hidden={chapter !== 5}
        className={`absolute inset-0 flex flex-col overflow-hidden pt-[calc(var(--hdr)+16px)] transition-opacity duration-500 ${
          chapter === 5 ? 'pointer-events-auto z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
        }`}
        style={{
          background: 'linear-gradient(180deg, #eceee2 0%, #e3e6d7 100%)',
        }}
      >
        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between gap-6 px-[var(--padx)] pb-8 pt-4 lg:flex-row lg:items-center lg:gap-12">
          {/* Left Column: Title + Arched Niche behind Tooth */}
          <div className="relative flex h-full flex-col justify-between lg:w-[38%]">
            <div className="flex flex-col gap-3 pt-2">
              <div className="text-[13px] font-medium tracking-[0.06em] text-[#636c5a]">
                Услуги клиники
              </div>
              <h2
                id="lh10"
                className="font-serif-display m-0 text-[clamp(40px,4.8vw,78px)] font-normal leading-[0.95] tracking-[-0.02em] text-[#23261f]"
                style={{ textWrap: 'balance' }}
              >
                <span className="block">Любая процедура,</span>
                <em className="block text-[#4f7356]">без стресса.</em>
              </h2>
            </div>

            {/* Arched Niche Backdrop */}
            <div
              aria-hidden="true"
              className="relative mx-auto hidden h-[52vh] w-[300px] rounded-t-full border-2 border-b-0 border-[#d8c48e] lg:block"
              style={{
                background: 'linear-gradient(180deg, #d3e3d6 0%, #e2eadf 100%)',
              }}
            >
              {/* Shelves + Plant + Toothbrush Cup */}
              <div className="absolute inset-x-[8%] bottom-[21%] h-2.5 rounded bg-[#f6f5ef] shadow-md" />
              <div className="absolute right-[12%] bottom-[52%] h-2 w-[34%] rounded bg-[#f6f5ef] shadow-sm" />
              <div
                className="absolute right-[18%] bottom-[calc(52%+8px)] h-[34px] w-[44px] rounded-[4px_4px_10px_10px]"
                style={{ background: 'linear-gradient(90deg, #d9cdbb, #c4b6a1)' }}
              />
              <div className="absolute right-[18%] bottom-[calc(52%+40px)] h-[60px] w-[42px]">
                <div className="absolute bottom-0 left-[17px] h-14 w-2 rounded-t-full bg-[#5f8a60]" />
                <div className="absolute bottom-0 left-[17px] h-11 w-2 origin-bottom -rotate-[32deg] rounded-t-full bg-[#6e9a6c]" />
                <div className="absolute bottom-0 left-[17px] h-11 w-2 origin-bottom rotate-[32deg] rounded-t-full bg-[#557f57]" />
              </div>
              <div
                className="absolute left-[16%] bottom-[calc(52%+8px)] h-[40px] w-[30px] rounded-[4px_4px_10px_10px]"
                style={{ background: 'linear-gradient(90deg, #f3f1ea, #d8d6cc)' }}
              />
              <div className="absolute left-[calc(16%+8px)] bottom-[calc(52%+40px)] h-11 w-[3px] -rotate-8 rounded bg-[#7fa3c4]" />
              <div className="absolute left-[calc(16%+17px)] bottom-[calc(52%+40px)] h-10 w-[3px] rotate-10 rounded bg-[#e9a3a8]" />
            </div>
          </div>

          {/* Right Column: 6 Interactive Treatment Cards */}
          <div className="no-scrollbar grid w-full grid-cols-2 gap-3.5 overflow-y-auto py-2 sm:grid-cols-3 lg:w-[58%] lg:gap-5">
            {cardTreatments.map((t) => {
              const isSelected = activeTreatment === t.id;
              return (
                <article
                  key={t.id}
                  tabIndex={0}
                  onMouseEnter={() => onHoverTreatment(t.id as TreatmentPreviewId)}
                  onMouseLeave={() => onHoverTreatment(null)}
                  onFocus={() => onHoverTreatment(t.id as TreatmentPreviewId)}
                  onBlur={() => onHoverTreatment(null)}
                  onClick={() => onHoverTreatment(t.id as TreatmentPreviewId)}
                  className={`flex cursor-pointer flex-col gap-2.5 rounded-[18px] bg-[#fbf9f4] p-4 transition-transform duration-200 hover:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-[#4f7356] sm:p-5 ${
                    isSelected ? 'ring-2 ring-[#4f7356]' : ''
                  }`}
                  style={{ boxShadow: '0 30px 60px -32px rgba(60,70,50,.42)' }}
                >
                  {CARD_ICONS[t.id]}
                  <h3 className="font-serif-display m-0 text-[clamp(22px,2vw,28px)] font-medium leading-tight text-[#2a2d28]">
                    {t.name}
                  </h3>
                  <p className="m-0 text-[14px] leading-[1.4] text-[#6e7368]">{t.line}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onGoPriceRow(t.id);
                    }}
                    className="mt-auto flex min-h-[32px] cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-[14px] font-semibold text-[#3f6b55] hover:text-[#23261f] tabular-nums"
                  >
                    <span>от {t.fromPrice}</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 07 BOOK A VISIT */}
      <section
        aria-labelledby="lh11"
        aria-hidden={chapter !== 6}
        className={`absolute inset-0 flex flex-col overflow-hidden pt-[calc(var(--hdr)+16px)] transition-opacity duration-500 ${
          chapter === 6 ? 'pointer-events-auto z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
        }`}
        style={{
          background: 'linear-gradient(180deg, #f5ecdb 0%, #efe1c6 100%)',
        }}
      >
        {/* Left Arch & Pedestal behind Tooth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[28%] top-[18%] hidden h-[64vh] w-[420px] -translate-x-1/2 rounded-t-full border-2 border-b-0 border-[#dcc58c] lg:block"
          style={{
            background: 'radial-gradient(ellipse at 50% 30%, #eef1e6 0%, #dfe7d8 70%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[28%] top-[76%] hidden h-[24vh] w-[260px] -translate-x-1/2 lg:block"
        >
          <div
            className="absolute inset-0 rounded-b-xl"
            style={{ background: 'linear-gradient(90deg, #e6ece1, #d2dccd 60%, #c3cfbe)' }}
          />
          <div
            className="absolute inset-x-0 -top-6 h-12 rounded-full border-2 border-[#dcc58c]"
            style={{ background: 'radial-gradient(ellipse, #f2f4ec, #e2e8db)' }}
          />
        </div>

        {/* Right Copy & Actions */}
        <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] items-center justify-end px-[var(--padx)]">
          <div className="flex w-full max-w-[540px] flex-col gap-5 lg:w-[46%]">
            <h2
              id="lh11"
              className="font-serif-display m-0 text-[clamp(44px,5.8vw,90px)] font-normal leading-[0.98] tracking-[-0.02em] text-[#23221e]"
              style={{ textWrap: 'balance' }}
            >
              <span className="block">Стоматология</span>
              <em className="block text-[#4f7356]">без страха.</em>
            </h2>

            <p className="m-0 text-[clamp(16px,1.3vw,18px)] text-[#665f4e]">
              {HUSHBAY_CONFIG.brand.name} — {HUSHBAY_CONFIG.brand.tagline}
            </p>

            <div className="flex flex-col items-start gap-3.5">
              <button
                type="button"
                onClick={() => {
                  onBookCelebration();
                  onOpenBooking();
                }}
                className="flex min-h-[56px] cursor-pointer items-center justify-center gap-3 rounded-full border-0 bg-[#9fdcc3] px-8 text-[19px] font-semibold text-[#1d3a2f] transition-all duration-150 hover:bg-[#8bd2b5]"
                style={{
                  boxShadow:
                    '0 18px 40px -14px rgba(90,180,145,.7), 0 0 0 6px rgba(159,220,195,.25)',
                }}
              >
                <span>Записаться на визит</span>
                <span aria-hidden="true">→</span>
              </button>

              <span className="font-serif-display text-[21px] italic text-[#736c5b]">
                На звонки отвечают живые люди, не роботы.
              </span>

              <button
                type="button"
                onClick={onOpenPartB}
                className="font-mono-hud flex min-h-[32px] cursor-pointer items-center gap-2 border-0 border-b border-[rgba(79,115,86,.35)] bg-transparent p-0 text-[13px] tracking-[0.04em] text-[#4f7356] hover:text-[#2f4f36]"
              >
                Тарифы, отзывы и адрес ↓
              </button>
            </div>
          </div>
        </div>

        {/* Scroll down mouse cue */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 left-1/2 z-10 -ml-5 hidden w-10 justify-center md:flex"
        >
          <svg viewBox="0 0 22 34" width="22" height="34">
            <rect
              x="1.5"
              y="1.5"
              width="19"
              height="31"
              rx="9.5"
              fill="none"
              stroke="#4f7356"
              strokeWidth="1.8"
            />
            <rect
              x="9.6"
              y="7"
              width="2.8"
              height="6"
              rx="1.4"
              fill="#4f7356"
              className="animate-wheel-cue"
            />
          </svg>
        </div>

        {/* Bottom Peek Drawer Tab */}
        <button
          type="button"
          onClick={onOpenPartB}
          aria-label="Открыть тарифы, отзывы и адрес в Бишкеке"
          className="animate-peek-hint absolute inset-x-0 -bottom-5 z-20 flex h-[56px] cursor-pointer justify-center border-0 bg-transparent p-0"
        >
          <span
            className="relative block h-full w-[min(1180px,calc(100%-24px))] rounded-t-[22px] bg-[#f5efe3]"
            style={{
              boxShadow:
                '0 -12px 30px -14px rgba(80,60,20,.35), inset 0 1px 0 rgba(255,255,255,.75)',
            }}
          >
            <span className="absolute left-1/2 top-2.5 -ml-[22px] h-[5px] w-11 rounded bg-[rgba(35,34,30,.22)]" />
          </span>
        </button>
      </section>
    </main>
  );
}
