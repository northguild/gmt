/*
 * The Tibetan calendar in its Phugpa form, the most common of the versions in use inside and outside
 * Tibet (Janson, section 1), which the Men-Tsee-Khang almanacs follow. Tsurphu, Bhutanese and the
 * other Tibetan versions are separate calendars. The rule, and why GMT computes it, are in
 * `kalacakra.ts`; this file holds the Phugpa starting values.
 *
 * Sources: Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285): section 7 for the 1927
 * epoch, section A.1 for 1447 as the year Phugpa began, section 4 for the royal year. Edward Henning,
 * kalacakra.org, "Tibetan Calendar Epochs", gives the same epoch from "Essence of the Kalkī": mean
 * date 6;57,53,2,20, Moon 13;103 and Sun 25;9,10,4,32.
 */
import {
  type KalacakraCalendar,
  kalacakraCalendar,
  type KalacakraConstants,
  type KalacakraFields,
} from "./kalacakra";

/** Every field of a Tibetan date. */
interface TibetanFields extends KalacakraFields {
  /** The year count printed on Tibetan calendars: `year` plus 127. */
  royalYear: number;
}

/** 1447-01-26, New Year of 1447 and the first day the calendar reads. */
export const TIBETAN_FIRST_EPOCH_DAY = -190_997;

/** The Phugpa epoch of 1927. */
export const PHUGPA: KalacakraConstants = {
  epochYear: 1927,
  beta: 129,
  epochJulianDay: 2_424_972,
  epochParts: 10_914,
  moonIndex: 1741,
  sunIndex: 3288,
  firstEpochDay: TIBETAN_FIRST_EPOCH_DAY,
};

/** The Tibetan calendar for the shared add and until algorithms; every member is O(1). */
export const TIBETAN_CALENDAR: KalacakraCalendar =
  /* @__PURE__ */ kalacakraCalendar(PHUGPA);

/**
 * Every Tibetan field of the date `epochDay` names.
 * @throws RangeError outside `TIBETAN_FIRST_EPOCH_DAY` to `MAX_EPOCH_DAY` (TC39 `ISODateWithinLimits`)
 */
export function tibetanFieldsAt(epochDay: number): TibetanFields {
  const fields = TIBETAN_CALENDAR.fullFieldsAt(epochDay);

  return { ...fields, royalYear: fields.year + 127 };
}
