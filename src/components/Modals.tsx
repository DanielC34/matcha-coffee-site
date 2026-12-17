import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { BUSINESS, formatPrice } from '../config/business';
import { calculateDrinkTotal, FlavourId, getFlavourById, MENU } from '../config/menu';
import { DrinkConfig } from '../types/drink';
import {
  ExtraIllustration,
  FlavourIllustration,
  TakeawayBagSvg,
} from './illustrations/PropsSvg';

interface ModalWrapperProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}

const ModalWrapper: React.FC<ModalWrapperProps> = ({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2a1a12]/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`relative w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-3xl bg-[#fffaf3] border-2 border-[#2a1a12]/15 shadow-[0_24px_60px_rgba(42,26,18,0.22)] p-6 sm:p-7`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center bg-[#f6ece0] text-[#2a1a12] hover:bg-[#ff6f91] hover:text-[#fffaf3] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        {children}
      </div>
    </div>
  );
};

export const MenuBoardModal: React.FC<{
  open: boolean;
  onClose: () => void;
  selectedFlavourId: FlavourId;
  locked: boolean;
  onSelectFlavour: (id: FlavourId) => void;
}> = ({ open, onClose, selectedFlavourId, locked, onSelectFlavour }) => (
  <ModalWrapper open={open} onClose={onClose} title="Pop & Pearl Menu Board" maxWidth="max-w-2xl">
    <div className="rounded-2xl border-2 border-[#2a1a12]/20 bg-[#fffdf9] p-5 sm:p-6">
      <div className="text-center border-b border-dashed border-[#2a1a12]/20 pb-4">
        <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a6455]">House Menu</p>
        <h2 className="font-serif-display text-3xl text-[#2a1a12] mt-1">
          Fresh-brewed tea, <span className="italic text-[#ff6f91]">shaken to order.</span>
        </h2>
      </div>

      {/* Flavours */}
      <div className="mt-5">
        <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#7a6455] mb-3">
          Milk Teas &amp; Fruit Brews
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MENU.flavours.map((flavour) => {
            const active = selectedFlavourId === flavour.id;
            return (
              <button
                key={flavour.id}
                type="button"
                disabled={locked}
                onClick={() => {
                  onSelectFlavour(flavour.id);
                  onClose();
                }}
                className={`flex items-start gap-3 rounded-2xl p-3 text-left transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-65 ${
                  active
                    ? 'bg-[#fff3f6] border-2 border-[#ff6f91]'
                    : 'bg-[#f6ece0]/55 border border-[#2a1a12]/10 hover:border-[#ff6f91]'
                }`}
              >
                <FlavourIllustration flavourId={flavour.id} className="w-12 h-12 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-serif-display text-lg text-[#2a1a12] leading-tight">
                      {flavour.name}
                    </span>
                    <span className="text-sm font-medium tabular-nums text-[#2a1a12]">
                      {formatPrice(flavour.price)}
                    </span>
                  </div>
                  <p className="text-xs text-[#7a6455] mt-1 leading-relaxed">
                    {flavour.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Extras */}
      <div className="mt-6 pt-4 border-t border-dashed border-[#2a1a12]/20">
        <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#7a6455] mb-3">
          Toppings &amp; Caps
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MENU.extras.map((extra) => (
            <div
              key={extra.id}
              className="flex items-center gap-3 rounded-2xl bg-[#f6ece0]/45 border border-[#2a1a12]/10 p-3"
            >
              <ExtraIllustration extraId={extra.id} className="w-11 h-11 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-serif-display text-base text-[#2a1a12]">{extra.name}</span>
                  <span className="text-xs font-medium tabular-nums text-[#7a6455]">
                    {extra.included ? 'Included' : `+${formatPrice(extra.price)}`}
                  </span>
                </div>
                <p className="text-xs text-[#7a6455] mt-0.5">{extra.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </ModalWrapper>
);

export const AboutModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => (
  <ModalWrapper open={open} onClose={onClose} title="About Pop & Pearl">
    <div className="text-center py-2">
      <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a6455]">Our Shop</p>
      <h2 className="font-serif-display text-3xl text-[#2a1a12] mt-1">
        Pop <span className="italic text-[#ff6f91]">&amp;</span> Pearl
      </h2>
      <p className="mt-4 text-base text-[#2a1a12] leading-relaxed max-w-md mx-auto">
        {BUSINESS.aboutCopy}
      </p>
      <p className="mt-3 text-sm text-[#7a6455]">{BUSINESS.shortLine}</p>
      <div className="mt-6">
        <button type="button" onClick={onClose} className="jelly-btn jelly-btn-pink px-6 py-2.5 text-sm font-medium">
          Back to the bar
        </button>
      </div>
    </div>
  </ModalWrapper>
);

export const VisitModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => (
  <ModalWrapper open={open} onClose={onClose} title="Visit Pop & Pearl">
    <div className="text-center py-2">
      <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a6455]">Find Us</p>
      <h2 className="font-serif-display text-3xl text-[#2a1a12] mt-1">
        Drop by the <span className="italic text-[#ff6f91]">counter</span>
      </h2>
      <div className="mt-5 space-y-3 text-sm text-[#2a1a12] bg-[#f6ece0]/65 rounded-2xl p-5 border border-[#2a1a12]/10">
        <div>
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#7a6455] block">Address</span>
          <span className="font-serif-display text-xl">{BUSINESS.address}</span>
        </div>
        <div>
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#7a6455] block">Hours</span>
          <span className="font-medium">{BUSINESS.hours}</span>
        </div>
        <div>
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#7a6455] block">Phone</span>
          <a
            href={`tel:${BUSINESS.phone.replace(/\s+/g, '')}`}
            className="font-medium underline decoration-[#ff6f91] underline-offset-4 hover:text-[#ff6f91]"
          >
            {BUSINESS.phone}
          </a>
        </div>
        <div>
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#7a6455] block">Instagram</span>
          <span className="font-medium">{BUSINESS.instagram}</span>
        </div>
      </div>
      <div className="mt-6">
        <button type="button" onClick={onClose} className="jelly-btn jelly-btn-ink px-6 py-2.5 text-sm font-medium">
          Close
        </button>
      </div>
    </div>
  </ModalWrapper>
);

export const OrderUpNote: React.FC<{
  open: boolean;
  onClose: () => void;
  drink: DrinkConfig;
  onMakeAnother: () => void;
}> = ({ open, onClose, drink, onMakeAnother }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const flavour = getFlavourById(drink.flavourId);
  const total = calculateDrinkTotal(drink.flavourId, drink.extras);
  const extraNames = [
    'Tapioca pearls',
    ...MENU.extras
      .filter((e) => !e.included && drink.extras.includes(e.id))
      .map((e) => e.name),
  ];

  const mailtoHref = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(
    `Order ahead: ${flavour.name} (Nº ${String(drink.orderNumber).padStart(3, '0')})`
  )}&body=${encodeURIComponent(
    `Hi Pop & Pearl team!\n\nI'd love to grab a ${flavour.name}:\n- Extras: ${extraNames.join(', ')}\n- Sugar: ${drink.sugar}\n- Ice: ${drink.ice}\n- Estimated total: ${formatPrice(total)}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2a1a12]/30 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Order up note"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl bg-[#fffaf3] border-2 border-dashed border-[#ff6f91] shadow-[0_24px_60px_rgba(42,26,18,0.22)] p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close order up note"
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center bg-[#f6ece0] text-[#2a1a12] hover:bg-[#ff6f91] hover:text-[#fffaf3] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Takeaway bag illustration in corner */}
        <div className="flex items-start justify-between gap-4 pr-8">
          <div>
            <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#ff6f91]">
              Order up!
            </span>
            <h2 className="font-serif-display text-3xl text-[#2a1a12] leading-tight mt-1">
              Your {flavour.name} is ready.
            </h2>
          </div>
          <TakeawayBagSvg className="w-16 h-16 shrink-0" />
        </div>

        {/* Summary */}
        <div className="mt-4 rounded-2xl bg-[#f6ece0]/65 border border-[#2a1a12]/10 p-4 text-sm text-[#2a1a12] space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[#7a6455]">Flavour</span>
            <span className="font-medium">{flavour.name}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#7a6455] shrink-0">Extras</span>
            <span className="font-medium text-right">{extraNames.join(', ')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#7a6455]">Sugar &amp; Ice</span>
            <span className="font-medium">
              {drink.sugar} · {drink.ice} ice
            </span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-dotted border-[#2a1a12]/20">
            <span className="text-[#7a6455]">Total</span>
            <span className="font-serif-display text-xl tabular-nums">{formatPrice(total)}</span>
          </div>
        </div>

        <p className="mt-4 text-sm text-[#2a1a12] leading-relaxed">
          Come and grab one for real at <span className="font-medium">{BUSINESS.address}</span>.
          We&apos;re <span className="font-medium">{BUSINESS.hours.toLowerCase()}</span>.
        </p>

        <div className="mt-3 text-sm text-[#7a6455]">
          <span className="font-serif-display italic text-base text-[#ff6f91]">
            Shaken with love
          </span>
          <br />
          The {BUSINESS.name} team
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={mailtoHref}
            className="jelly-btn jelly-btn-pink px-5 py-2.5 text-sm font-medium text-center flex-1 whitespace-nowrap"
          >
            Order ahead ↗
          </a>
          <button
            type="button"
            onClick={onMakeAnother}
            className="jelly-btn jelly-btn-paper px-5 py-2.5 text-sm font-medium whitespace-nowrap"
          >
            Make another
          </button>
        </div>
      </div>
    </div>
  );
};
