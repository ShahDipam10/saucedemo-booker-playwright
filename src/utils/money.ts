/** Sauce Demo charges 8% tax (verified on a 1-item and a 6-item order). */
export const TAX_RATE = 0.08;

/** 2999 -> "$29.99" */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** "$29.99" or "Item total: $129.94" -> cents. Throws if no amount is present. */
export function parseCents(text: string): number {
  const match = /\$(\d+)\.(\d{2})/.exec(text);
  if (!match) {
    throw new Error(`No money amount found in "${text}"`);
  }
  return Number(match[1]) * 100 + Number(match[2]);
}

export function sumCents(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** Tax rounded to the nearest cent, computed on integer cents. */
export function taxCents(subtotalCents: number): number {
  return Math.round(subtotalCents * TAX_RATE);
}

export interface OrderTotals {
  subtotal: number;
  tax: number;
  total: number;
}

export function calculateTotals(priceCents: readonly number[]): OrderTotals {
  const subtotal = sumCents(priceCents);
  const tax = taxCents(subtotal);
  return { subtotal, tax, total: subtotal + tax };
}
