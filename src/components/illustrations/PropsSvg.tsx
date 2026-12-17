import React from 'react';
import { ExtraId, FlavourId } from '../../config/menu';

interface SvgProps {
  className?: string;
}

/**
 * Consistent soft-product illustration style:
 * Warm ink stroke (#2a1a12), soft inner shading, gentle floor shadow, clean geometric shapes.
 */

export const SinglePearlSvg: React.FC<SvgProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <ellipse cx="16" cy="27" rx="9" ry="2.5" fill="#3a2218" fillOpacity="0.14" />
    <circle cx="16" cy="16" r="10.5" fill="#3a2218" stroke="#2a1a12" strokeWidth="1.6" />
    <circle cx="15" cy="15" r="7.5" fill="#4f2f21" fillOpacity="0.55" />
    <path
      d="M11 11.5C12.2 9.7 14.3 9 16.5 9.2"
      stroke="#fffaf3"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeOpacity="0.82"
    />
    <circle cx="19.5" cy="11.2" r="1.2" fill="#fffaf3" fillOpacity="0.7" />
  </svg>
);

export const PearlBowlSvg: React.FC<SvgProps> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 84 72" fill="none" className={className} aria-hidden="true">
    <ellipse cx="42" cy="63" rx="26" ry="5" fill="#3a2218" fillOpacity="0.14" />
    {/* Piled pearls inside bowl */}
    <g>
      <circle cx="28" cy="29" r="5.5" fill="#3a2218" stroke="#2a1a12" strokeWidth="1.4" />
      <circle cx="38" cy="26" r="5.8" fill="#472a1e" stroke="#2a1a12" strokeWidth="1.4" />
      <circle cx="49" cy="27" r="5.5" fill="#3a2218" stroke="#2a1a12" strokeWidth="1.4" />
      <circle cx="57" cy="31" r="5.2" fill="#472a1e" stroke="#2a1a12" strokeWidth="1.4" />
      <circle cx="23" cy="34" r="5.3" fill="#472a1e" stroke="#2a1a12" strokeWidth="1.4" />
      <circle cx="33" cy="33" r="5.8" fill="#3a2218" stroke="#2a1a12" strokeWidth="1.4" />
      <circle cx="44" cy="33" r="5.8" fill="#3a2218" stroke="#2a1a12" strokeWidth="1.4" />
      <circle cx="54" cy="35" r="5.4" fill="#3a2218" stroke="#2a1a12" strokeWidth="1.4" />
      {/* Highlights */}
      <circle cx="36.5" cy="24" r="1.4" fill="#fffaf3" fillOpacity="0.7" />
      <circle cx="47.5" cy="25" r="1.3" fill="#fffaf3" fillOpacity="0.7" />
      <circle cx="26.5" cy="27" r="1.2" fill="#fffaf3" fillOpacity="0.65" />
      <circle cx="42.5" cy="31" r="1.4" fill="#fffaf3" fillOpacity="0.65" />
    </g>
    {/* Ceramic bowl */}
    <path
      d="M13 34H71C70 50.5 58 59 42 59C26 59 14 50.5 13 34Z"
      fill="#fffaf3"
      stroke="#2a1a12"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M18 39C20 49 29 54 42 54C55 54 64 49 66 39"
      stroke="#e6d6c3"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <ellipse cx="42" cy="34" rx="29" ry="4.5" fill="none" stroke="#2a1a12" strokeWidth="2" />
    {/* Bowl foot */}
    <path
      d="M31 58.5L33 62H51L53 58.5"
      fill="#efe2d2"
      stroke="#2a1a12"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

