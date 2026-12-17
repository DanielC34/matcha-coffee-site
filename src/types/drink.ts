import { ExtraId, FlavourId, IceLevel, SugarLevel } from '../config/menu';

export type StepIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;
// 0: ready for Pearls (Step 1)
// 1: Pearls done -> ready for Tea (Step 2)
// 2: Tea done -> ready for Milk (Step 3)
// 3: Milk done -> ready for Seal (Step 4)
// 4: Seal done -> ready for Shake (Step 5)
// 5: Shake done -> ready for Pop (Step 6)
// 6: Pop done -> Finished (Sip mode)

export type ActiveAction =
  | null
  | 'dropping-pearls'
  | 'pouring-tea'
  | 'pouring-milk'
  | 'sealing'
  | 'shaking-auto'
  | 'popping';

export interface DrinkConfig {
  orderNumber: number;
  flavourId: FlavourId;
  extras: ExtraId[];
  sugar: SugarLevel;
  ice: IceLevel;
}

export const STEP_LABELS = [
  'Pearls',
  'Tea',
  'Milk',
  'Seal',
  'Shake',
  'Pop',
] as const;

export const STEP_HINTS: Record<StepIndex, string> = {
  0: 'drag the pearls in ↘',
  1: 'now pour the tea ↘',
  2: 'add the milk ↘',
  3: 'seal it ↘',
  4: 'now shake it!',
  5: 'stab the straw ↓',
  6: 'hold the cup to sip!',
};
