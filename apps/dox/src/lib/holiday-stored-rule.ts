/**
 * A holiday rule as the holiday tools hold, link and send it: plain data, no function. The
 * library's own rule on a computed calendar holds functions (`holiday-computed.ts` builds them).
 *
 * Types only.
 */
import type {
  EasterComputus,
  HolidayRule,
  ObservancePolicy,
} from "@northguild/gmt";

/** A month code and day in a computed calendar; `day: -1` is the month's last day. */
export interface ComputedFixedRule {
  name: string;
  kind: "computedFixed";
  calendar: string;
  /** The reckoning, rule or criterion of a calendar that has more than one. */
  version?: string;
  /** The half of the month, where the calendar counts days by the half. */
  fortnight?: string;
  monthCode: string;
  day: number;
  observed?: ObservancePolicy;
}

/** A position of a repeating cycle. */
export type ComputedCycleRule = {
  name: string;
  kind: "computedCycle";
  observed?: ObservancePolicy;
} & (
  | { cycle: "balinese-pawukon"; wuku: number; dayOfWeek: number }
  | { cycle: "javanese-weton"; dayOfWeek: number; pasaran: number }
);

type LibraryEasterRule = Extract<HolidayRule, { kind: "easterRelative" }>;

/** An Easter rule; one still being written has no computus, and the library refuses it. */
type StoredEasterRule = Omit<LibraryEasterRule, "computus"> & {
  computus?: EasterComputus;
};

/** A holiday rule as the tools hold, link and send it: data only, no function. */
export type StoredRule =
  | Exclude<
      HolidayRule,
      { kind: "computedFixed" | "computedCycle" | "easterRelative" }
    >
  | StoredEasterRule
  | ComputedFixedRule
  | ComputedCycleRule;
