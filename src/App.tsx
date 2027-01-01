import { useCallback, useEffect, useRef, useState } from 'react';
import { BookingModal } from './components/BookingModal';
import { HushbayHeader } from './components/HushbayHeader';
import { PracticalBits, type PracticalSectionId } from './components/PracticalBits';
import { StoryChapters } from './components/StoryChapters';
import { StoryRail } from './components/StoryRail';
import { CHAPTERS } from './data/hushbayConfig';
import {
  ToothStage,
  type RepairStep,
  type TreatmentPreviewId,
} from './three/ToothStage';

const REPAIR_SEQUENCE: RepairStep[] = ['numb', 'clean', 'fill', 'seal'];
const BREATHE_HOLD_MS = 2600;

export default function App() {
  const [chapter, setChapter] = useState(0);
  const [inPartB, setInPartB] = useState(false);

  // Booking modal state
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingReason, setBookingReason] = useState<string | undefined>(undefined);
  const [bookingCelebration, setBookingCelebration] = useState(false);

  // Chapter 01 breathing exercise state
  const [isCalm, setIsCalm] = useState(false);
  const [isInhaling, setIsInhaling] = useState(false);
  const [breatheProgress, setBreatheProgress] = useState(0);

  // Chapter 02 waiting room alert
  const [waitingAlert, setWaitingAlert] = useState(false);

  // Chapter 04 repair procedure step
  const [repairStep, setRepairStep] = useState<RepairStep>('numb');
  const [repairManualTick, setRepairManualTick] = useState(0);

  // Chapter 06 hovered/selected treatment card preview
  const [activeTreatment, setActiveTreatment] = useState<TreatmentPreviewId>(null);

  // Part B deep-link scroll/highlight targets
  const [scrollTarget, setScrollTarget] = useState<PracticalSectionId | null>(null);
  const [highlightPriceId, setHighlightPriceId] = useState<string | null>(null);

  const navCooldownRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);

  const activeChapterMeta = CHAPTERS[chapter] ?? CHAPTERS[0];
  const isDark = activeChapterMeta.dark;

  // Breathing hold animation loop
  const handleHoldStart = useCallback(() => {
    if (chapter !== 0 || inPartB || bookingOpen) return;
    if (holdRafRef.current) cancelAnimationFrame(holdRafRef.current);
    setIsInhaling(true);
    holdStartRef.current = performance.now();

    const step = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const p = Math.min(1, elapsed / BREATHE_HOLD_MS);
      setBreatheProgress(p);
      if (p >= 1) {
        setIsCalm(true);
        setIsInhaling(false);
        holdRafRef.current = null;
        return;
      }
      holdRafRef.current = requestAnimationFrame(step);
    };
    holdRafRef.current = requestAnimationFrame(step);
  }, [chapter, inPartB, bookingOpen]);

  const handleHoldEnd = useCallback(() => {
    if (holdRafRef.current) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setIsInhaling(false);
    setBreatheProgress((prev) => (prev >= 1 ? 1 : 0));
  }, []);

  useEffect(() => {
    return () => {
      if (holdRafRef.current) cancelAnimationFrame(holdRafRef.current);
    };
  }, []);

  // Chapter 02 periodic ticket call & alarm clock nudge
  useEffect(() => {
    if (chapter !== 1 || inPartB) {
      setWaitingAlert(false);
      return;
    }
    const startTimer = window.setTimeout(() => setWaitingAlert(true), 2400);
    const interval = window.setInterval(() => {
      setWaitingAlert((prev) => !prev);
    }, 5200);
    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(interval);
    };
  }, [chapter, inPartB]);

  // Chapter 04 auto-cycle through Numb -> Clean -> Fill -> Seal
  useEffect(() => {
    if (chapter !== 3 || inPartB) return;
    const idx = REPAIR_SEQUENCE.indexOf(repairStep);
    const delay = repairStep === 'seal' ? 4200 : 2800;
    const t = window.setTimeout(() => {
      const next = REPAIR_SEQUENCE[(idx + 1) % REPAIR_SEQUENCE.length];
      setRepairStep(next);
    }, delay);
    return () => window.clearTimeout(t);
  }, [chapter, inPartB, repairStep, repairManualTick]);

  // Reset repair to 'numb' when entering Ch 04
  useEffect(() => {
    if (chapter === 3) {
      setRepairStep('numb');
    }
    if (chapter !== 5) {
      setActiveTreatment(null);
    }
  }, [chapter]);

  const goToChapter = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
    setInPartB(false);
    setChapter(clamped);
  }, []);

  const openPartBSection = useCallback((section?: PracticalSectionId, priceId?: string) => {
    setScrollTarget(section ?? null);
    setHighlightPriceId(priceId ?? null);
    setInPartB(true);
  }, []);

  const clearPartBTargets = useCallback(() => {
    setScrollTarget(null);
    setHighlightPriceId(null);
  }, []);

  const openBooking = useCallback((reason?: string) => {
    setBookingReason(reason);
    setBookingOpen(true);
  }, []);

  const triggerBookCelebration = useCallback(() => {
    setBookingCelebration(true);
    window.setTimeout(() => setBookingCelebration(false), 1800);
  }, []);

  // Global Wheel, Touch & Keyboard navigation across Chapters 01..07 and Part B
  useEffect(() => {
    const advanceStory = (dir: 1 | -1) => {
      const now = Date.now();
      if (now - navCooldownRef.current < 560) return;
      navCooldownRef.current = now;

      if (dir === 1) {
        if (chapter < CHAPTERS.length - 1) {
          setChapter((c) => c + 1);
        } else {
          setScrollTarget(null);
          setHighlightPriceId(null);
          setInPartB(true);
        }
      } else {
        if (chapter > 0) {
          setChapter((c) => c - 1);
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (bookingOpen || inPartB) return;
      if (Math.abs(e.deltaY) < 18) return;
      e.preventDefault();
      advanceStory(e.deltaY > 0 ? 1 : -1);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (bookingOpen || inPartB || e.touches.length !== 1) return;
      touchStartYRef.current = e.touches[0].clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (bookingOpen || inPartB || touchStartYRef.current === null) return;
      const dy = e.changedTouches[0].clientY - touchStartYRef.current;
      touchStartYRef.current = null;
      if (Math.abs(dy) < 42) return;
      advanceStory(dy < 0 ? 1 : -1);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (bookingOpen || inPartB) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        advanceStory(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        advanceStory(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToChapter(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToChapter(CHAPTERS.length - 1);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bookingOpen, inPartB, chapter, goToChapter]);

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      {/* Persistent Translucent Header */}
      <HushbayHeader
        currentChapter={chapter}
        dark={isDark}
        inPartB={inPartB}
        onLogoClick={() => goToChapter(0)}
        onGoTreatments={() => goToChapter(5)}
        onGoPracticalSection={(section) => openPartBSection(section)}
        onOpenBooking={openBooking}
      />

      {/* Right-Edge Chapter Navigation Rail */}
      <StoryRail
        currentChapter={chapter}
        dark={isDark}
        visible={!inPartB}
        onSelectChapter={goToChapter}
        onOpenPartB={() => openPartBSection()}
      />

      {/* 7 Fullscreen Interactive Story Chapters */}
      <StoryChapters
        chapter={chapter}
        isCalm={isCalm}
        breatheProgress={breatheProgress}
        isInhaling={isInhaling}
        waitingAlert={waitingAlert}
        repairStep={repairStep}
        activeTreatment={activeTreatment}
        onHoldStart={handleHoldStart}
        onHoldEnd={handleHoldEnd}
        onOpenBooking={openBooking}
        onSelectRepairStep={(step) => {
          setRepairStep(step);
          setRepairManualTick((n) => n + 1);
        }}
        onHoverTreatment={setActiveTreatment}
        onGoPriceRow={(id) => openPartBSection('prices', id)}
        onOpenPartB={() => openPartBSection()}
        onBookCelebration={triggerBookCelebration}
      />

      {/* 3D Procedural Tooth Stage */}
      <ToothStage
        chapter={chapter}
        inPartB={inPartB}
        isCalm={isCalm}
        breatheProgress={breatheProgress}
        isInhaling={isInhaling}
        waitingAlert={waitingAlert}
        repairStep={repairStep}
        activeTreatment={activeTreatment}
        bookingCelebration={bookingCelebration}
        onToothHoldStart={handleHoldStart}
        onToothHoldEnd={handleHoldEnd}
      />

      {/* Part B: Practical Clinic Details */}
      <PracticalBits
        visible={inPartB}
        scrollTarget={scrollTarget}
        highlightPriceId={highlightPriceId}
        onClearTargets={clearPartBTargets}
        onBackToStory={() => {
          setInPartB(false);
          setChapter(CHAPTERS.length - 1);
        }}
        onOpenBooking={openBooking}
      />

      {/* 3-Step Booking Modal */}
      <BookingModal
        open={bookingOpen}
        initialReason={bookingReason}
        onClose={() => setBookingOpen(false)}
      />
    </div>
  );
}
