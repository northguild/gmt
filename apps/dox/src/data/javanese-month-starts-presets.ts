/**
 * The presets of Javanese Month Starts. Each names the crescent rule its third row starts from.
 * A date typed by a preset is an example to try, not a date anyone announced.
 */

/** The crescent example the tool opens with. */
export const OPENING_EXAMPLE = "western-sumatra";

/** The Javanese years all three rows have dates for. */
export const YEAR_BOUNDS = { min: 1950, max: 1986 } as const;

export interface JavaneseStartsPreset {
  id: string;
  label: string;
  description: string;
  /** `null` for the reader's own Javanese year and month. */
  year: number | null;
  /** The month shown; `null` for the reader's own. */
  month: string | null;
  /** The announced start typed for `month`, or `""`. */
  announced: string;
  example: string;
}

const PASA = "M09";

const preset = (
  id: string,
  label: string,
  description: string,
  year: number,
  announced = "",
): JavaneseStartsPreset => ({
  id,
  label,
  description,
  year,
  month: PASA,
  announced,
  example: OPENING_EXAMPLE,
});

/** Why the tool opens on its first preset. */
export const openingNote =
  "Opens on an example crescent rule for the third row, not the rule of any authority.";

export const JAVANESE_STARTS_PRESETS: readonly JavaneseStartsPreset[] = [
  {
    id: "this-year",
    label: "This year",
    description: "Your Javanese year, open on the month you are in.",
    year: null,
    month: null,
    announced: "",
    example: OPENING_EXAMPLE,
  },
  preset(
    "one-day-together",
    "Asapon and the rule agree",
    "1956: Asapon and the computed Islamic rule begin every month together.",
    1956,
  ),
  preset(
    "both-ways",
    "Earlier and later months",
    "1959: the computed rule is a day later than Asapon in some months and a day earlier in others.",
    1959,
  ),
  preset(
    "typed-start",
    "A typed start, a day early",
    "1959 with 18 February 2026 typed for Pasa, a day before the Islamic rule's start: an example to try, not a date anyone announced.",
    1959,
    "2026-02-18",
  ),
  preset(
    "last-asapon-year",
    "The last year of Asapon",
    "1986, the last Javanese year the Asapon count reads.",
    1986,
  ),
];