export const TeaPitcherSvg: React.FC<SvgProps & { teaColor?: string }> = ({
  className = 'w-16 h-16',
  teaColor = '#9a5a2e',
}) => (
  <svg viewBox="0 0 84 84" fill="none" className={className} aria-hidden="true">
    <ellipse cx="40" cy="76" rx="23" ry="4.5" fill="#3a2218" fillOpacity="0.14" />
    {/* Glass Handle */}
    <path
      d="M55 28C67 28 71 36 70 46C69 54 63 59 54 60"
      stroke="#2a1a12"
      strokeWidth="4.5"
      strokeLinecap="round"
    />
    <path
      d="M55 28C67 28 71 36 70 46C69 54 63 59 54 60"
      stroke="#fffaf3"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Pitcher Glass Body */}
    <path
      d="M19 20L12 16C11 15.5 11.5 14 13 14H55C57.5 14 59 16 58.5 18.5L54 68C53.6 71.5 50.6 74 47 74H27C23.4 74 20.4 71.5 20 68L19 20Z"
      fill="#fffaf3"
      fillOpacity="0.65"
      stroke="#2a1a12"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Steeped Tea Liquid */}
    <path
      d="M21.2 38H55.2L52.6 67.5C52.3 70.1 50.1 72 47.5 72H26.5C23.9 72 21.7 70.1 21.4 67.5L21.2 38Z"
      fill={teaColor}
      fillOpacity="0.9"
    />
    <ellipse cx="38.2" cy="38" rx="17" ry="3.2" fill={teaColor} />
    <ellipse cx="38.2" cy="37.6" rx="16.5" ry="2.6" fill="#fffaf3" fillOpacity="0.22" />
    {/* Glass highlight */}
    <path
      d="M25 25L26 65"
      stroke="#ffffff"
      strokeWidth="3"
      strokeLinecap="round"
      strokeOpacity="0.6"
    />
    <ellipse cx="38" cy="14.5" rx="19" ry="2.5" fill="#fffaf3" fillOpacity="0.5" stroke="#2a1a12" strokeWidth="1.6" />
  </svg>
);

export const MilkJugSvg: React.FC<SvgProps> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 84 84" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="steelGrad" x1="18" y1="20" x2="62" y2="70" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f5f1ec" />
        <stop offset="35%" stopColor="#d9d2cb" />
        <stop offset="68%" stopColor="#f8f5f0" />
        <stop offset="100%" stopColor="#bdb4aa" />
      </linearGradient>
    </defs>
    <ellipse cx="42" cy="76" rx="22" ry="4.5" fill="#3a2218" fillOpacity="0.14" />
    {/* Steel Handle */}
    <path
      d="M54 31C65 31 69 39 68 48C67 56 61 61 55 62"
      stroke="#2a1a12"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="M54 31C65 31 69 39 68 48C67 56 61 61 55 62"
      stroke="#e6dfd7"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Frothing Pitcher Body */}
    <path
      d="M20 26L14 21C13 20 14 18.5 15.5 18.5H54.5C56.5 18.5 58 20.2 57.5 22.5L56 32L59 69C59.2 72 56.8 74 53.8 74H24.2C21.2 74 18.8 72 19 69L20 26Z"
      fill="url(#steelGrad)"
      stroke="#2a1a12"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Milk meniscus inside opening */}
    <ellipse cx="38" cy="21" rx="16" ry="2.8" fill="#fffdf9" stroke="#2a1a12" strokeWidth="1.4" />
    {/* Vertical steel sheen */}
    <path
      d="M27 32L26 67"
      stroke="#ffffff"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeOpacity="0.72"
    />
  </svg>
);

export const StrawSvg: React.FC<SvgProps & { vertical?: boolean }> = ({
  className = 'w-14 h-16',
  vertical = false,
}) => (
  <svg viewBox="0 0 64 84" fill="none" className={className} aria-hidden="true">
    <g transform={vertical ? undefined : 'rotate(24 32 42)'}>
      {/* Drop shadow */}
      {!vertical && <ellipse cx="32" cy="76" rx="10" ry="3" fill="#3a2218" fillOpacity="0.12" />}
      {/* Main pink straw */}
      <path
        d="M27 8H37V66L27 75V8Z"
        fill="#ff6f91"
        stroke="#2a1a12"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Specular highlight */}
      <path d="M30.5 12V64" stroke="#ffb3c6" strokeWidth="2.4" strokeLinecap="round" />
      {/* Top opening */}
      <ellipse cx="32" cy="8" rx="5" ry="1.8" fill="#ff94ae" stroke="#2a1a12" strokeWidth="1.6" />
    </g>
  </svg>
);

export const SyrupJarSvg: React.FC<SvgProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 64 72" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="66" rx="18" ry="3.5" fill="#3a2218" fillOpacity="0.14" />
    {/* Glass jar */}
    <rect
      x="15"
      y="20"
      width="34"
      height="44"
      rx="9"
      fill="#fffaf3"
      fillOpacity="0.75"
      stroke="#2a1a12"
      strokeWidth="2"
    />
    {/* Rich brown sugar syrup */}
    <path
      d="M17 34H47V55C47 59 44 62 40 62H24C20 62 17 59 17 55V34Z"
      fill="#5c2a12"
    />
    {/* Label */}
    <rect x="20" y="38" width="24" height="16" rx="3" fill="#fffaf3" stroke="#2a1a12" strokeWidth="1.2" />
    <path d="M25 44H39M27 49H37" stroke="#7a3f1d" strokeWidth="1.8" strokeLinecap="round" />
    {/* Lid */}
    <rect x="19" y="12" width="26" height="8" rx="3" fill="#c79a73" stroke="#2a1a12" strokeWidth="2" />
    <path d="M21 26V56" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.55" />
  </svg>
);

