/**
 * What the one scan found: the month codes and the longest month the Month and Day selects offer.
 * Pure reads of the scan's `KnownYears`; no calendar rule.
 */
import type { KnownYears } from "./lunar-anniversary-dates";
import type { LunarPair } from "./lunar-calendars";

/** The longest day the select offers before a scan has told it better. */
const FALLBACK_LONGEST = 30;

/**
 * The month codes the scan found, in calendar order. Each year's walk is merged in: a code the
 * list lacks goes right after the code before it in that walk, so a leap month sits beside its
 * common month.
 */
export function monthCodesOf(known: KnownYears, pair: LunarPair): string[] {
  const order: string[] = [];
  for (const year of [...known.keys()].sort((a, b) => a - b)) {
    for (const id of pair) {
      let after = -1;
      for (const { code } of known.get(year)?.[id] ?? []) {
        const at = order.indexOf(code);
        if (at >= 0) after = at;
        else order.splice(++after, 0, code);
      }
    }
  }
  return order;
}

/** The longest month the scan found, in days. */
export function longestMonth(known: KnownYears, pair: LunarPair): number {
  let longest = 0;
  for (const read of known.values()) {
    for (const id of pair) {
      for (const { days } of read[id] ?? [])
        longest = Math.max(longest, days ?? 0);
    }
  }
  return longest === 0 ? FALLBACK_LONGEST : longest;
}
