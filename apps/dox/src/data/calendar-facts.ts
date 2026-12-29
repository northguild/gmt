/**
 * One row per calendar GMT works in: the days it has, where it belongs, what its dates were
 * compared with and how far a source has published it. A tool and a page look a calendar up
 * here. The ranges are `calendar-ranges.ts`, the sources `calendar-references.ts`.
 */
import type { CalendarSystem } from "@northguild/gmt";
import type {
  CALENDRICAL_OUTSIDE_REGISTRY,
  CalendricalId,
} from "../lib/calendrical-calendars";
import type { PublishedLimit } from "../lib/published-limit";
import {
  CALENDAR_REFERENCES,
  type CalendarReference,
} from "./calendar-references";
import {
  BAHAI_PUBLISHED,
  BAHAI_RANGE,
  BIKRAM_SAMBAT_RANGE,
  BURMESE_RANGE,
  CRESCENT_RANGE,
  HINDU_LUNISOLAR_RANGE,
  HINDU_SOLAR_RANGES,
  JAPANESE_RANGE,
  KALACAKRA_RANGE,
  KHMER_LUNAR_RANGE,
  KURUP_RANGE,
  LAO_LUNAR_RANGE,
  NEPAL_SAMBAT_RANGE,
  THAI_LUNAR_RANGE,
  UMALQURA_LAST_YEAR,
  UMALQURA_PRINTED,
  VIETNAMESE_RANGE,
} from "./calendar-ranges";
import type { CalendarTopicId } from "./core-topics";
import { BIKRAM_SAMBAT_PUBLISHED } from "./nepal-evidence";

export type CalendarFactId =
  | CalendarSystem
  | CalendricalId
  | keyof typeof CALENDRICAL_OUTSIDE_REGISTRY;

export interface CalendarFact {
  readonly range: { readonly first: string; readonly last: string } | "all";
  readonly region: CalendarTopicId;
  readonly references: readonly CalendarReference[];
  readonly published: PublishedLimit | null;
  readonly limit?: "convert-only" | "caller-rule";
  /** Outside `range` the calendar still gives a date, by an approximation. */
  readonly outside?: "approximate";
  /** What the two ends do not say. */
  readonly rangeNote?: string;
  /** How to write one date in a calendar Temporal and the converter's registry do not hold. */
  readonly example?: CalendarExample;
}

interface CalendarExample {
  /** The `calendrical/<id>` function that reads a date. */
  readonly fn: string;
  /** Its second argument, where the caller has to choose one. */
  readonly value?: string | number;
  /** The choice, in words, printed beside the date. */
  readonly words?: string;
  /** The days this choice reads, where they are not the calendar's whole `range`. */
  readonly range?: { readonly first: string; readonly last: string };
}

/** A choice of `value`, worded as `words`. */
const example = (
  fn: string,
  value?: string | number,
  words?: string,
  range?: CalendarExample["range"],
): Extra => ({
  example: {
    fn,
    ...(value === undefined ? {} : { value }),
    ...(words === undefined ? {} : { words }),
    ...(range === undefined ? {} : { range }),
  },
});

type Extra = Partial<Omit<CalendarFact, "region" | "references">>;

const fact = (
  id: CalendarFactId,
  region: CalendarTopicId,
  extra: Extra = {},
): CalendarFact => ({
  range: "all",
  region,
  references:
    (
      CALENDAR_REFERENCES as Partial<
        Record<CalendarFactId, readonly CalendarReference[]>
      >
    )[id] ?? [],
  published: null,
  ...extra,
});

const ends = ({ first, last }: { first: string; last: string }) => ({
  range: { first, last },
});

/** The years the Intl standard defines a Temporal calendar for. */
const defined = (first: string, last: string, rangeNote?: string): Extra => ({
  range: { first, last },
  outside: "approximate",
  ...(rangeNote === undefined ? {} : { rangeNote }),
});