export const SealingMachineSvg: React.FC<SvgProps & { pressing?: boolean }> = ({
  className = 'w-28 h-36',
  pressing = false,
}) => (
  <svg viewBox="0 0 120 156" fill="none" className={className} aria-hidden="true">
    <ellipse cx="60" cy="146" rx="44" ry="6" fill="#3a2218" fillOpacity="0.14" />
    {/* Base & Rear Column */}
    <rect x="18" y="122" width="84" height="20" rx="6" fill="#fffaf3" stroke="#2a1a12" strokeWidth="2.2" />
    <rect x="22" y="114" width="76" height="10" rx="4" fill="#e6d6c3" stroke="#2a1a12" strokeWidth="1.8" />
    <path
      d="M72 34H94C97 34 99 36 99 39V122H72V34Z"
      fill="#f3e5d5"
      stroke="#2a1a12"
      strokeWidth="2.2"
    />
    {/* Upper Sealing Head */}
    <rect x="18" y="20" width="80" height="40" rx="10" fill="#fffaf3" stroke="#2a1a12" strokeWidth="2.2" />
    {/* Film Roll Accent */}
    <circle cx="42" cy="40" r="11" fill="#ff6f91" fillOpacity="0.22" stroke="#2a1a12" strokeWidth="1.8" />
    <circle cx="42" cy="40" r="4.5" fill="#ff6f91" stroke="#2a1a12" strokeWidth="1.6" />
    {/* Status indicator bar */}
    <rect x="64" y="34" width="20" height="6" rx="3" fill="#8fb35a" stroke="#2a1a12" strokeWidth="1.4" />
    {/* Heated Sealing Plate */}
    <g
      style={{
        transform: pressing ? 'translateY(22px)' : 'translateY(0px)',
        transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <rect x="38" y="58" width="6" height="16" fill="#b7aba0" stroke="#2a1a12" strokeWidth="1.6" />
      <rect x="24" y="70" width="38" height="10" rx="4" fill="#3a2218" stroke="#2a1a12" strokeWidth="2" />
    </g>
    {/* Cup Holder Ring on Base */}
    <ellipse cx="44" cy="116" rx="20" ry="4" fill="#fffaf3" stroke="#2a1a12" strokeWidth="1.8" />
    {/* Lever Handle on the right */}
    <g
      style={{
        transform: pressing ? 'rotate(38deg)' : 'rotate(0deg)',
        transformOrigin: '99px 50px',
        transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <path d="M99 50L112 22" stroke="#2a1a12" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="112" cy="20" r="6" fill="#ff6f91" stroke="#2a1a12" strokeWidth="2" />
    </g>
  </svg>
);

export const PoppingBobaBowlSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="49" rx="19" ry="3.5" fill="#3a2218" fillOpacity="0.13" />
    <circle cx="22" cy="24" r="5" fill="#ff4d6d" stroke="#2a1a12" strokeWidth="1.3" />
    <circle cx="32" cy="21" r="5.3" fill="#ff6b85" stroke="#2a1a12" strokeWidth="1.3" />
    <circle cx="42" cy="24" r="5" fill="#e63956" stroke="#2a1a12" strokeWidth="1.3" />
    <circle cx="27" cy="28" r="5" fill="#e63956" stroke="#2a1a12" strokeWidth="1.3" />
    <circle cx="37" cy="28" r="5" fill="#ff4d6d" stroke="#2a1a12" strokeWidth="1.3" />
    <circle cx="30.5" cy="19.5" r="1.4" fill="#ffffff" />
    <circle cx="20.5" cy="22.5" r="1.2" fill="#ffffff" />
    <circle cx="40.5" cy="22.5" r="1.2" fill="#ffffff" />
    <path
      d="M11 28H53C52 40 43 46 32 46C21 46 12 40 11 28Z"
      fill="#fffaf3"
      stroke="#2a1a12"
      strokeWidth="1.8"
    />
  </svg>
);

export const LycheeJellyBowlSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="49" rx="19" ry="3.5" fill="#3a2218" fillOpacity="0.13" />
    <rect x="19" y="18" width="10" height="10" rx="2.5" transform="rotate(-12 19 18)" fill="#fff6eb" stroke="#2a1a12" strokeWidth="1.3" />
    <rect x="30" y="15" width="10" height="10" rx="2.5" transform="rotate(10 30 15)" fill="#fcebd6" stroke="#2a1a12" strokeWidth="1.3" />
    <rect x="38" y="19" width="10" height="10" rx="2.5" transform="rotate(20 38 19)" fill="#fffaf3" stroke="#2a1a12" strokeWidth="1.3" />
    <rect x="24" y="22" width="10" height="10" rx="2.5" transform="rotate(6 24 22)" fill="#fffdf9" stroke="#2a1a12" strokeWidth="1.3" />
    <path
      d="M11 28H53C52 40 43 46 32 46C21 46 12 40 11 28Z"
      fill="#fffaf3"
      stroke="#2a1a12"
      strokeWidth="1.8"
    />
  </svg>
);

export const CheeseFoamJugSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 60" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="54" rx="17" ry="3.5" fill="#3a2218" fillOpacity="0.13" />
    <path d="M44 26C52 26 54 32 53 38C52 43 48 46 43 46" stroke="#2a1a12" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M44 26C52 26 54 32 53 38C52 43 48 46 43 46" stroke="#fffaf3" strokeWidth="1.5" strokeLinecap="round" />
    <path
      d="M18 22L14 19H44V47C44 50 41.5 52 38.5 52H23.5C20.5 52 18 50 18 47V22Z"
      fill="#fffaf3"
      stroke="#2a1a12"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Thick cream foam puff */}
    <path
      d="M19 20C19 15 24 13 29 14C32 11 38 12 40 15C43 16 44 18 43 21H19Z"
      fill="#fff7e2"
      stroke="#2a1a12"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const TeaTinSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 60 64" fill="none" className={className} aria-hidden="true">
    <ellipse cx="30" cy="58" rx="16" ry="3" fill="#3a2218" fillOpacity="0.13" />
    <rect x="14" y="18" width="32" height="38" rx="5" fill="#9a5a2e" stroke="#2a1a12" strokeWidth="1.8" />
    <rect x="13" y="13" width="34" height="7" rx="3" fill="#d9b28a" stroke="#2a1a12" strokeWidth="1.8" />
    <rect x="19" y="27" width="22" height="19" rx="3" fill="#fffaf3" stroke="#2a1a12" strokeWidth="1.3" />
    <path d="M30 31C33 34 33 39 30 42C27 39 27 34 30 31Z" fill="#8fb35a" stroke="#2a1a12" strokeWidth="1.2" />
  </svg>
);

