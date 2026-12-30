/*
 * The Mongolian calendar in its New Genden (Tögsbuyant) form, the one used in Mongolia, from the
 * text of Sumpa Khenpo Yeshe Paljor with its epoch in 1747. Inner Mongolia reportedly
 * uses another, the "yellow system", which seems to be a version of the Chinese calendar (Janson,
 * section A.11). The rule, and why GMT computes it, are in `kalacakra.ts`; this file holds the New
 * Genden starting values.
 *
 * Sources: Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285), section A.3. Edward
 * Henning, kalacakra.org, "Tibetan Calendar Epochs", "New Genden Calculations", gives the same
 * epoch: mean date 1;55,13,3,333, Moon 24;22 and Sun 26;39,51,0,18.
 */
import {
  type KalacakraCalendar,
  kalacakraCalendar,
  type KalacakraFields,
} from "./kalacakra";

/** 1747-02-10, New Year of 1747 and the first day the calendar reads. */
export const MONGOLIAN_FIRST_EPOCH_DAY = -81_409;

/** The Mongolian calendar for the shared add and until algorithms; every member is O(1). */
export const MONGOLIAN_CALENDAR: KalacakraCalendar =
  /* @__PURE__ */ kalacakraCalendar({
    epochYear: 1747,
    beta: 172,
    epochJulianDay: 2_359_237,
    epochParts: 10_412,
    moonIndex: 3046,
    sunIndex: 3558,
    firstEpochDay: MONGOLIAN_FIRST_EPOCH_DAY,
  });

/**
 * Every Mongolian field of the date `epochDay` names.
 * @throws RangeError outside `MONGOLIAN_FIRST_EPOCH_DAY` to `MAX_EPOCH_DAY` (TC39 `ISODateWithinLimits`)
 */
export function mongolianFieldsAt(epochDay: number): KalacakraFields {
  return MONGOLIAN_CALENDAR.fullFieldsAt(epochDay);
}