export const CALENDAR_FACTS: Readonly<Record<CalendarFactId, CalendarFact>> = {
  iso8601: fact("iso8601", "calendars-compare"),
  gregory: fact("gregory", "calendars-compare"),
  hebrew: fact("hebrew", "calendars-compare"),
  persian: fact("persian", "calendars-compare", defined("1206 AP", "1498 AP")),
  chinese: fact("chinese", "calendars-east-asia", defined("1900", "2100")),
  dangi: fact("dangi", "calendars-east-asia", defined("1900", "2050")),
  japanese: fact("japanese", "calendars-east-asia"),
  "japanese-lunisolar": fact("japanese-lunisolar", "calendars-east-asia", {
    ...ends(JAPANESE_RANGE),
    ...example(
      "convertDateToJapaneseLunisolarCalendar",
      "leap-month-11",
      "with the leap-month-11 resolution",
    ),
  }),
  roc: fact("roc", "calendars-east-asia"),
  vietnamese: fact("vietnamese", "calendars-east-asia", ends(VIETNAMESE_RANGE)),
  "balinese-pawukon": fact("balinese-pawukon", "calendars-southeast-asia", {
    limit: "convert-only",
    ...example("convertDateToBalinesePawukon"),
  }),
  buddhist: fact("buddhist", "calendars-southeast-asia"),
  burmese: fact("burmese", "calendars-southeast-asia", ends(BURMESE_RANGE)),
  javanese: fact("javanese", "calendars-southeast-asia", {
    range: { first: KURUP_RANGE.aboge.first, last: BURMESE_RANGE.last },
    rangeNote:
      "Those are the ends of the lunar year. The market day and wuku are read for any date.",
    ...example(
      "convertDateToJavaneseCalendar",
      "asapon",
      "with the asapon count",
      KURUP_RANGE.asapon,
    ),
  }),
  "khmer-lunar": fact(
    "khmer-lunar",
    "calendars-southeast-asia",
    ends(KHMER_LUNAR_RANGE),
  ),
  "lao-lunar": fact(
    "lao-lunar",
    "calendars-southeast-asia",
    ends(LAO_LUNAR_RANGE),
  ),
  "thai-lunar": fact(
    "thai-lunar",
    "calendars-southeast-asia",
    ends(THAI_LUNAR_RANGE),
  ),
  bangla: fact(
    "bangla",
    "calendars-south-asia",
    example("convertDateToBanglaCalendar", "2019", "by the 2019 rule"),
  ),
  "bikram-sambat": fact("bikram-sambat", "calendars-south-asia", {
    ...ends(BIKRAM_SAMBAT_RANGE),
    published: BIKRAM_SAMBAT_PUBLISHED,
  }),
  "hindu-lunisolar": fact("hindu-lunisolar", "calendars-south-asia", {
    ...ends(HINDU_LUNISOLAR_RANGE),
    ...example(
      "convertDateToHinduLunisolarCalendar",
      "shaka-amanta",
      "in the shaka-amanta reckoning",
    ),
  }),
  "hindu-solar": fact("hindu-solar", "calendars-south-asia", {
    range: {
      first: HINDU_SOLAR_RANGES.odia.first,
      last: HINDU_SOLAR_RANGES.malayalam.last,
    },
    rangeNote: "The first and last day differ by a few months between rules.",
    ...example("convertDateToHinduSolarCalendar", "tamil", "by the Tamil rule"),
  }),
  indian: fact("indian", "calendars-south-asia"),
  nanakshahi: fact("nanakshahi", "calendars-south-asia"),
  "nepal-sambat": fact("nepal-sambat", "calendars-south-asia", {
    ...ends(NEPAL_SAMBAT_RANGE),
    ...example("convertDateToNepalSambatCalendar"),
  }),
  mongolian: fact(
    "mongolian",
    "calendars-tibet-mongolia",
    ends(KALACAKRA_RANGE.mongolian),
  ),
  tibetan: fact(
    "tibetan",
    "calendars-tibet-mongolia",
    ends(KALACAKRA_RANGE.tibetan),
  ),
  "islamic-civil": fact("islamic-civil", "calendars-islamic"),
  "islamic-crescent": fact("islamic-crescent", "calendars-islamic", {
    range: {
      first: `${CRESCENT_RANGE.firstYear} AH`,
      last: `${CRESCENT_RANGE.lastYear} AH`,
    },
    limit: "caller-rule",
  }),
  "islamic-tbla": fact("islamic-tbla", "calendars-islamic"),
  "islamic-umalqura": fact(
    "islamic-umalqura",
    "calendars-islamic",
    defined(
      "1300 AH",
      `${UMALQURA_LAST_YEAR} AH`,
      `Its months match the calendar printed in Saudi Arabia from ${UMALQURA_PRINTED.firstYear} to ${UMALQURA_PRINTED.lastYear} AH. In other years a month can start one or two days from the printed one.`,
    ),
  ),
  armenian: fact("armenian", "calendars-christian"),
  coptic: fact("coptic", "calendars-christian"),
  ethioaa: fact("ethioaa", "calendars-christian"),
  ethiopic: fact("ethiopic", "calendars-christian"),
  julian: fact("julian", "calendars-christian"),
  "revised-julian": fact("revised-julian", "calendars-christian"),
  bahai: fact("bahai", "calendars-bahai", {
    ...ends(BAHAI_RANGE),
    published: BAHAI_PUBLISHED,
  }),
  zoroastrian: fact(
    "zoroastrian",
    "calendars-zoroastrian",
    example(
      "convertDateToZoroastrianCalendar",
      "shahenshahi",
      "in the Shahenshahi variant",
    ),
  ),
  maya: fact("maya", "calendars-maya", {
    limit: "convert-only",
    ...example(
      "convertDateToMayaLongCount",
      584283,
      "Long Count, with the 584283 correlation",
    ),
  }),
};
