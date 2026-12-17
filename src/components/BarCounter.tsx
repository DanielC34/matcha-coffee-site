import React from 'react';
import {
  MilkJugSvg,
  PearlBowlSvg,
  StrawSvg,
  SyrupJarSvg,
  TeaPitcherSvg,
} from './illustrations/PropsSvg';
import { getFlavourById } from '../config/menu';
import { ActiveAction, DrinkConfig, StepIndex } from '../types/drink';

export type DragPropId = 'pearls' | 'tea' | 'milk' | 'straw';

interface BarCounterProps {
  drink: DrinkConfig;
  step: StepIndex;
  activeAction: ActiveAction;
  draggingProp: DragPropId | null;
  onPropPointerDown: (prop: DragPropId, e: React.PointerEvent<HTMLButtonElement>) => void;
  onPropActivate: (prop: DragPropId) => void;
}

export const BarCounter: React.FC<BarCounterProps> = ({
  drink,
  step,
  activeAction,
  draggingProp,
  onPropPointerDown,
  onPropActivate,
}) => {
  const flavour = getFlavourById(drink.flavourId);

  const propsList: Array<{
    id: DragPropId;
    label: string;
    stepRequired: StepIndex;
    ariaLabel: string;
    renderIcon: () => React.ReactNode;
  }> = [
    {
      id: 'pearls',
      label: drink.flavourId === 'brown-sugar' ? 'Pearls & Syrup' : 'Pearls',
      stepRequired: 0,
      ariaLabel:
        drink.flavourId === 'brown-sugar'
          ? 'Bowl of tapioca pearls and brown sugar syrup jar. Drag over cup or press Enter to drop pearls.'
          : 'Bowl of tapioca pearls. Drag over cup or press Enter to drop pearls.',
      renderIcon: () => (
        <div className="relative flex items-center justify-center">
          <PearlBowlSvg className="w-14 h-12 sm:w-16 sm:h-14" />
          {drink.flavourId === 'brown-sugar' && (
            <SyrupJarSvg className="w-9 h-10 -ml-4 mt-1 drop-shadow-sm" />
          )}
        </div>
      ),
    },
    {
      id: 'tea',
      label: `${flavour.shortName} Tea`,
      stepRequired: 1,
      ariaLabel: `${flavour.name} glass tea pitcher. Drag over cup or press Enter to pour tea.`,
      renderIcon: () => (
        <TeaPitcherSvg className="w-14 h-14 sm:w-16 sm:h-16" teaColor={flavour.teaColor} />
      ),
    },
    {
      id: 'milk',
      label: drink.extras.includes('cheese-foam') ? 'Milk & Foam' : 'Fresh Milk',
      stepRequired: 2,
      ariaLabel: 'Stainless steel milk jug. Drag over cup or press Enter to pour milk.',
      renderIcon: () => <MilkJugSvg className="w-14 h-14 sm:w-16 sm:h-16" />,
    },
    {
      id: 'straw',
      label: 'Pink Straw',
      stepRequired: 5,
      ariaLabel: 'Pink bubble tea straw. Drag onto sealed cup or press Enter to pop the seal.',
      renderIcon: () => <StrawSvg className="w-12 h-14 sm:w-14 sm:h-16" />,
    },
  ];

  return (
    <aside
      aria-label="The Bar ingredients"
      className="flex flex-col items-center lg:items-stretch w-full"
    >
      <div className="text-[11px] uppercase tracking-[0.14em] text-[#7a6455] font-medium mb-2.5 text-center lg:text-left">
        The Bar
      </div>

      {/* On desktop (<1100px above cup as a row, >=1100px vertical column / 2x2 or stack) */}
      <div className="grid grid-cols-4 lg:grid-cols-2 gap-2.5 sm:gap-3 w-full max-w-[440px] lg:max-w-none">
        {propsList.map((item) => {
          const isCurrent = step === item.stepRequired && activeAction === null;
          const isDone = step > item.stepRequired;
          const isBeingDragged = draggingProp === item.id;
          const isDisabled = step !== item.stepRequired || activeAction !== null;

          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.ariaLabel}
              aria-disabled={isDisabled}
              onPointerDown={(e) => {
                if (isDisabled) return;
                onPropPointerDown(item.id, e);
              }}
              onClick={() => {
                // Triggered on keyboard Enter/Space or simple tap when not dragged
                if (isDisabled) return;
                onPropActivate(item.id);
              }}
              style={{ touchAction: 'none' }}
              className={`group relative flex flex-col items-center justify-center rounded-2xl px-2 py-3 transition-all select-none ${
                isCurrent
                  ? 'bg-[#fffaf3] border-2 border-[#ff6f91] shadow-[0_6px_18px_rgba(255,111,145,0.16)] cursor-grab active:cursor-grabbing hover:-translate-y-0.5'
                  : isDone
                  ? 'bg-[#fffaf3]/45 border border-[#2a1a12]/10 opacity-55 cursor-default'
                  : 'bg-[#fffaf3]/65 border border-[#2a1a12]/12 opacity-75 cursor-not-allowed'
              } ${isBeingDragged ? 'opacity-25 scale-95' : ''}`}
            >
              <div
                className={`transition-transform duration-200 ${
                  isCurrent ? 'group-hover:scale-105' : ''
                }`}
              >
                {item.renderIcon()}
              </div>
              <span className="mt-1.5 text-xs font-medium text-[#2a1a12] whitespace-nowrap truncate max-w-full">
                {item.label}
              </span>
              {isDone && (
                <span className="text-[10px] text-[#7a6455] leading-none mt-0.5">Added ✓</span>
              )}
              {isCurrent && (
                <span className="text-[10px] font-medium text-[#ff6f91] leading-none mt-0.5">
                  Drag or tap
                </span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
