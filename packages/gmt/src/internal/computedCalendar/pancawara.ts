/*
 * The 5-day week (pancawara): 1 Umanis, 2 Paing, 3 Pon, 4 Wage, 5 Kliwon, in the order Reingold &
 * Dershowitz (calendar.l, `bali-pancawara-from-fixed`) and Wariga Siddhi (p. 40) give. It never
 * breaks and 210 divides by 5, so an epoch day is all it needs. The Javanese pasaran is the same
 * week, so a Javanese calendar imports this file.
 */
import { mod } from "./mod";

/**
 * The place of `epochDay` (days from 1970-01-01) in the 5-day week, 1 to 5; 1 is Umanis.
 * @throws RangeError when `epochDay` is not a safe integer
 */
export function pancawaraAt(epochDay: number): number {
  if (!Number.isSafeInteger(epochDay)) {
    throw new RangeError(`Not a safe integer epoch day: ${epochDay}`);
  }
  return mod(epochDay + 3, 5) + 1;
}
