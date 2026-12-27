/**
 * The presets of Weton Wheel: a birth date, or a weekday (1 is Monday) with a pasaran (1 is
 * Legi), and the date the search starts from. A `null` date is the reader's today, so no birth
 * date is made up for the reader; the first preset, the opening state, has none.
 */

/** What a weton is read from: a birth date, or the pair itself. */
export type WetonStart =
  | {
      readonly kind: "birth";
      /** The date as typed. */
      readonly birth: string;
      readonly afterSunset: boolean;
    }
  | {
      readonly kind: "pair";
      readonly weekday: number;
      readonly pasaran: number;
    };

interface WetonPreset {
  id: string;
  label: string;
  description: string;
  start: WetonStart;
  from: string | null;
}

const born = (birth: string, afterSunset = false): WetonStart => ({
  kind: "birth",
  birth,
  afterSunset,
});

export const WETON_WHEEL_PRESETS: readonly WetonPreset[] = [
  {
    id: "next-tuesday-kliwon",
    label: "The next Tuesday Kliwon",
    description: "from today",
    start: { kind: "pair", weekday: 2, pasaran: 5 },
    from: null,
  },
  {
    id: "friday-legi-1945",
    label: "Born 17 August 1945",
    description: "the weton of 17 August 1945",
    start: born("1945-08-17"),
    from: null,
  },
  {
    id: "leap-day",
    label: "Born on 29 February",
    description: "29 February 2000",
    start: born("2000-02-29"),
    from: null,
  },
  {
    id: "leap-day-after-sunset",
    label: "29 February, after sunset",
    description: "read as 1 March 2000",
    start: born("2000-02-29", true),
    from: null,
  },
];
