import type { Position } from "../internal/position";

/**
 * Where an angle is measured from: `"topocentric"` is the place itself, `"geocentric"` is the
 * Earth's centre. The Moon stands up to about 1 degree lower as seen from the place.
 */
export type CrescentFrame = "topocentric" | "geocentric";

/** A crescent rule that must be met at sunset at one of the places the caller lists. */
export interface CrescentPlaceCriterion {
  /** `"place"`: the values are tested at the listed places. */
  kind: "place";
  /**
   * The least altitude of the Moon's centre at sunset, in degrees from -90 to 90. Refraction is not
   * added, so a rule about the altitude as seen needs a lower value: 3 as seen is about 2.76.
   */
  minimumAltitude: number;
  /** The least angle between the centres of the Moon and the Sun, in degrees from 0 to 180. */
  minimumElongation: number;
  /** Where the altitude is measured from. */
  altitudeFrame: CrescentFrame;
  /** Where the elongation is measured from. */
  elongationFrame: CrescentFrame;
  /**
   * One or more places, each at a latitude from -65 to 65. Meeting the values at any one of them is
   * enough. The horizon is at sea level, so a `height` is accepted and not used.
   */
  places: readonly Position[];
  /** The IANA time zone or UTC offset whose civil date names the evening. */
  timeZone: string;
}

/** How a sighting after 24:00 UT can still count for a `"global"` criterion. */
export interface CrescentExtension {
  /**
   * One or more places, each at a latitude from -65 to 65, where a sighting after 24:00 UT still
   * counts.
   */
  places: readonly Position[];
  /** The place where the conjunction must come before dawn. */
  dawnPlace: Position;
  /**
   * The altitude of the Sun's centre at that dawn, in degrees from -30 to 0, such as -18. The Sun
   * must reach it at `dawnPlace` on every day of the year.
   */
  dawnSunAltitude: number;
}

/** A crescent rule that must be met at sunset somewhere on Earth before 24:00 UT. */
export interface CrescentGlobalCriterion {
  /** `"global"`: the values are tested over the whole Earth. */
  kind: "global";
  /**
   * The least altitude of the Moon's centre at sunset, in degrees from -90 to 90, without
   * refraction.
   */
  minimumAltitude: number;
  /**
   * The least angle between the centres of the Moon and the Sun, in degrees from 0 to 180. It is
   * always measured from the Earth's centre.
   */
  minimumElongation: number;
  /** Where the altitude is measured from. */
  altitudeFrame: CrescentFrame;
  /** The rule for a sighting after 24:00 UT, or `null` when such a sighting never counts. */
  extension: CrescentExtension | null;
}

/** The rule that decides when the crescent starts an Islamic month. */
export type CrescentCriterion =
  | CrescentPlaceCriterion
  | CrescentGlobalCriterion;

/** The first day of one Islamic month, as an authority announced it. */
export interface CrescentMonthStart {
  /** Islamic year (AH), 1438 to 1631. */
  year: number;
  /** `"M01"` (Muharram) to `"M12"` (Dhu al-Hijja). */
  monthCode: string;
  /** The ISO date of day 1. */
  start: string;
}

/** A date's fields in the Islamic calendar that a crescent criterion gives, 1438 to 1631 AH. */
export interface IslamicCrescentCalendarDate {
  /** Islamic year (AH), 1438 to 1631. */
  year: number;
  /** Month, 1 to 12. */
  month: number;
  /** `"M01"` (Muharram) to `"M12"` (Dhu al-Hijja). */
  monthCode: string;
  /** Day of the month, 1 to 30. */
  day: number;
  /** Day of the year, from 1. */
  dayOfYear: number;
  /** 29 or 30. */
  daysInMonth: number;
  /** Days in the year: the sum of its twelve months. */
  daysInYear: number;
  /** Always 12. */
  monthsInYear: number;
  /** True when the year has more than 354 days. */
  inLeapYear: boolean;
}
