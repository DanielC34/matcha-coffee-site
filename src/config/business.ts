export const CURRENCY = '$';

export const BUSINESS = {
  name: 'Pop & Pearl',
  tagline: 'Bubble tea, shaken by you.',
  shortLine: 'Fresh-brewed tea, chewy pearls and real milk. Shaken to order.',
  address: '8 Lantern Lane',
  hours: 'Open daily 11am-9pm',
  phone: '000 000 0000',
  email: 'hello@popandpearl.example',
  instagram: '@popandpearl',
  aboutCopy:
    "We're a small bubble tea shop. Tea brewed fresh every few hours, pearls cooked every morning, and every drink shaken by hand.",
} as const;

export function formatPrice(amount: number): string {
  return `${CURRENCY}${amount.toFixed(2)}`;
}
