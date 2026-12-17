export type FlavourId =
  | 'classic'
  | 'brown-sugar'
  | 'matcha'
  | 'taro'
  | 'mango'
  | 'strawberry';

export type ExtraId = 'tapioca' | 'popping-boba' | 'lychee-jelly' | 'cheese-foam';

export type SugarLevel = '0%' | '25%' | '50%' | '75%' | '100%';
export type IceLevel = 'None' | 'Less' | 'Regular';

export interface FlavourItem {
  id: FlavourId;
  name: string;
  shortName: string;
  price: number;
  teaColor: string;
  mixedColor: string;
  description: string;
}

export interface ExtraItem {
  id: ExtraId;
  name: string;
  price: number;
  included: boolean;
  description: string;
}

export const MENU: {
  flavours: FlavourItem[];
  extras: ExtraItem[];
  sugarLevels: SugarLevel[];
  iceLevels: IceLevel[];
} = {
  flavours: [
    {
      id: 'classic',
      name: 'Classic Milk Tea',
      shortName: 'Classic',
      price: 5.5,
      teaColor: '#9a5a2e',
      mixedColor: '#c79a73',
      description: 'Strong black tea, fresh milk, chewy pearls.',
    },
    {
      id: 'brown-sugar',
      name: 'Brown Sugar',
      shortName: 'Brown Sugar',
      price: 6.0,
      teaColor: '#7a3f1d',
      mixedColor: '#c48e62',
      description: 'Slow-cooked brown sugar syrup and fresh milk, with tiger stripes.',
    },
    {
      id: 'matcha',
      name: 'Matcha',
      shortName: 'Matcha',
      price: 6.25,
      teaColor: '#6f9a3c',
      mixedColor: '#a9c785',
      description: 'Stone-ground matcha, whisked smooth.',
    },
    {
      id: 'taro',
      name: 'Taro',
      shortName: 'Taro',
      price: 6.0,
      teaColor: '#8e6cc7',
      mixedColor: '#c3aee6',
      description: 'Creamy, nutty and naturally purple.',
    },
    {
      id: 'mango',
      name: 'Mango',
      shortName: 'Mango',
      price: 5.75,
      teaColor: '#f2a531',
      mixedColor: '#f7c873',
      description: 'Ripe mango and green tea, bright and sunny.',
    },
    {
      id: 'strawberry',
      name: 'Strawberry',
      shortName: 'Strawberry',
      price: 5.75,
      teaColor: '#e8577a',
      mixedColor: '#f5a8bb',
      description: 'Fresh strawberries and milk. Pink, obviously.',
    },
  ],
  extras: [
    {
      id: 'tapioca',
      name: 'Tapioca pearls',
      price: 0,
      included: true,
      description: 'Always included.',
    },
    {
      id: 'popping-boba',
      name: 'Popping boba',
      price: 0.75,
      included: false,
      description: 'Little bursts of strawberry.',
    },
    {
      id: 'lychee-jelly',
      name: 'Lychee jelly',
      price: 0.75,
      included: false,
      description: 'Soft, sweet and floral.',
    },
    {
      id: 'cheese-foam',
      name: 'Cheese foam',
      price: 1.0,
      included: false,
      description: 'A salty-sweet cream cap.',
    },
  ],
  sugarLevels: ['0%', '25%', '50%', '75%', '100%'],
  iceLevels: ['None', 'Less', 'Regular'],
};

export function getFlavourById(id: FlavourId): FlavourItem {
  return MENU.flavours.find((f) => f.id === id) ?? MENU.flavours[0];
}

export function calculateDrinkTotal(flavourId: FlavourId, selectedExtras: ExtraId[]): number {
  const flavour = getFlavourById(flavourId);
  const extrasTotal = MENU.extras
    .filter((e) => !e.included && selectedExtras.includes(e.id))
    .reduce((sum, e) => sum + e.price, 0);
  return flavour.price + extrasTotal;
}
