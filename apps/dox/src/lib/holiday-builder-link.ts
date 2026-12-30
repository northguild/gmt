/**
 * The permalink that opens rules in the Holiday Rule Builder. The Feast Finder and the Baháʼí
 * day tools both hand their rules over through it, so the Builder's link has one writer.
 */
import { formatRuleLines } from "./holiday-codec";
import type { StoredRule } from "./holiday-stored-rule";
import { YEAR_MAX, YEAR_MIN } from "./holiday-rule-builder";
import { encodeWidgetPermalink } from "./widget-permalink";

/**
 * The link for `rules` in `year`. The Builder reads a year only within its own range, so a year
 * outside it, or `null`, is left out and the Builder shows its own. `weekend` is written as the
 * Builder writes it, a list of ISO weekday numbers; leave it out to keep the Builder's own.
 */
export function holidayBuilderLink(
  rules: readonly StoredRule[],
  year: number | null,
  weekend?: readonly number[],
): string {
  const inRange = year !== null && year >= YEAR_MIN && year <= YEAR_MAX;
  return encodeWidgetPermalink("holidays", {
    rules: formatRuleLines(rules),
    ...(weekend === undefined ? {} : { weekend: weekend.join(",") }),
    ...(inRange ? { year } : {}),
  });
}
