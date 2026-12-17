import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Smartphone, RotateCcw } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { BarCounter, DragPropId } from './components/BarCounter';
import { CupCanvas, CupCanvasHandle } from './components/CupCanvas';
import {
  MilkJugSvg,
  PearlBowlSvg,
  SealingMachineSvg,
  StrawSvg,
  TeaPitcherSvg,
} from './components/illustrations/PropsSvg';
import { IngredientShelf } from './components/IngredientShelf';
import { AboutModal, MenuBoardModal, OrderUpNote, VisitModal } from './components/Modals';
import { OrderTicket } from './components/OrderTicket';
import { BUSINESS } from './config/business';
import { ExtraId, FlavourId, getFlavourById, IceLevel, SugarLevel } from './config/menu';
import { ActiveAction, DrinkConfig, STEP_HINTS, STEP_LABELS, StepIndex } from './types/drink';

export default function App() {
  const [drink, setDrink] = useState<DrinkConfig>({
    orderNumber: 1,
    flavourId: 'classic',
    extras: [],
    sugar: '50%',
    ice: 'Less',
  });

  const [step, setStep] = useState<StepIndex>(0);
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const [mixProgress, setMixProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [joltKey, setJoltKey] = useState(0);
  const [sealingPress, setSealingPress] = useState(false);
  const [cupNearSealer, setCupNearSealer] = useState(false);
  const [screenShake, setScreenShake] = useState(false);
  const [isCupEmpty, setIsCupEmpty] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Modals
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const [orderUpOpen, setOrderUpOpen] = useState(false);

  // Auto-pilot ("Order" / make it for me)
  const [autoMode, setAutoMode] = useState(false);
  const autoTimerRef = useRef<number | null>(null);

  // DeviceMotion shaking on phones
  const [motionActive, setMotionActive] = useState(false);
  const [motionSupported, setMotionSupported] = useState(false);

  // Cup canvas handle & container ref for hit-testing dragged props
  const cupRef = useRef<CupCanvasHandle | null>(null);
  const cupZoneRef = useRef<HTMLDivElement | null>(null);
  const pourSoundStopRef = useRef<(() => void) | null>(null);

  // Floating prop drag state
  const [dragState, setDragState] = useState<{
    prop: DragPropId;
    startX: number;
    startY: number;
    x: number;
    y: number;
    moved: boolean;
    overCup: boolean;
    strawPush: number;
  } | null>(null);
  const dragTriggeredRef = useRef(false);
  const wasDraggedRef = useRef(false);

  useEffect(() => {
    soundEngine.setEnabled(soundOn);
  }, [soundOn]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);

    if ('DeviceMotionEvent' in window) {
      setMotionSupported(true);
    }
    return () => {
      mq.removeEventListener?.('change', onChange);
    };
  }, []);

  const triggerTicketJolt = useCallback((withSound = true) => {
    setJoltKey((k) => k + 1);
    if (withSound) {
      soundEngine.playTicketPrint();
    }
  }, []);

  // --- Step Execution Handlers ---

  const runPearlsStep = useCallback(() => {
    if (step !== 0 || activeAction !== null) return;
    setActiveAction('dropping-pearls');
    const hasBrownSugar = drink.flavourId === 'brown-sugar';
    const hasPoppingBoba = drink.extras.includes('popping-boba');
    const hasLycheeJelly = drink.extras.includes('lychee-jelly');

    cupRef.current?.spawnPearls(hasBrownSugar, hasPoppingBoba, hasLycheeJelly);
    const duration =
      850 + (hasPoppingBoba ? 280 : 0) + (hasLycheeJelly ? 280 : 0);

    window.setTimeout(() => {
      setActiveAction(null);
      setStep(1);
      triggerTicketJolt();
    }, duration);
  }, [step, activeAction, drink.flavourId, drink.extras, triggerTicketJolt]);

  const runTeaStep = useCallback(() => {
    if (step !== 1 || activeAction !== null) return;
    setActiveAction('pouring-tea');
    const iceCount = drink.ice === 'Regular' ? 7 : drink.ice === 'Less' ? 5 : 0;
    cupRef.current?.startTeaPour(iceCount);
    pourSoundStopRef.current?.();
    pourSoundStopRef.current = soundEngine.startPour('tea');

    window.setTimeout(() => {
      pourSoundStopRef.current?.();
      pourSoundStopRef.current = null;
      setActiveAction(null);
      setStep(2);
      triggerTicketJolt();
    }, 1150);
  }, [step, activeAction, drink.ice, triggerTicketJolt]);

  const runMilkStep = useCallback(() => {
    if (step !== 2 || activeAction !== null) return;
    setActiveAction('pouring-milk');
    const hasCheeseFoam = drink.extras.includes('cheese-foam');
    cupRef.current?.startMilkPour(hasCheeseFoam);
    pourSoundStopRef.current?.();
    pourSoundStopRef.current = soundEngine.startPour('milk');

    window.setTimeout(() => {
      pourSoundStopRef.current?.();
      pourSoundStopRef.current = null;
      setActiveAction(null);
      setStep(3);
      triggerTicketJolt();
    }, 1250);
  }, [step, activeAction, drink.extras, triggerTicketJolt]);

  const runSealStep = useCallback(() => {
    if (step !== 3 || activeAction !== null) return;
    setActiveAction('sealing');
    setSealingPress(true);
    soundEngine.playSealClunk();

    window.setTimeout(() => {
      cupRef.current?.triggerSeal();
    }, 180);

    window.setTimeout(() => {
      setSealingPress(false);
      setActiveAction(null);
      setStep(4);
      triggerTicketJolt();
    }, 520);
  }, [step, activeAction, triggerTicketJolt]);

  const handleShakeComplete = useCallback(() => {
    setMotionActive(false);
    setActiveAction(null);
    setStep(5);
    triggerTicketJolt();
  }, [triggerTicketJolt]);

  const runAutoShakeStep = useCallback(() => {
    if (step !== 4 || activeAction !== null) return;
    if (reducedMotion) {
      cupRef.current?.pulseShake(1);
      return;
    }
    setActiveAction('shaking-auto');
    let ticks = 0;
    const interval = window.setInterval(() => {
      ticks++;
      cupRef.current?.pulseShake(0.92);
      if (ticks >= 36) {
        window.clearInterval(interval);
      }
    }, 45);
  }, [step, activeAction, reducedMotion]);

  const runPopStep = useCallback(() => {
    if (step !== 5 || activeAction === 'popping') return;
    setActiveAction('popping');
    cupRef.current?.setStrawHover(true, 0.72);

    // Brief tense hold before THE POP!
    window.setTimeout(() => {
      cupRef.current?.triggerPop();
      if (!reducedMotion) {
        setScreenShake(true);
        window.setTimeout(() => setScreenShake(false), 300);
      }
      setActiveAction(null);
      setStep(6);
      triggerTicketJolt(false);

      window.setTimeout(() => {
        setOrderUpOpen(true);
      }, 650);
    }, 180);
  }, [step, activeAction, reducedMotion, triggerTicketJolt]);

  const handleNextStep = useCallback(() => {
    if (step === 0) runPearlsStep();
    else if (step === 1) runTeaStep();
    else if (step === 2) runMilkStep();
    else if (step === 3) runSealStep();
    else if (step === 4) runAutoShakeStep();
    else if (step === 5) runPopStep();
  }, [step, runPearlsStep, runTeaStep, runMilkStep, runSealStep, runAutoShakeStep, runPopStep]);

  const handleStartOver = useCallback(() => {
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    pourSoundStopRef.current?.();
    pourSoundStopRef.current = null;
    setAutoMode(false);
    setOrderUpOpen(false);
    setActiveAction(null);
    setSealingPress(false);
    setMotionActive(false);
    setIsCupEmpty(false);
    setMixProgress(0);
    setStep(0);
    cupRef.current?.resetCup();
    setDrink((prev) => ({
      ...prev,
      orderNumber: prev.orderNumber + 1,
    }));
    triggerTicketJolt();
  }, [triggerTicketJolt]);

  // "Order" (Make it for me) auto-pilot progression
  useEffect(() => {
    if (!autoMode) return;
    if (step >= 6) {
      setAutoMode(false);
      return;
    }
    if (activeAction !== null) return;

    autoTimerRef.current = window.setTimeout(() => {
      handleNextStep();
    }, 260);

    return () => {
      if (autoTimerRef.current) {
        window.clearTimeout(autoTimerRef.current);
      }
    };
  }, [autoMode, step, activeAction, handleNextStep]);

  // DeviceMotion listener when enabled on phones
  useEffect(() => {
    if (!motionActive || step !== 4) return;
    let lastX = 0;
    let lastY = 0;
    let lastZ = 0;
    let initialized = false;

    const onMotion = (ev: DeviceMotionEvent) => {
      const acc = ev.accelerationIncludingGravity || ev.acceleration;
      if (!acc) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;
      if (!initialized) {
        lastX = x;
        lastY = y;
        lastZ = z;
        initialized = true;
        return;
      }
      const delta = Math.abs(x - lastX) + Math.abs(y - lastY) + Math.abs(z - lastZ);
      lastX = x;
      lastY = y;
      lastZ = z;
      if (delta > 6) {
        cupRef.current?.pulseShake(Math.min(1.2, delta / 18));
      }
    };

    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [motionActive, step]);

  const handleEnablePhoneShake = async () => {
    const DME = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (DME && typeof DME.requestPermission === 'function') {
      try {
        const res = await DME.requestPermission();
        if (res === 'granted') {
          setMotionActive(true);
        }
      } catch {
        // Fallback to manual / button shake
      }
    } else {
      setMotionActive((v) => !v);
    }
  };

  // --- Dragging Props from The Bar ---

  const handlePropPointerDown = (
    prop: DragPropId,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    dragTriggeredRef.current = false;
    wasDraggedRef.current = false;
    setDragState({
      prop,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      overCup: false,
      strawPush: 0,
    });
  };

  useEffect(() => {
    if (!dragState) return;

    const onPointerMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      const moved = dragState.moved || dist > 8;
      if (moved) {
        wasDraggedRef.current = true;
      }

      const cupRect = cupZoneRef.current?.getBoundingClientRect();
      let overCup = false;
      let strawPush = 0;

      if (cupRect) {
        const inHoriz = e.clientX >= cupRect.left + 20 && e.clientX <= cupRect.right - 20;
        const inVert = e.clientY >= cupRect.top - 20 && e.clientY <= cupRect.bottom - 40;
        overCup = inHoriz && inVert;

        if (dragState.prop === 'straw' && inHoriz && e.clientY >= cupRect.top - 30) {
          // Rim sits around ~28% from top of cup canvas
          const rimY = cupRect.top + cupRect.height * 0.27;
          strawPush = Math.max(0, Math.min(1, (e.clientY - (rimY - 36)) / 68));
          cupRef.current?.setStrawHover(true, strawPush);

          if (strawPush >= 0.88 && !dragTriggeredRef.current) {
            dragTriggeredRef.current = true;
            setDragState(null);
            cupRef.current?.triggerPop();
            if (!reducedMotion) {
              setScreenShake(true);
              window.setTimeout(() => setScreenShake(false), 300);
            }
            setStep(6);
            triggerTicketJolt(false);
            window.setTimeout(() => setOrderUpOpen(true), 650);
            return;
          }
        } else if (dragState.prop === 'straw') {
          cupRef.current?.setStrawHover(false, 0);
        }
      }

      // Auto-pour / drop when dragged over cup for pearls, tea, milk
      if (moved && overCup && !dragTriggeredRef.current && dragState.prop !== 'straw') {
        dragTriggeredRef.current = true;
        const activeProp = dragState.prop;
        setDragState(null);
        if (activeProp === 'pearls') runPearlsStep();
        else if (activeProp === 'tea') runTeaStep();
        else if (activeProp === 'milk') runMilkStep();
        return;
      }

      setDragState((prev) =>
        prev
          ? {
              ...prev,
              x: e.clientX,
              y: e.clientY,
              moved,
              overCup,
              strawPush,
            }
          : null
      );
    };

    const onPointerUp = () => {
      if (dragState.prop === 'straw' && !dragTriggeredRef.current) {
        cupRef.current?.setStrawHover(false, 0);
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [dragState, reducedMotion, runPearlsStep, runTeaStep, runMilkStep, triggerTicketJolt]);

  const handlePropActivate = (prop: DragPropId) => {
    if (dragTriggeredRef.current || wasDraggedRef.current) {
      wasDraggedRef.current = false;
      return;
    }
    if (prop === 'pearls') runPearlsStep();
    else if (prop === 'tea') runTeaStep();
    else if (prop === 'milk') runMilkStep();
    else if (prop === 'straw') runPopStep();
  };

  // --- Shelf Handlers ---

  const handleSelectFlavour = (flavourId: FlavourId) => {
    if (step >= 4) return;
    setDrink((prev) => ({ ...prev, flavourId }));
    triggerTicketJolt();
  };

  const handleToggleExtra = (extraId: ExtraId) => {
    if (step >= 4) return;
    setDrink((prev) => {
      const exists = prev.extras.includes(extraId);
      return {
        ...prev,
        extras: exists ? prev.extras.filter((id) => id !== extraId) : [...prev.extras, extraId],
      };
    });
    triggerTicketJolt();
  };

  const handleSelectSugar = (sugar: SugarLevel) => {
    setDrink((prev) => ({ ...prev, sugar }));
    triggerTicketJolt(false);
  };

  const handleSelectIce = (ice: IceLevel) => {
    if (step >= 2) return;
    setDrink((prev) => ({ ...prev, ice }));
    triggerTicketJolt(false);
  };

  const flavour = getFlavourById(drink.flavourId);
  const mailtoOrderAhead = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(
    `Order ahead — ${flavour.name}`
  )}`;

  const currentHint = (() => {
    if (step === 4 && mixProgress >= 100) return 'Perfectly shaken ✓';
    if (step === 6 && isCupEmpty) return 'all gone — fancy another?';
    return STEP_HINTS[step];
  })();

  return (
    <div className={`min-h-screen flex flex-col ${screenShake ? 'animate-screen-pop' : ''}`}>
      {/* TOP NAVIGATION */}
      <header className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 pt-4 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4">
          {/* Left: Pop & Pearl wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-serif-display text-2xl sm:text-[28px] leading-none text-[#2a1a12] whitespace-nowrap shrink-0"
          >
            Pop <span className="italic text-[#ff6f91]">&amp;</span> Pearl
          </a>

          {/* Centre: Nav Links (moves to second row on <700px mobile) */}
          <nav
            aria-label="Primary navigation"
            className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-center gap-6 sm:gap-7 pt-1 sm:pt-0 border-t sm:border-t-0 border-[#2a1a12]/10 text-sm font-medium text-[#2a1a12]"
          >
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="hover:text-[#ff6f91] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="hover:text-[#ff6f91] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setVisitOpen(true)}
              className="hover:text-[#ff6f91] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              Visit
            </button>
            <button
              type="button"
              disabled={step >= 6 || autoMode}
              onClick={() => setAutoMode(true)}
              className="hover:text-[#ff6f91] underline-offset-4 hover:underline transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
              title="Automatically make your drink step by step"
            >
              Order
            </button>
          </nav>

          {/* Right: Sound toggle + Paper Order ahead button */}
          <div className="order-2 sm:order-3 flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#2a1a12] bg-[#fffaf3]/75 border border-[#2a1a12]/12 hover:bg-[#fffaf3] transition-colors cursor-pointer whitespace-nowrap"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-[#7a6455]" />}
              <span className="hidden sm:inline">{soundOn ? 'Sound on' : 'Sound off'}</span>
            </button>

            <a
              href={mailtoOrderAhead}
              className="jelly-btn jelly-btn-paper px-4 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
            >
              Order ahead ↗
            </a>
          </div>
        </div>
      </header>

      {/* MAIN HEADING */}
      <main id="top" className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-8 pt-2 pb-8 flex flex-col justify-between gap-5">
        <section className="text-center max-w-2xl mx-auto">
          <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#7a6455]">
            Hand-shaken bubble tea
          </p>
          <h1
            className="font-serif-display text-4xl sm:text-5xl text-[#2a1a12] leading-[1.06] mt-1"
            style={{ textWrap: 'balance' }}
          >
            Bubble tea, <span className="italic text-[#ff6f91]">shaken by you.</span>
          </h1>
          <p className="mt-1.5 text-sm sm:text-[15px] text-[#7a6455]">
            Pick a flavour, drop in the pearls, pour, seal and shake. Then pop the straw.
          </p>
        </section>

        {/* COUNTER + SHELF RESPONSIVE GRID */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-6 items-center">
          {/* LEFT COLUMN — THE BAR */}
          <div className="order-2 md:order-1 lg:order-1 md:col-span-12 lg:col-span-3">
            <BarCounter
              drink={drink}
              step={step}
              activeAction={activeAction}
              draggingProp={dragState?.moved ? dragState.prop : null}
              onPropPointerDown={handlePropPointerDown}
              onPropActivate={handlePropActivate}
            />
          </div>

          {/* MIDDLE COLUMN — THE CUP & SEALING MACHINE */}
          <div className="order-1 md:order-2 lg:order-2 md:col-span-7 lg:col-span-6 flex flex-col items-center">
            {/* Handwritten-style pink italic instruction hint */}
            <div className="h-7 flex items-center justify-center mb-1">
              <p
                aria-live="polite"
                className="font-serif-display italic text-xl sm:text-2xl text-[#ff6f91] tracking-wide"
              >
                {currentHint}
              </p>
            </div>

            {/* Cup + Sealing Machine side-by-side stage */}
            <div className="relative flex items-end justify-center w-full max-w-[490px]">
              <div ref={cupZoneRef} className="relative flex items-center justify-center">
                <CupCanvas
                  ref={cupRef}
                  drink={drink}
                  step={step}
                  activeAction={activeAction}
                  mixProgress={mixProgress}
                  onMixProgressChange={setMixProgress}
                  onShakeComplete={handleShakeComplete}
                  onPopTriggered={runPopStep}
                  onCupEmpty={() => setIsCupEmpty(true)}
                  reducedMotion={reducedMotion}
                  isCupEmpty={isCupEmpty}
                  onDragCupNearSealer={setCupNearSealer}
                  onDropCupIntoSealer={runSealStep}
                />

                {/* Refill prompt overlay when sipped empty */}
                {step === 6 && isCupEmpty && (
                  <button
                    type="button"
                    onClick={handleStartOver}
                    className="jelly-btn jelly-btn-pink absolute z-30 inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium"
                    style={{ top: '54%' }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    refill? ↻
                  </button>
                )}
              </div>

              {/* Sealing Machine to the right of the cup */}
              <div className="flex flex-col items-center -ml-8 sm:-ml-3 mb-4 z-20 shrink-0">
                <button
                  type="button"
                  onClick={runSealStep}
                  disabled={step !== 3 || activeAction !== null}
                  aria-label="Bubble tea sealing machine. Click or drag cup into machine to seal."
                  className={`group relative rounded-2xl p-1 sm:p-1.5 transition-all ${
                    step === 3 && activeAction === null
                      ? 'cursor-pointer hover:scale-105'
                      : 'cursor-default opacity-85'
                  } ${
                    cupNearSealer || (step === 3 && activeAction === null)
                      ? 'ring-2 ring-[#ff6f91] ring-offset-4 ring-offset-[#f6ece0] bg-[#fffaf3]/60'
                      : ''
                  }`}
                >
                  <SealingMachineSvg
                    className="w-16 h-24 sm:w-24 sm:h-32"
                    pressing={sealingPress}
                  />
                  {step === 3 && activeAction === null && (
                    <span className="mt-1 block text-[11px] font-medium text-[#ff6f91] whitespace-nowrap">
                      Tap to seal
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Step 5 Shake Meter & Accessible Shake Controls */}
            {step === 4 && (
              <div className="mt-1 mb-2 w-full max-w-[300px] flex flex-col items-center gap-2">
                <div className="w-full flex items-center justify-between text-xs font-semibold text-[#2a1a12]">
                  <span className="uppercase tracking-[0.12em] text-[#7a6455]">Mixed</span>
                  <span className="tabular-nums text-[#ff6f91]">{mixProgress}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={mixProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Drink mixing progress"
                  className="w-full h-3 rounded-full bg-[#fffaf3] border border-[#2a1a12]/15 overflow-hidden p-0.5"
                >
                  <div
                    className="h-full rounded-full bg-[#ff6f91] transition-all duration-100"
                    style={{ width: `${mixProgress}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={runAutoShakeStep}
                    disabled={activeAction !== null}
                    className="jelly-btn jelly-btn-ink px-4 py-1.5 text-xs font-medium whitespace-nowrap"
                  >
                    {reducedMotion ? 'Mix drink ✓' : 'Auto-shake cup'}
                  </button>
                  {motionSupported && (
                    <button
                      type="button"
                      onClick={handleEnablePhoneShake}
                      className={`jelly-btn px-3.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                        motionActive ? 'jelly-btn-pink' : 'jelly-btn-paper'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      {motionActive ? 'Phone shake on' : 'Shake your phone'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Step Rail underneath Cup */}
            <ol
              aria-label="Drink preparation steps"
              className="mt-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
            >
              {STEP_LABELS.map((label, idx) => {
                const isDone = step > idx;
                const isCurrent = step === idx;
                return (
                  <li
                    key={label}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      isCurrent
                        ? 'bg-[#ff6f91] text-[#fffaf3] shadow-xs'
                        : isDone
                        ? 'bg-[#fffaf3] text-[#2a1a12] border border-[#2a1a12]/15'
                        : 'bg-[#fffaf3]/50 text-[#7a6455] border border-[#2a1a12]/8'
                    }`}
                  >
                    <span className="tabular-nums opacity-80">{idx + 1}.</span>
                    <span>{label}</span>
                    {isDone && <span aria-hidden="true">✓</span>}
                  </li>
                );
              })}
            </ol>
          </div>

          {/* RIGHT COLUMN — ORDER TICKET */}
          <div className="order-4 md:order-3 lg:order-3 md:col-span-5 lg:col-span-3">
            <OrderTicket
              drink={drink}
              step={step}
              activeAction={activeAction}
              mixProgress={mixProgress}
              onNextStep={handleNextStep}
              onStartOver={handleStartOver}
              joltKey={joltKey}
            />
          </div>

          {/* INGREDIENT SHELF (order-3 on mobile so it sits above ticket, order-4 on tablet/desktop) */}
          <div className="order-3 md:order-4 lg:order-4 md:col-span-12">
            <IngredientShelf
              drink={drink}
              step={step}
              onSelectFlavour={handleSelectFlavour}
              onToggleExtra={handleToggleExtra}
              onSelectSugar={handleSelectSugar}
              onSelectIce={handleSelectIce}
            />
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 py-5 border-t border-[#2a1a12]/10 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#2a1a12]">
          DROP IT · POUR IT · SHAKE IT · POP IT
        </p>
        <p className="mt-1.5 text-xs text-[#7a6455]">
          {BUSINESS.address} · {BUSINESS.hours} · {BUSINESS.instagram}
        </p>
      </footer>

      {/* FLOATING DRAGGED PROP GHOST */}
      {dragState && dragState.moved && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50"
          style={{
            left: dragState.x,
            top: dragState.y,
            transform:
              dragState.prop === 'straw'
                ? 'translate(-50%, -85%)'
                : dragState.overCup
                ? 'translate(-50%, -50%) rotate(45deg) scale(1.08)'
                : 'translate(-50%, -50%) scale(1.08)',
            transition: 'transform 120ms ease',
          }}
        >
          {dragState.prop === 'pearls' && <PearlBowlSvg className="w-20 h-16 drop-shadow-lg" />}
          {dragState.prop === 'tea' && (
            <TeaPitcherSvg className="w-20 h-20 drop-shadow-lg" teaColor={flavour.teaColor} />
          )}
          {dragState.prop === 'milk' && <MilkJugSvg className="w-20 h-20 drop-shadow-lg" />}
          {dragState.prop === 'straw' && !dragState.overCup && (
            <StrawSvg className="w-14 h-20 drop-shadow-lg" vertical />
          )}
        </div>
      )}

      {/* TOP NAV OVERLAYS & ORDER UP NOTE */}
      <MenuBoardModal
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        selectedFlavourId={drink.flavourId}
        locked={step >= 4}
        onSelectFlavour={handleSelectFlavour}
      />
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <VisitModal open={visitOpen} onClose={() => setVisitOpen(false)} />
      <OrderUpNote
        open={orderUpOpen}
        onClose={() => setOrderUpOpen(false)}
        drink={drink}
        onMakeAnother={handleStartOver}
      />
    </div>
  );
}
