import React, { useEffect, useState } from 'react';
import { BUSINESS, formatPrice } from '../config/business';
import { calculateDrinkTotal, getFlavourById, MENU } from '../config/menu';
import { ActiveAction, DrinkConfig, StepIndex } from '../types/drink';

interface OrderTicketProps {
  drink: DrinkConfig;
  step: StepIndex;
  activeAction: ActiveAction;
  mixProgress: number;
  onNextStep: () => void;
  onStartOver: () => void;
  joltKey: number;
}

export const OrderTicket: React.FC<OrderTicketProps> = ({
  drink,
  step,
  activeAction,
  mixProgress,
  onNextStep,
  onStartOver,
  joltKey,
}) => {
  const [jolting, setJolting] = useState(false);

  useEffect(() => {
    if (joltKey === 0) return;
    setJolting(true);
    const t = setTimeout(() => setJolting(false), 260);
    return () => clearTimeout(t);
  }, [joltKey]);

  const flavour = getFlavourById(drink.flavourId);
  const total = calculateDrinkTotal(drink.flavourId, drink.extras);
  const optionalExtras = MENU.extras.filter((e) => !e.included && drink.extras.includes(e.id));

  const nextStepLabel = (() => {
    if (step === 0) return 'Drop pearls ↗';
    if (step === 1) return 'Pour tea ↗';
    if (step === 2) return 'Pour milk ↗';
    if (step === 3) return 'Seal cup ↗';
    if (step === 4) return 'Shake drink ↗';
    if (step === 5) return 'Pop straw ↗';
    return 'Drink ready ✓';
  })();

  return (
    <aside aria-label="Order ticket" className="flex flex-col items-center lg:items-end w-full">
      {/* Paper Takeaway Receipt */}
      <div
        className={`w-full max-w-[300px] rounded-2xl bg-[#fffaf3] border border-[#2a1a12]/14 shadow-[0_12px_28px_rgba(42,26,18,0.08)] px-5 py-4 transition-transform ${
          jolting ? 'animate-ticket-jolt' : ''
        }`}
        style={{ transform: 'rotate(-1deg)' }}
      >
        {/* Receipt Top Heading */}
        <div className="text-center">
          <div className="font-serif-display text-2xl leading-none text-[#2a1a12]">
            Pop <span className="italic text-[#ff6f91]">&amp;</span> Pearl
          </div>
          <div className="mt-1.5 text-[10.5px] uppercase tracking-[0.12em] text-[#7a6455] tabular-nums">
            ORDER Nº {String(drink.orderNumber).padStart(3, '0')} · FOR PICKUP
          </div>
        </div>

        {/* Dotted Perforation Line */}
        <div
          aria-hidden="true"
          className="my-3 border-t-2 border-dotted border-[#2a1a12]/20"
        />

        {/* Ticket Lines */}
        <div className="space-y-2 text-[13px] text-[#2a1a12]">
          {/* Base Flavour */}
          <div className="flex items-baseline">
            <span className="font-medium shrink-0">{flavour.name}</span>
            <span className="flex-1 border-b border-dotted border-[#2a1a12]/30 mx-2" />
            <span className="tabular-nums font-medium shrink-0">{formatPrice(flavour.price)}</span>
          </div>

          {/* Tapioca pearls (included) - prints at step >= 1 or shown cleanly */}
          <div
            className={`flex items-baseline transition-opacity duration-200 ${
              step >= 1 ? 'opacity-100' : 'opacity-60'
            }`}
          >
            <span className="shrink-0">
              Tapioca pearls {step >= 1 ? '✓' : ''}
            </span>
            <span className="flex-1 border-b border-dotted border-[#2a1a12]/25 mx-2" />
            <span className="text-[#7a6455] italic shrink-0">included</span>
          </div>

          {/* Brown sugar syrup line if selected */}
          {drink.flavourId === 'brown-sugar' && step >= 1 && (
            <div className="flex items-baseline">
              <span className="shrink-0">Tiger sugar syrup ✓</span>
              <span className="flex-1 border-b border-dotted border-[#2a1a12]/25 mx-2" />
              <span className="text-[#7a6455] italic shrink-0">included</span>
            </div>
          )}

          {/* Optional Extras */}
          {optionalExtras.map((extra) => (
            <div key={extra.id} className="flex items-baseline">
              <span className="shrink-0">{extra.name}</span>
              <span className="flex-1 border-b border-dotted border-[#2a1a12]/30 mx-2" />
              <span className="tabular-nums shrink-0">{formatPrice(extra.price)}</span>
            </div>
          ))}

          {/* Progressive preparation log lines */}
          {step >= 2 && (
            <div className="flex items-baseline text-xs text-[#7a6455]">
              <span className="shrink-0">Fresh-brewed tea</span>
              <span className="flex-1 border-b border-dotted border-[#2a1a12]/20 mx-2" />
              <span className="shrink-0">poured ✓</span>
            </div>
          )}
          {step >= 3 && (
            <div className="flex items-baseline text-xs text-[#7a6455]">
              <span className="shrink-0">Real milk swirl</span>
              <span className="flex-1 border-b border-dotted border-[#2a1a12]/20 mx-2" />
              <span className="shrink-0">added ✓</span>
            </div>
          )}
          {step >= 4 && (
            <div className="flex items-baseline text-xs text-[#7a6455]">
              <span className="shrink-0">Cup lid seal</span>
              <span className="flex-1 border-b border-dotted border-[#2a1a12]/20 mx-2" />
              <span className="shrink-0">sealed ✓</span>
            </div>
          )}
          {(step >= 5 || (step === 4 && mixProgress > 0)) && (
            <div className="flex items-baseline text-xs text-[#7a6455]">
              <span className="shrink-0">Hand-shaken</span>
              <span className="flex-1 border-b border-dotted border-[#2a1a12]/20 mx-2" />
              <span className="tabular-nums shrink-0">
                {step >= 5 ? '100% ✓' : `${mixProgress}%`}
              </span>
            </div>
          )}
          {step >= 6 && (
            <div className="flex items-baseline text-xs font-medium text-[#ff6f91]">
              <span className="shrink-0">Straw puncture</span>
              <span className="flex-1 border-b border-dotted border-[#ff6f91]/40 mx-2" />
              <span className="shrink-0">POP! ✓</span>
            </div>
          )}

          {/* Sugar & Ice preference */}
          <div className="pt-1 text-xs text-[#7a6455]">
            Sugar {drink.sugar} · {drink.ice} ice
          </div>
        </div>

        <div
          aria-hidden="true"
          className="my-3 border-t-2 border-dotted border-[#2a1a12]/20"
        />

        {/* Ticket Footer */}
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#7a6455] tabular-nums">
            STEP {step}/6
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#7a6455]">TOTAL</span>
            <span className="font-serif-display text-2xl leading-none text-[#2a1a12] tabular-nums">
              {formatPrice(total)}
            </span>
          </div>
        </div>
        <div className="mt-2 text-center text-[10px] text-[#7a6455]/80">
          {BUSINESS.address} · {BUSINESS.instagram}
        </div>
      </div>

      {/* Action Buttons below Ticket */}
      <div className="mt-4 flex flex-wrap items-center justify-center lg:justify-end gap-3 w-full max-w-[300px]">
        <button
          type="button"
          onClick={onNextStep}
          disabled={step >= 6 || activeAction !== null}
          className="jelly-btn jelly-btn-pink px-5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 flex-1"
        >
          {step >= 6 ? 'Order up ✓' : nextStepLabel}
        </button>

        <button
          type="button"
          onClick={onStartOver}
          className="jelly-btn jelly-btn-paper px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0"
        >
          Start over
        </button>
      </div>
    </aside>
  );
};