export const MatchaBowlSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 58" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="52" rx="19" ry="3.5" fill="#3a2218" fillOpacity="0.13" />
    {/* Bamboo whisk */}
    <path d="M40 12L46 8L49 12L43 16Z" fill="#e0bd89" stroke="#2a1a12" strokeWidth="1.4" />
    <path d="M34 26L41 14L44 16L39 28" stroke="#c89e64" strokeWidth="2.5" strokeLinecap="round" />
    {/* Matcha liquid */}
    <ellipse cx="30" cy="28" rx="18" ry="4.5" fill="#8fb35a" stroke="#2a1a12" strokeWidth="1.6" />
    <circle cx="25" cy="28" r="1.5" fill="#c7de9f" />
    <circle cx="33" cy="27" r="1.2" fill="#c7de9f" />
    {/* Ceramic chawan bowl */}
    <path
      d="M11 28H49C48 41 40 48 30 48C20 48 12 41 11 28Z"
      fill="#f3e6d6"
      stroke="#2a1a12"
      strokeWidth="1.8"
    />
  </svg>
);

export const TaroRootSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 58" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="51" rx="19" ry="3.5" fill="#3a2218" fillOpacity="0.13" />
    {/* Whole taro root */}
    <path
      d="M16 32C14 21 23 13 33 14C42 15 47 22 44 33C42 42 35 46 27 46C20 46 17 40 16 32Z"
      fill="#8e6cc7"
      stroke="#2a1a12"
      strokeWidth="1.8"
    />
    <path d="M21 24C25 22 30 22 34 24" stroke="#5e4191" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M20 31C23 30 26 30 29 31" stroke="#5e4191" strokeWidth="1.5" strokeLinecap="round" />
    {/* Sliced taro face */}
    <ellipse cx="41" cy="36" rx="11" ry="9" fill="#dfd2f5" stroke="#2a1a12" strokeWidth="1.8" />
    <circle cx="38" cy="34" r="1" fill="#7c57ba" />
    <circle cx="43" cy="37" r="1" fill="#7c57ba" />
    <circle cx="40" cy="39" r="0.9" fill="#7c57ba" />
  </svg>
);

