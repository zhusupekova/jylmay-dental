import { useEffect, useMemo, useState } from 'react';
import { HUSHBAY_CONFIG } from '../data/hushbayConfig';

interface BookingModalProps {
  open: boolean;
  initialReason?: string;
  onClose: () => void;
}

interface ReasonOption {
  id: string;
  label: string;
  sub: string;
  urgent?: boolean;
}

interface DayOption {
  id: string;
  label: string;
  sub: string;
  dateObj: Date;
  slots: string[];
}

const REASONS: ReasonOption[] = [
  {
    id: 'emergency',
    label: 'Острая боль или срочно',
    sub: 'Примем сегодня, как только сможете приехать',
    urgent: true,
  },
  {
    id: 'checkup',
    label: 'Осмотр и AirFlow-чистка',
    sub: 'Диагностика, ультразвук и полировка · от 2 500 сом',
  },
  {
    id: 'white',
    label: 'Бережное отбеливание',
    sub: 'За один спокойный визит · от 12 000 сом',
  },
  {
    id: 'other',
    label: 'Другой вопрос или лечение',
    sub: 'Пломба, коронка, имплантация или элайнеры',
  },
];

function buildOpenDays(isEmergency: boolean): DayOption[] {
  const days: DayOption[] = [];
  const base = new Date();
  let offset = 0;

  while (days.length < 5 && offset < 14) {
    const d = new Date(base);
    d.setDate(base.getDate() + offset);
    const dow = d.getDay();

    if (dow === 0 && !isEmergency) {
      offset += 1;
      continue;
    }

    let label = d.toLocaleDateString('ru-RU', { weekday: 'short' });
    label = label.charAt(0).toUpperCase() + label.slice(1);
    if (offset === 0) label = 'Сегодня';
    else if (offset === 1) label = 'Завтра';

    const sub = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    let slots = ['09:00', '11:30', '14:30', '16:45', '18:30'];
    if (dow === 6) {
      slots = ['09:30', '11:30', '13:30', '15:00'];
    } else if (dow === 0) {
      slots = ['10:30 (Срочно)', '13:00 (Срочно)'];
    } else if (offset === 0) {
      slots = ['14:30', '16:45', '18:30'];
    }

    days.push({
      id: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      label,
      sub,
      dateObj: d,
      slots,
    });
    offset += 1;
  }

  return days;
}

function formatIcsDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

function parseSlotTime(baseDate: Date, slotLabel: string): Date {
  const clean = slotLabel.replace(/\s*\([^)]*\)/g, '').trim();
  const match = clean.match(/^(\d+):(\d+)$/);
  const d = new Date(baseDate);
  if (!match) {
    d.setHours(14, 30, 0, 0);
    return d;
  }
  d.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return d;
}

