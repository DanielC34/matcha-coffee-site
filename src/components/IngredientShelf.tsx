import React from 'react';
import { formatPrice } from '../config/business';
import { ExtraId, FlavourId, IceLevel, MENU, SugarLevel } from '../config/menu';
import { DrinkConfig, StepIndex } from '../types/drink';
import { ExtraIllustration, FlavourIllustration } from './illustrations/PropsSvg';

interface IngredientShelfProps {
  drink: DrinkConfig;
  step: StepIndex;
  onSelectFlavour: (id: FlavourId) => void;
  onToggleExtra: (id: ExtraId) => void;
  onSelectSugar: (sugar: SugarLevel) => void;
  onSelectIce: (ice: IceLevel) => void;
}

export const IngredientShelf: React.FC<IngredientShelfProps> = ({
  drink,
  step,
  onSelectFlavour,
  onToggleExtra,
  onSelectSugar,
  onSelectIce,
}) => {
  const lockedBySeal = step >= 4; // Can edit flavour/extras/ice any time before sealing
  const lockedAfterPearls = step >= 1; // Pearls/boba/jelly drop at Step 1; cheese foam pours at Step 3

  return (
    <section
      aria-label="Ingredient shelf"
      className="w-full rounded-3xl bg-[#fffaf3]/78 backdrop-blur-md border border-[#2a1a12]/10 shadow-[0_8px_30px_rgba(42,26,18,0.05)] px-4 py-4 sm:px-6 sm:py-5"
    >
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-5">
        {/* Group 1: FLAVOUR */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between mb-2.5">
            <h2 className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#7a6455]">
              Flavour
            </h2>
            {lockedBySeal && (
              <span className="text-[11px] text-[#7a6455]">Cup sealed</span>
            )}
          </div>

          <div className="shelf-scroll flex items-stretch gap-2.5 overflow-x-auto pb-1.5 xl:grid xl:grid-cols-6 xl:overflow-visible">
            {MENU.flavours.map((flavour) => {
              const selected = drink.flavourId === flavour.id;
              return (
                <button
                  key={flavour.id}
                  type="button"
                  disabled={lockedBySeal}
                  aria-pressed={selected}
                  onClick={() => onSelectFlavour(flavour.id)}
                  className={`shrink-0 w-[108px] xl:w-auto flex flex-col items-center rounded-2xl px-2.5 py-2.5 text-center transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                    selected
                      ? 'bg-[#fffaf3] border-2 border-[#ff6f91] shadow-[0_4px_12px_rgba(255,111,145,0.18)]'
                      : 'bg-[#fffaf3]/65 border border-[#2a1a12]/10 hover:border-[#2a1a12]/30 hover:bg-[#fffaf3]'
                  }`}
                >
                  <FlavourIllustration flavourId={flavour.id} className="w-10 h-10" />
                  <span className="mt-1.5 text-xs font-semibold text-[#2a1a12] whitespace-nowrap">
                    {flavour.shortName}
                  </span>
                  <span className="text-[11px] text-[#7a6455] tabular-nums">
                    {formatPrice(flavour.price)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hairline divider on wide desktop */}
        <div className="hidden xl:block w-px self-stretch bg-[#2a1a12]/10" />

        {/* Group 2: EXTRAS + SUGAR + ICE */}
        <div className="flex flex-col md:flex-row xl:flex-row items-stretch md:items-start gap-5 shrink-0">
          {/* EXTRAS */}
          <div className="min-w-0">
            <h2 className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#7a6455] mb-2.5">
              Extras
            </h2>
            <div className="shelf-scroll flex items-stretch gap-2.5 overflow-x-auto pb-1.5">
              {MENU.extras
                .filter((e) => !e.included)
                .map((extra) => {
                  const selected = drink.extras.includes(extra.id);
                  const isTopping = extra.id === 'popping-boba' || extra.id === 'lychee-jelly';
                  const disabled =
                    lockedBySeal || (isTopping && lockedAfterPearls) || (extra.id === 'cheese-foam' && step >= 3);
                  return (
                    <button
                      key={extra.id}
                      type="button"
                      disabled={disabled}
                      aria-pressed={selected}
                      onClick={() => onToggleExtra(extra.id)}
                      className={`shrink-0 w-[104px] flex flex-col items-center rounded-2xl px-2.5 py-2.5 text-center transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 ${
                        selected
                          ? 'bg-[#fffaf3] border-2 border-[#ff6f91] shadow-[0_4px_12px_rgba(255,111,145,0.18)]'
                          : 'bg-[#fffaf3]/65 border border-[#2a1a12]/10 hover:border-[#2a1a12]/30 hover:bg-[#fffaf3]'
                      }`}
                    >
                      <ExtraIllustration extraId={extra.id} className="w-10 h-10" />
                      <span className="mt-1.5 text-xs font-semibold text-[#2a1a12] whitespace-nowrap">
                        {extra.name}
                      </span>
                      <span className="text-[11px] text-[#7a6455] tabular-nums">
                        +{formatPrice(extra.price)}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* SUGAR & ICE */}
          <div className="flex flex-col justify-between gap-3 shrink-0">
            <div>
              <h2 className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#7a6455] mb-1.5">
                Sugar
              </h2>
              <div className="inline-flex items-center rounded-full bg-[#f1e4d4] p-1 border border-[#2a1a12]/10">
                {MENU.sugarLevels.map((lvl) => {
                  const active = drink.sugar === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectSugar(lvl)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#2a1a12] text-[#fffaf3]'
                          : 'text-[#7a6455] hover:text-[#2a1a12]'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#7a6455] mb-1.5">
                Ice
              </h2>
              <div className="inline-flex items-center rounded-full bg-[#f1e4d4] p-1 border border-[#2a1a12]/10">
                {MENU.iceLevels.map((lvl) => {
                  const active = drink.ice === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={step >= 2}
                      aria-pressed={active}
                      onClick={() => onSelectIce(lvl)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap ${
                        active
                          ? 'bg-[#2a1a12] text-[#fffaf3]'
                          : 'text-[#7a6455] hover:text-[#2a1a12]'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