export const MangoSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 58" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="51" rx="17" ry="3.5" fill="#3a2218" fillOpacity="0.13" />
    {/* Leaf */}
    <path
      d="M34 15C38 10 46 10 49 14C44 18 39 18 34 15Z"
      fill="#8fb35a"
      stroke="#2a1a12"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {/* Mango body */}
    <path
      d="M32 14C43 14 48 23 46 33C44 43 35 48 26 47C18 46 15 38 18 29C21 20 25 14 32 14Z"
      fill="#f5a631"
      stroke="#2a1a12"
      strokeWidth="1.8"
    />
    <path d="M23 24C25 20 28 18 31 18" stroke="#ffd585" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const StrawberriesSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 58" fill="none" className={className} aria-hidden="true">
    <ellipse cx="32" cy="51" rx="19" ry="3.5" fill="#3a2218" fillOpacity="0.13" />
    {/* Back strawberry */}
    <path
      d="M36 20C43 20 48 26 46 34C44 41 39 45 35 45C31 45 27 40 27 33C27 25 30 20 36 20Z"
      fill="#e8577a"
      stroke="#2a1a12"
      strokeWidth="1.7"
    />
    {/* Front strawberry */}
    <path
      d="M25 22C32 22 36 28 34 36C32 43 28 47 24 47C20 47 15 41 15 34C15 26 19 22 25 22Z"
      fill="#ff6f91"
      stroke="#2a1a12"
      strokeWidth="1.8"
    />
    {/* Leafy cap */}
    <path
      d="M18 22L25 17L32 22L27 24L25 20L22 24Z"
      fill="#8fb35a"
      stroke="#2a1a12"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Seeds */}
    <circle cx="21" cy="30" r="0.9" fill="#fffaf3" />
    <circle cx="27" cy="31" r="0.9" fill="#fffaf3" />
    <circle cx="24" cy="37" r="0.9" fill="#fffaf3" />
    <circle cx="29" cy="38" r="0.9" fill="#fffaf3" />
  </svg>
);

export const TakeawayBagSvg: React.FC<SvgProps> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 72 78" fill="none" className={className} aria-hidden="true">
    <ellipse cx="36" cy="72" rx="22" ry="4" fill="#3a2218" fillOpacity="0.14" />
    {/* Twisted rope handles */}
    <path
      d="M26 26V17C26 11.5 30.5 7 36 7C41.5 7 46 11.5 46 17V26"
      stroke="#2a1a12"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M26 26V17C26 11.5 30.5 7 36 7C41.5 7 46 11.5 46 17V26"
      stroke="#ff9ab3"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    {/* Pink Bag Body */}
    <path
      d="M16 24H56L60 67C60 69 58.5 70 56.5 70H15.5C13.5 70 12 69 12 67L16 24Z"
      fill="#ff8aa6"
      stroke="#2a1a12"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Bag Fold / Gusset */}
    <path d="M51 24L54 69" stroke="#d95b7a" strokeWidth="1.6" strokeLinecap="round" />
    {/* Cream Stamp Sticker */}
    <rect x="23" y="37" width="26" height="20" rx="4" fill="#fffaf3" stroke="#2a1a12" strokeWidth="1.5" />
    <circle cx="32" cy="47" r="3" fill="#3a2218" />
    <circle cx="40" cy="47" r="3" fill="#ff6f91" />
  </svg>
);

export const FlavourIllustration: React.FC<{ flavourId: FlavourId; className?: string }> = ({
  flavourId,
  className = 'w-11 h-11',
}) => {
  switch (flavourId) {
    case 'classic':
      return <TeaTinSvg className={className} />;
    case 'brown-sugar':
      return <SyrupJarSvg className={className} />;
    case 'matcha':
      return <MatchaBowlSvg className={className} />;
    case 'taro':
      return <TaroRootSvg className={className} />;
    case 'mango':
      return <MangoSvg className={className} />;
    case 'strawberry':
      return <StrawberriesSvg className={className} />;
  }
};

export const ExtraIllustration: React.FC<{ extraId: ExtraId; className?: string }> = ({
  extraId,
  className = 'w-11 h-11',
}) => {
  switch (extraId) {
    case 'tapioca':
      return <PearlBowlSvg className={className} />;
    case 'popping-boba':
      return <PoppingBobaBowlSvg className={className} />;
    case 'lychee-jelly':
      return <LycheeJellyBowlSvg className={className} />;
    case 'cheese-foam':
      return <CheeseFoamJugSvg className={className} />;
  }
};
