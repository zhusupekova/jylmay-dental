import { useState } from 'react';
import { CHAPTERS } from '../data/hushbayConfig';

interface StoryRailProps {
  currentChapter: number;
  dark: boolean;
  visible: boolean;
  onSelectChapter: (index: number) => void;
  onOpenPartB: () => void;
}

export function StoryRail({
  currentChapter,
  dark,
  visible,
  onSelectChapter,
  onOpenPartB,
}: StoryRailProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | 'more' | null>(null);

  if (!visible) return null;

  const strokeColor = dark ? '#f3efe6' : '#9a7f3e';
  const lineColor = dark ? 'rgba(232,220,180,.35)' : 'rgba(150,130,80,.35)';

  return (
    <nav
      aria-label="Главы истории"
      className="fixed right-3 top-1/2 z-40 hidden h-[min(370px,62vh)] w-6 -translate-y-1/2 flex-col items-center justify-between md:flex lg:right-6"
    >
      <div
        aria-hidden="true"
        style={{ backgroundColor: lineColor }}
        className="absolute bottom-10 left-[11px] top-2 w-[2px] rounded-sm transition-colors duration-500"
      />

      {CHAPTERS.map((ch) => {
        const isActive = ch.index === currentChapter;
        const showLabel = hoveredIdx === ch.index;
        return (
          <button
            key={ch.id}
            type="button"
            aria-label={ch.title}
            aria-current={isActive ? 'step' : undefined}
            onClick={() => onSelectChapter(ch.index)}
            onMouseEnter={() => setHoveredIdx(ch.index)}
            onMouseLeave={() => setHoveredIdx(null)}
            onFocus={() => setHoveredIdx(ch.index)}
            onBlur={() => setHoveredIdx(null)}
            className="relative flex h-6 w-6 cursor-pointer items-center justify-center border-0 bg-transparent p-0 focus-visible:rounded-full focus-visible:outline-2 focus-visible:outline-[#b49a5c]"
          >
            <span
              style={{
                borderColor: strokeColor,
                backgroundColor: isActive ? strokeColor : 'transparent',
                transform: `scale(${isActive ? 1 : 0.55})`,
                boxShadow: isActive
                  ? dark
                    ? '0 0 0 4px rgba(243,239,230,.2)'
                    : '0 0 0 4px rgba(154,127,62,.16)'
                  : 'none',
              }}
              className="h-3.5 w-3.5 rounded-full border-2 transition-all duration-300"
            />
            <span
              className={`font-mono-hud pointer-events-none absolute right-8 whitespace-nowrap rounded-md bg-[#16222b] px-2.5 py-1 text-xs text-[#f3efe6] shadow-md transition-all duration-200 ${
                showLabel ? 'translate-x-0 opacity-100' : 'translate-x-1.5 opacity-0'
              }`}
            >
              {ch.label}
            </span>
          </button>
        );
      })}

      <button
        type="button"
        aria-label="Подробнее: цены в сомах, отзывы и адрес в Бишкеке"
        onClick={onOpenPartB}
        onMouseEnter={() => setHoveredIdx('more')}
        onMouseLeave={() => setHoveredIdx(null)}
        onFocus={() => setHoveredIdx('more')}
        onBlur={() => setHoveredIdx(null)}
        className="relative flex h-6 w-6 cursor-pointer items-center justify-center border-0 bg-transparent p-0 focus-visible:rounded-full focus-visible:outline-2 focus-visible:outline-[#b49a5c]"
      >
        <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
          <path
            d="M7 2v10M2 7h10"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <span
          className={`font-mono-hud pointer-events-none absolute right-8 whitespace-nowrap rounded-md bg-[#16222b] px-2.5 py-1 text-xs text-[#f3efe6] shadow-md transition-all duration-200 ${
            hoveredIdx === 'more' ? 'translate-x-0 opacity-100' : 'translate-x-1.5 opacity-0'
          }`}
        >
          Цены и отзывы
        </span>
      </button>
    </nav>
  );
}
