import { useEffect, useRef, useState } from 'react';
import { HUSHBAY_CONFIG } from '../data/hushbayConfig';

export type PracticalSectionId = 'reviews' | 'team' | 'prices' | 'visit' | 'faq';

interface PracticalBitsProps {
  visible: boolean;
  scrollTarget: PracticalSectionId | null;
  highlightPriceId: string | null;
  onClearTargets: () => void;
  onBackToStory: () => void;
  onOpenBooking: (reason?: string) => void;
}

export function PracticalBits({
  visible,
  scrollTarget,
  highlightPriceId,
  onClearTargets,
  onBackToStory,
  onOpenBooking,
}: PracticalBitsProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [flashedPriceId, setFlashedPriceId] = useState<string | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!visible) return;
    const container = scrollerRef.current;
    if (!container) return;

    if (highlightPriceId) {
      const row = container.querySelector<HTMLElement>(`#price-${highlightPriceId}`);
      if (row) {
        requestAnimationFrame(() => {
          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setFlashedPriceId(highlightPriceId);
        });
        const t = window.setTimeout(() => {
          setFlashedPriceId(null);
          onClearTargets();
        }, 1800);
        return () => window.clearTimeout(t);
      }
    }

    if (scrollTarget) {
      const el = container.querySelector<HTMLElement>(`#${scrollTarget}`);
      if (el) {
        requestAnimationFrame(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        const t = window.setTimeout(() => onClearTargets(), 600);
        return () => window.clearTimeout(t);
      }
    } else {
      container.scrollTop = 0;
    }
  }, [visible, scrollTarget, highlightPriceId, onClearTargets]);

  useEffect(() => {
    if (!visible) return;
    const el = scrollerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (el.scrollTop <= 2 && e.deltaY < -28) {
        e.preventDefault();
        onBackToStory();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartYRef.current === null || e.touches.length !== 1) return;
      const dy = e.touches[0].clientY - touchStartYRef.current;
      if (el.scrollTop <= 2 && dy > 65) {
        touchStartYRef.current = null;
        onBackToStory();
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: true });
    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
    };
  }, [visible, onBackToStory]);

  const jumpTo = (id: PracticalSectionId) => {
    const container = scrollerRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`#${id}`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      ref={scrollerRef}
      aria-hidden={!visible}
      className={`fixed inset-0 z-50 overflow-y-auto bg-[#f5efe3] text-[#23221e] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'pointer-events-auto translate-y-0' : 'pointer-events-none translate-y-full'
      }`}
    >
      {/* Top Bar of Part B */}
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 border-b border-[rgba(35,34,30,.12)] px-[var(--padx)] pb-6 pt-[calc(var(--hdr)+28px)]">
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onBackToStory}
            className="font-mono-hud self-start cursor-pointer border-0 bg-transparent p-0 text-[13px] tracking-[0.04em] text-[#4f7356] transition-colors hover:text-[#23221e]"
          >
            ↑ Вернуться к 3D-истории
          </button>
          <h2 className="font-serif-display m-0 text-[clamp(36px,4.4vw,62px)] font-normal leading-none tracking-[-0.02em] text-[#23221e]">
            Всё важное о клинике.
          </h2>
        </div>

        <nav aria-label="Разделы клиники" className="flex flex-wrap gap-2">
          {(
            [
              ['reviews', 'Отзывы'],
              ['team', 'Ваш врач'],
              ['prices', 'Тарифы'],
              ['visit', 'Адрес в Бишкеке'],
              ['faq', 'Вопросы'],
            ] as [PracticalSectionId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => jumpTo(id)}
              className="min-h-[40px] cursor-pointer rounded-full border border-[rgba(35,34,30,.16)] bg-white/80 px-4 text-[14px] font-medium text-[#23221e] transition-colors duration-150 hover:border-[#4f7356] hover:bg-white"
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* #reviews */}
      <section
        id="reviews"
        aria-labelledby="rvh"
        className="mx-auto max-w-[1160px] px-[var(--padx)] py-[clamp(48px,7vw,88px)]"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 text-[13px] font-medium text-[#6e6a5c]">Отзывы пациентов</div>
            <h3
              id="rvh"
              className="font-serif-display m-0 text-[clamp(32px,4vw,52px)] font-normal leading-none text-[#23221e]"
            >
              Пациенты — своими словами.
            </h3>
          </div>
          <div className="text-[15px] text-[#5c584b] tabular-nums">
            {HUSHBAY_CONFIG.rating.score} ★ по {HUSHBAY_CONFIG.rating.count} проверенным отзывам
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {HUSHBAY_CONFIG.reviews.map((rev) => (
            <article
              key={rev.name}
              className="flex flex-col justify-between gap-5 rounded-[20px] border border-[rgba(35,34,30,.08)] bg-[#fbf9f4] p-6"
              style={{ boxShadow: '0 22px 44px -32px rgba(60,50,30,.32)' }}
            >
              <div className="flex flex-col gap-3">
                <div
                  className="text-[14px] tracking-[0.15em] text-[#4f7356]"
                  aria-label={`${rev.stars} из 5 звёзд`}
                >
                  {'★'.repeat(rev.stars)}
                  {'☆'.repeat(5 - rev.stars)}
                </div>
                <p className="m-0 text-[16px] leading-[1.55] text-[#2a2924]">«{rev.quote}»</p>
              </div>
              <div className="border-t border-[rgba(35,34,30,.08)] pt-3.5 text-[14px]">
                <div className="font-semibold text-[#23221e]">{rev.name}</div>
                <div className="text-[#6e6a5c]">{rev.detail}</div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* #team */}
      <section
        id="team"
        aria-labelledby="tmh"
        className="bg-[#ece4d3] py-[clamp(56px,8vw,96px)]"
      >
        <div className="mx-auto grid max-w-[1160px] grid-cols-1 items-center gap-10 px-[var(--padx)] md:grid-cols-[minmax(240px,340px)_1fr] md:gap-14">
          <figure className="m-0 overflow-hidden rounded-[22px] border border-[rgba(35,34,30,.1)] bg-[#e7e0d0] shadow-sm">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-b from-[#e4ddd0] to-[#d6cdb9]">
              <svg viewBox="0 0 320 400" className="h-full w-full" aria-hidden="true">
                <defs>
                  <radialGradient id="docGlow" cx="50%" cy="32%" r="60%">
                    <stop offset="0%" stopColor="#f5efe3" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#d5ccb8" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="320" height="400" fill="url(#docGlow)" />
                <path
                  d="M54 395 C58 274 102 228 160 228 C218 228 262 274 266 395 Z"
                  fill="#2f5646"
                />
                <path
                  d="M118 232 L160 286 L202 232"
                  fill="none"
                  stroke="#f5efe3"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect x="143" y="186" width="34" height="48" rx="14" fill="#e5c8ac" />
                <ellipse cx="160" cy="142" rx="44" ry="52" fill="#edd3b9" />
                <path
                  d="M116 132 C116 88 142 78 162 78 C190 78 205 96 205 132 C194 110 144 108 116 132 Z"
                  fill="#33302b"
                />
                {/* Minimal friendly glasses & expression */}
                <circle cx="142" cy="142" r="12" fill="none" stroke="#2a2d28" strokeWidth="2.4" />
                <circle cx="178" cy="142" r="12" fill="none" stroke="#2a2d28" strokeWidth="2.4" />
                <line x1="154" y1="142" x2="166" y2="142" stroke="#2a2d28" strokeWidth="2.2" />
                <path
                  d="M148 168 Q160 176 172 168"
                  fill="none"
                  stroke="#8b5d47"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
              <span className="font-mono-hud absolute bottom-3 left-3 rounded-full bg-[#f5efe3]/90 px-3 py-1 text-[11px] tracking-[0.06em] text-[#5e5a4d]">
                Бишкек · КГМА
              </span>
            </div>
          </figure>

          <div className="flex flex-col gap-5">
            <div>
              <div className="mb-2 text-[13px] font-medium text-[#6e6a5c]">Ваш лечащий врач</div>
              <h3
                id="tmh"
                className="font-serif-display m-0 text-[clamp(34px,4.2vw,54px)] font-normal leading-[1.02] text-[#23221e]"
              >
                {HUSHBAY_CONFIG.dentist.name}
              </h3>
              <p className="mt-2 text-[16px] font-medium text-[#4f7356]">
                {HUSHBAY_CONFIG.dentist.title}
              </p>
            </div>

            <p className="m-0 max-w-[54ch] text-[17px] leading-[1.6] text-[#3a3832]">
              {HUSHBAY_CONFIG.dentist.bio}
            </p>

            <dl className="m-0 grid grid-cols-1 gap-4 border-t border-[rgba(35,34,30,.12)] pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-[13px] text-[#6e6a5c]">Команда клиники</dt>
                <dd className="m-0 mt-1 text-[16px] font-medium text-[#23221e]">
                  {HUSHBAY_CONFIG.dentist.team}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-[#6e6a5c]">Языки приёма</dt>
                <dd className="m-0 mt-1 text-[16px] font-medium text-[#23221e]">
                  {HUSHBAY_CONFIG.dentist.languages}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* #prices */}
      <section
        id="prices"
        aria-labelledby="prh"
        className="mx-auto max-w-[1160px] px-[var(--padx)] py-[clamp(56px,8vw,96px)]"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 text-[13px] font-medium text-[#6e6a5c]">
              Тарифы клиники
            </div>
            <h3
              id="prh"
              className="font-serif-display m-0 text-[clamp(32px,4vw,54px)] font-normal leading-none text-[#23221e]"
            >
              Понятные тарифы до начала лечения.
            </h3>
          </div>
          <p className="m-0 text-[15px] text-[#5c584b]">
            Точную смету выдаём письменно до любых манипуляций.
          </p>
        </div>

        {/* 3 Clean Tariff Plans */}
        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              title: 'Спокойный старт',
              price: '1 800 сом',
              desc: 'Первичный осмотр, 3D-снимок проблемной зоны и подробный пошаговый план лечения.',
              reason: 'checkup',
              accent: false,
            },
            {
              title: 'Комплексная гигиена',
              price: '3 900 сом',
              desc: 'Бережный ультразвук, швейцарская полировка AirFlow, укрепление эмали и подбор ухода.',
              reason: 'checkup',
              accent: true,
            },
            {
              title: 'Срочный визит сегодня',
              price: '1 200 сом',
              desc: 'Приём в день обращения при острой боли, прицельный снимок и быстрое снятие боли.',
              reason: 'emergency',
              accent: false,
            },
          ].map((plan) => (
            <article
              key={plan.title}
              className={`flex flex-col justify-between gap-4 rounded-[20px] border p-6 ${
                plan.accent
                  ? 'border-[#2f7a60] bg-[#eef7f3]'
                  : 'border-[rgba(35,34,30,.12)] bg-[#fbf9f4]'
              }`}
            >
              <div>
                <h4 className="font-serif-display m-0 text-[26px] font-normal leading-tight text-[#23221e]">
                  {plan.title}
                </h4>
                <div className="font-mono-hud mt-2 text-[22px] font-medium text-[#2f7a60] tabular-nums">
                  {plan.price}
                </div>
                <p className="m-0 mt-2.5 text-[14px] leading-[1.5] text-[#4e4b40]">{plan.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => onOpenBooking(plan.reason)}
                className={`min-h-[42px] w-full cursor-pointer rounded-full border-0 text-[14px] font-semibold transition-colors ${
                  plan.accent
                    ? 'bg-[#2f7a60] text-white hover:bg-[#25624d]'
                    : 'bg-[#9fdcc3] text-[#1d3a2f] hover:bg-[#8bd2b5]'
                }`}
              >
                Выбрать тариф →
              </button>
            </article>
          ))}
        </div>

        <div className="overflow-hidden rounded-[20px] border border-[rgba(35,34,30,.12)] bg-[#fbf9f4]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[rgba(35,34,30,.12)] bg-[#f2ecdf] text-[13px] text-[#6e6a5c]">
                <th className="px-6 py-4 font-medium">Услуга</th>
                <th className="hidden px-6 py-4 font-medium sm:table-cell">Что включено</th>
                <th className="px-6 py-4 text-right font-medium">Стоимость</th>
              </tr>
            </thead>
            <tbody>
              {HUSHBAY_CONFIG.treatments.map((tr) => {
                const highlighted = flashedPriceId === tr.id;
                return (
                  <tr
                    key={tr.id}
                    id={`price-${tr.id}`}
                    className={`border-b border-[rgba(35,34,30,.08)] last:border-b-0 transition-colors duration-300 ${
                      highlighted ? 'bg-[#9fdcc3]/45' : 'hover:bg-[#f5efe3]/70'
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="text-[17px] font-medium text-[#23221e]">{tr.name}</div>
                      <div className="mt-0.5 text-[14px] text-[#6e6a5c] sm:hidden">
                        {tr.includes}
                      </div>
                    </td>
                    <td className="hidden px-6 py-4 text-[15px] text-[#5c584b] sm:table-cell">
                      {tr.includes}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-4">
                        <span className="font-mono-hud text-[16px] font-medium text-[#2f7a60] tabular-nums">
                          от {tr.fromPrice}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenBooking(tr.bookLabel ? tr.id : 'other')}
                          className="hidden min-h-[34px] cursor-pointer items-center rounded-full border border-[rgba(35,34,30,.15)] bg-white px-3 text-[13px] font-medium text-[#23221e] transition-colors hover:border-[#2f7a60] hover:bg-[#eef7f3] md:inline-flex"
                        >
                          Запись →
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-6 rounded-[18px] border border-[rgba(35,34,30,.1)] bg-[#efe9da] p-6 md:flex-row md:items-center">
          <div>
            <div className="mb-2 text-[13px] font-medium text-[#6e6a5c]">
              Удобная оплата в Кыргызстане
            </div>
            <div className="flex flex-wrap gap-3 text-[15px] font-medium text-[#23221e]">
              {HUSHBAY_CONFIG.insurers.map((ins, i) => (
                <span key={ins} className="inline-flex items-center gap-3">
                  <span>{ins}</span>
                  {i < HUSHBAY_CONFIG.insurers.length - 1 && (
                    <span aria-hidden="true" className="text-[#8a8474]">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
          <div className="text-[15px] font-semibold text-[#2f7a60] tabular-nums">
            Рассрочка 0% на лечение от {HUSHBAY_CONFIG.pricing.paymentPlansOver}.
          </div>
        </div>
      </section>

      {/* #visit */}
      <section
        id="visit"
        aria-labelledby="vsh"
        className="bg-[#e3e6d7] py-[clamp(56px,8vw,96px)]"
      >
        <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-10 px-[var(--padx)] lg:grid-cols-2 lg:items-center lg:gap-14">
          <div className="flex flex-col gap-6">
            <div>
              <div className="mb-2 text-[13px] font-medium text-[#5e6656]">Наш адрес</div>
              <h3
                id="vsh"
                className="font-serif-display m-0 text-[clamp(34px,4.2vw,54px)] font-normal leading-none text-[#23261f]"
              >
                Ждём вас сегодня.
              </h3>
              <p className="mt-3 text-[18px] text-[#3a3d34]">
                {HUSHBAY_CONFIG.contact.address.join(', ')}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={HUSHBAY_CONFIG.contact.phoneHref}
                className="flex min-h-[48px] items-center rounded-full border border-[rgba(35,34,30,.22)] bg-white/85 px-6 text-[15px] font-semibold text-[#23221e] no-underline transition-colors hover:bg-white tabular-nums"
              >
                Позвонить {HUSHBAY_CONFIG.contact.phone}
              </a>
              <button
                type="button"
                onClick={() => onOpenBooking()}
                className="flex min-h-[48px] cursor-pointer items-center rounded-full border-0 bg-[#9fdcc3] px-6 text-[15px] font-semibold text-[#1d3a2f] transition-colors hover:bg-[#8bd2b5]"
              >
                Записаться онлайн
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 border-t border-[rgba(35,34,30,.12)] pt-5 sm:grid-cols-2">
              <div>
                <h4 className="m-0 mb-2 text-[13px] font-semibold text-[#5e6656]">Режим работы</h4>
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[15px] text-[#2a2d28]">
                  {HUSHBAY_CONFIG.hours.map((row) => (
                    <li key={row.days} className="flex justify-between gap-4">
                      <span>{row.days}</span>
                      <span className="font-mono-hud text-[14px] text-[#4f7356] tabular-nums">
                        {row.hours}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="m-0 mb-2 text-[13px] font-semibold text-[#5e6656]">Как добраться</h4>
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[14px] leading-[1.45] text-[#3a3d34]">
                  <li>
                    <strong className="font-semibold">Парковка:</strong>{' '}
                    {HUSHBAY_CONFIG.contact.directions.parking}
                  </li>
                  <li>
                    <strong className="font-semibold">Транспорт:</strong>{' '}
                    {HUSHBAY_CONFIG.contact.directions.transit}
                  </li>
                  <li>
                    <strong className="font-semibold">Доступность:</strong>{' '}
                    {HUSHBAY_CONFIG.contact.directions.access}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* 16:10 Bishkek Golden Square Stylized Map */}
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px] border border-[rgba(35,34,30,.14)] bg-[#d4dcc9] shadow-md">
            <svg
              viewBox="0 0 640 400"
              className="h-full w-full"
              aria-label="Схема проезда: Бишкек, ул. Токтогула, 125"
            >
              <rect width="640" height="400" fill="#dfe5d4" />
              {/* Chuy Ave & Toktogula St */}
              <path d="M0 102 L640 94" stroke="#f5efe3" strokeWidth="20" fill="none" />
              <path d="M0 242 L640 234" stroke="#f5efe3" strokeWidth="18" fill="none" />
              {/* Logvinenko & Panfilova */}
              <path d="M185 0 L195 400" stroke="#f5efe3" strokeWidth="15" fill="none" />
              <path d="M435 0 L425 400" stroke="#f5efe3" strokeWidth="14" fill="none" />

              {/* Park blocks */}
              <rect x="220" y="122" width="182" height="92" rx="12" fill="#cbd6bd" />
              <rect x="40" y="24" width="120" height="52" rx="10" fill="#cbd6bd" />
              <rect x="462" y="124" width="132" height="84" rx="10" fill="#cbd6bd" />

              <text x="240" y="88" fill="#5e6656" fontSize="13" fontFamily="DM Mono, monospace">
                ПР. ЧУЙ
              </text>
              <text x="235" y="232" fill="#5e6656" fontSize="13" fontFamily="DM Mono, monospace">
                УЛ. ТОКТОГУЛА, 125
              </text>
              <text
                x="170"
                y="340"
                fill="#5e6656"
                fontSize="12"
                fontFamily="DM Mono, monospace"
                transform="rotate(-90 170 340)"
              >
                УЛ. ЛОГВИНЕНКО
              </text>

              <g transform="translate(310, 236)">
                <circle cx="0" cy="0" r="24" fill="#9fdcc3" opacity="0.55" />
                <circle cx="0" cy="0" r="10" fill="#2f7a60" stroke="#ffffff" strokeWidth="3" />
              </g>
            </svg>
            <div className="absolute bottom-4 left-4 rounded-xl bg-[#fbf9f4]/95 px-4 py-2.5 shadow-sm">
              <div className="text-[14px] font-semibold text-[#23221e]">
                {HUSHBAY_CONFIG.brand.name}
              </div>
              <div className="text-[13px] text-[#5c584b]">Бишкек · ул. Токтогула, 125 · 1 этаж</div>
            </div>
          </div>
        </div>
      </section>

      {/* #faq */}
      <section
        id="faq"
        aria-labelledby="fqh"
        className="mx-auto max-w-[920px] px-[var(--padx)] py-[clamp(56px,8vw,96px)]"
      >
        <div className="mb-2 text-[13px] font-medium text-[#6e6a5c]">Частые вопросы</div>
        <h3
          id="fqh"
          className="font-serif-display m-0 mb-8 text-[clamp(32px,4vw,52px)] font-normal leading-none text-[#23221e]"
        >
          Полезно знать заранее.
        </h3>

        <div className="flex flex-col divide-y divide-[rgba(35,34,30,.12)] border-y border-[rgba(35,34,30,.12)]">
          {HUSHBAY_CONFIG.faq.map((item) => (
            <details key={item.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[18px] font-medium text-[#23221e] [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="font-mono-hud flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[rgba(35,34,30,.16)] text-[18px] text-[#4f7356] transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="m-0 mt-3 max-w-[66ch] text-[16px] leading-[1.6] text-[#4e4b40]">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1c2b25] px-[var(--padx)] py-14 text-[#e7e2d5]">
        <div className="mx-auto max-w-[1160px]">
          <div className="flex flex-wrap items-center justify-between gap-6 border-b border-white/12 pb-10">
            <h3 className="font-serif-display m-0 text-[clamp(32px,4vw,52px)] font-normal leading-none text-[#f5efe3]">
              Болит зуб? Примем вас сегодня.
            </h3>
            <button
              type="button"
              onClick={() => onOpenBooking('emergency')}
              className="flex min-h-[50px] cursor-pointer items-center gap-2 rounded-full border-0 bg-[#9fdcc3] px-6 text-[16px] font-semibold text-[#1d3a2f] transition-colors hover:bg-[#8bd2b5]"
            >
              <span>Записаться на сегодня →</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-8 py-10 text-[15px] sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <div className="mb-1 text-[13px] font-medium text-[#9fb1a7]">Контакты</div>
              <a
                href={HUSHBAY_CONFIG.contact.phoneHref}
                className="text-[#f5efe3] no-underline hover:underline tabular-nums"
              >
                {HUSHBAY_CONFIG.contact.phone}
              </a>
              <a
                href={`mailto:${HUSHBAY_CONFIG.contact.email}`}
                className="text-[#c9d2cc] no-underline hover:underline"
              >
                {HUSHBAY_CONFIG.contact.email}
              </a>
              <span className="text-[#c9d2cc]">Бишкек, ул. Токтогула, 125</span>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="mb-1 text-[13px] font-medium text-[#9fb1a7]">Клиника</div>
              <button
                type="button"
                onClick={() => jumpTo('reviews')}
                className="cursor-pointer self-start border-0 bg-transparent p-0 text-[#c9d2cc] hover:text-white"
              >
                Отзывы пациентов
              </button>
              <button
                type="button"
                onClick={() => jumpTo('team')}
                className="cursor-pointer self-start border-0 bg-transparent p-0 text-[#c9d2cc] hover:text-white"
              >
                Главный врач
              </button>
              <button
                type="button"
                onClick={() => jumpTo('prices')}
                className="cursor-pointer self-start border-0 bg-transparent p-0 text-[#c9d2cc] hover:text-white"
              >
                Тарифы и услуги
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="mb-1 text-[13px] font-medium text-[#9fb1a7]">Стандарты</div>
              <span className="text-[#c9d2cc]">Письменная смета до лечения</span>
              <span className="text-[#c9d2cc]">Оплата: Mbank, O!Деньги, Элкарт</span>
              <span className="text-[#c9d2cc]">Доступный вход с уровня земли</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-6 text-[13px] text-[#9fb1a7]">
            <span>© 2026 JYLMAY Бишкек. Бережная стоматология.</span>
            <button
              type="button"
              onClick={onBackToStory}
              className="font-mono-hud cursor-pointer border-0 bg-transparent p-0 text-[12px] tracking-[0.04em] text-[#9fdcc3] hover:text-white"
            >
              ↑ Вернуться к 3D-истории
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