export function BookingModal({ open, initialReason, onClose }: BookingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [reasonId, setReasonId] = useState<string>('emergency');
  const [selectedDayId, setSelectedDayId] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const days = useMemo(() => buildOpenDays(reasonId === 'emergency'), [reasonId]);

  useEffect(() => {
    if (!open) return;
    if (initialReason && REASONS.some((r) => r.id === initialReason)) {
      setReasonId(initialReason);
      setStep(2);
    } else {
      setStep(1);
    }
    setErrorMsg('');
  }, [open, initialReason]);

  useEffect(() => {
    if (days.length > 0 && !days.some((d) => d.id === selectedDayId)) {
      setSelectedDayId(days[0].id);
      setSelectedSlot(days[0].slots[0] || '');
    }
  }, [days, selectedDayId]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const activeDay = days.find((d) => d.id === selectedDayId) ?? days[0];
  const activeReason = REASONS.find((r) => r.id === reasonId) ?? REASONS[0];

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !contact.trim()) {
      setErrorMsg('Пожалуйста, укажите имя и номер WhatsApp или телефон.');
      return;
    }
    setErrorMsg('');
    setStep(4);
  };

  const downloadIcs = () => {
    if (!activeDay) return;
    const start = parseSlotTime(activeDay.dateObj, selectedSlot);
    const end = new Date(start.getTime() + 45 * 60 * 1000);
    const uid = `jylmay-${Date.now()}@jylmay.kg`;
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//JYLMAY Bishkek//Booking//RU',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(start)}`,
      `DTEND:${formatIcsDate(end)}`,
      `SUMMARY:${HUSHBAY_CONFIG.brand.name} Бишкек — ${activeReason.label}`,
      `LOCATION:${HUSHBAY_CONFIG.contact.address.join(', ')}`,
      `DESCRIPTION:Пациент: ${fullName.trim()}${note.trim() ? ` | Пожелания: ${note.trim()}` : ''}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jylmay-vizit.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bk-title"
      className="fixed inset-0 z-90 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="absolute inset-0 bg-[#13252c]/60 backdrop-blur-sm"
      />

      {/* Sheet */}
      <div className="relative z-10 w-full max-w-[540px] overflow-hidden rounded-[26px] border border-[rgba(35,34,30,.12)] bg-[#fbf9f4] p-6 text-[#23221e] shadow-2xl sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          {step > 1 && step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="font-mono-hud cursor-pointer border-0 bg-transparent p-0 text-[12px] tracking-[0.06em] text-[#4f7356] hover:text-[#23221e]"
            >
              ← Назад
            </button>
          ) : (
            <span className="text-[13px] font-medium text-[#6e6a5c]">
              {HUSHBAY_CONFIG.brand.name} · Бишкек
            </span>
          )}

          {step < 4 && (
            <span className="font-mono-hud text-[12px] text-[#6e6a5c] tabular-nums">
              Шаг {step} из 3
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно записи"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[rgba(35,34,30,.14)] bg-white text-[18px] text-[#23221e] hover:bg-[#f2ecdf]"
          >
            ×
          </button>
        </div>

        {step < 4 && (
          <div className="mb-6 grid grid-cols-3 gap-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`h-1 rounded-full transition-colors ${
                  n <= step ? 'bg-[#2f7a60]' : 'bg-[rgba(35,34,30,.12)]'
                }`}
              />
            ))}
          </div>
        )}

        {/* Step 1 */}
        {step === 1 && (
          <div className="flex flex-col gap-5">
            <div>
              <h2
                id="bk-title"
                className="font-serif-display m-0 text-[34px] font-normal leading-tight text-[#23221e]"
              >
                Что вас беспокоит?
              </h2>
              <p className="mt-1 text-[15px] text-[#5c584b]">
                Выберите ближайший вариант — уточним детали уже в клинике.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {REASONS.map((r) => {
                const selected = reasonId === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setReasonId(r.id);
                      setStep(2);
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all ${
                      r.urgent
                        ? 'border-[#e59a85] bg-[#fdebe4] hover:brightness-95'
                        : selected
                          ? 'border-[#2f7a60] bg-[#eef7f3]'
                          : 'border-[rgba(35,34,30,.12)] bg-white hover:border-[#4f7356]'
                    }`}
                  >
                    <div>
                      <div
                        className={`text-[16px] font-semibold ${
                          r.urgent ? 'text-[#9c3a22]' : 'text-[#23221e]'
                        }`}
                      >
                        {r.label}
                      </div>
                      <div
                        className={`mt-0.5 text-[14px] ${
                          r.urgent ? 'text-[#9c3a22]/85' : 'text-[#5c584b]'
                        }`}
                      >
                        {r.sub}
                      </div>
                    </div>
                    <span aria-hidden="true" className="text-[18px] text-[#4f7356]">
                      →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && activeDay && (
          <div className="flex flex-col gap-5">
            <div>
              <h2
                id="bk-title"
                className="font-serif-display m-0 text-[34px] font-normal leading-tight text-[#23221e]"
              >
                Когда вам удобно?
              </h2>
              <p className="mt-1 text-[15px] text-[#5c584b]">
                {activeReason.label} · спокойный приём без спешки
              </p>
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {days.map((d) => {
                const isSelected = d.id === activeDay.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedDayId(d.id);
                      setSelectedSlot(d.slots[0] || '');
                    }}
                    className={`flex min-w-[92px] shrink-0 cursor-pointer flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#2f7a60] bg-[#2f7a60] text-white'
                        : 'border-[rgba(35,34,30,.14)] bg-white text-[#23221e] hover:border-[#4f7356]'
                    }`}
                  >
                    <span className="text-[14px] font-semibold">{d.label}</span>
                    <span
                      className={`text-[12px] ${isSelected ? 'text-white/80' : 'text-[#6e6a5c]'}`}
                    >
                      {d.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {activeDay.slots.map((slot) => {
                const picked = selectedSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-[14px] font-medium tabular-nums transition-colors ${
                      picked
                        ? 'border-[#2f7a60] bg-[#9fdcc3] text-[#1d3a2f]'
                        : 'border-[rgba(35,34,30,.14)] bg-white text-[#23221e] hover:border-[#4f7356]'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setStep(3)}
              className="mt-2 flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-full border-0 bg-[#9fdcc3] text-[16px] font-semibold text-[#1d3a2f] transition-colors hover:bg-[#8bd2b5]"
            >
              Продолжить →
            </button>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && activeDay && (
          <form onSubmit={handleConfirm} className="flex flex-col gap-4">
            <div>
              <h2
                id="bk-title"
                className="font-serif-display m-0 text-[34px] font-normal leading-tight text-[#23221e]"
              >
                Куда отправить бронь?
              </h2>
              <p className="mt-1 text-[14px] text-[#4f7356] tabular-nums">
                {activeReason.label} · {activeDay.label} ({activeDay.sub}) в {selectedSlot}
              </p>
            </div>

            <label className="flex flex-col gap-1.5 text-[14px] font-medium text-[#23221e]">
              Ваше имя
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Айжан Султанова"
                className="min-h-[44px] rounded-xl border border-[rgba(35,34,30,.18)] bg-white px-3.5 text-[15px] text-[#23221e] focus:border-[#2f7a60] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-[14px] font-medium text-[#23221e]">
              WhatsApp или телефон
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="+000 000 000 000"
                className="min-h-[44px] rounded-xl border border-[rgba(35,34,30,.18)] bg-white px-3.5 text-[15px] text-[#23221e] focus:border-[#2f7a60] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-[14px] font-medium text-[#23221e]">
              Пожелания по комфорту (необязательно)
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Например: боюсь уколов, чувствительные зубы, нужен перерыв..."
                className="rounded-xl border border-[rgba(35,34,30,.18)] bg-white p-3.5 text-[14px] text-[#23221e] focus:border-[#2f7a60] focus:outline-none"
              />
            </label>

            {errorMsg && <p className="m-0 text-[14px] font-medium text-[#9c3a22]">{errorMsg}</p>}

            <button
              type="submit"
              className="mt-1 flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-full border-0 bg-[#9fdcc3] text-[16px] font-semibold text-[#1d3a2f] transition-colors hover:bg-[#8bd2b5]"
            >
              Подтвердить запись →
            </button>
          </form>
        )}

        {/* Step 4 */}
        {step === 4 && activeDay && (
          <div className="flex flex-col gap-5 py-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#9fdcc3] text-[22px] text-[#1d3a2f]">
              ✓
            </div>
            <div>
              <h2
                id="bk-title"
                className="font-serif-display m-0 text-[36px] font-normal leading-tight text-[#23221e]"
              >
                Вы записаны.
              </h2>
              <p className="mt-2 text-[16px] leading-[1.5] text-[#4e4b40]">
                Ждём вас на «<strong>{activeReason.label}</strong>»{' '}
                <strong>
                  {activeDay.label}, {activeDay.sub}
                </strong>{' '}
                в <strong className="tabular-nums">{selectedSlot}</strong>. Начнём с геля и под вашу руку-стоп.
              </p>
            </div>

            <div className="rounded-2xl border border-[rgba(35,34,30,.1)] bg-[#f2ecdf] p-4 text-[14px] text-[#3a3832]">
              <div>
                <strong>Адрес:</strong> {HUSHBAY_CONFIG.contact.address.join(', ')}
              </div>
              <div className="mt-1 tabular-nums">
                <strong>Если есть вопросы:</strong> {HUSHBAY_CONFIG.contact.phone}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={downloadIcs}
                className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center rounded-full border border-[#2f7a60] bg-white px-5 text-[15px] font-semibold text-[#2f7a60] transition-colors hover:bg-[#eef7f3]"
              >
                Добавить в календарь (.ics)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[46px] cursor-pointer items-center justify-center rounded-full border-0 bg-[#9fdcc3] px-6 text-[15px] font-semibold text-[#1d3a2f] transition-colors hover:bg-[#8bd2b5]"
              >
                Готово
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
