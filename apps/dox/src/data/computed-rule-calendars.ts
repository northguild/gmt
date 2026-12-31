/**
 * The calendars and repeating cycles a computed holiday rule can name on this site: what each
 * calendar's functions are called, the version it needs and how long its months run.
 */
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_OUTSIDE_REGISTRY,
} from "~/lib/calendrical-calendars";
import { byLabel } from "~/lib/calendar-systems";
import { RULE_LABELS } from "./bangla-calendar";
import { CRESCENT_EXAMPLES } from "./crescent-examples";
import {
  HINDU_RECKONING_LABELS,
  HINDU_SOLAR_RULE_LABELS,
} from "./hindu-calendars";
import { KURUP_NAMES } from "./javanese-names";
import { CALENDAR_NAMES } from "./zoroastrian-calendar";

export interface Choice {
  readonly value: string;
  readonly label: string;
}

export interface ComputedCalendar {
  readonly id: string;
  readonly label: string;
  /** The calendar's part of its function names, as in `buildDateFromJulianCalendarYear`. */
  readonly fn: string;
  /** The field a calendar with more than one version needs; nothing is chosen for the reader. */
  readonly version?: {
    readonly label: string;
    readonly choices: readonly Choice[];
  };
  /** The two halves of a month, where the calendar counts days by the half. */
  readonly fortnights?: readonly Choice[];
  /** The numbers a month's last day can be, highest first. */
  readonly lastDays: readonly number[];
  /** A day number can be printed twice, so the last day asks for the second one first. */
  readonly repeats?: boolean;
}

const choicesOf = (labels: Readonly<Record<string, string>>): Choice[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const labelOf = (id: string): string =>
  CALENDRICAL_CALENDARS.find((c) => c.id === id)?.label ??
  CALENDRICAL_OUTSIDE_REGISTRY[id as keyof typeof CALENDRICAL_OUTSIDE_REGISTRY];

const LUNAR = [30, 29] as const;
const SOLAR_LONG = [32, 31, 30, 29] as const;

/** The library's resolutions of the Japanese lunisolar calendar, as this site names them. */
const RESOLUTION_CHOICES: readonly Choice[] = [
  { value: "leap-month-11", label: "Leap eleventh month" },
  { value: "leap-month-7", label: "Leap seventh month" },
  { value: "leap-month-1", label: "Leap first month" },
];

const ROWS: readonly Omit<ComputedCalendar, "label">[] = [
  { id: "julian", fn: "Julian", lastDays: [31, 30, 29, 28] },
  { id: "revised-julian", fn: "RevisedJulian", lastDays: [31, 30, 29, 28] },
  { id: "armenian", fn: "Armenian", lastDays: [30, 5] },
  { id: "bahai", fn: "Bahai", lastDays: [19, 5, 4] },
  { id: "bikram-sambat", fn: "BikramSambat", lastDays: SOLAR_LONG },
  { id: "nanakshahi", fn: "Nanakshahi", lastDays: [31, 30, 29] },
  { id: "vietnamese", fn: "Vietnamese", lastDays: LUNAR },
  { id: "burmese", fn: "Burmese", lastDays: LUNAR },
  { id: "khmer-lunar", fn: "KhmerLunar", lastDays: LUNAR },
  { id: "lao-lunar", fn: "LaoLunar", lastDays: LUNAR },
  { id: "thai-lunar", fn: "ThaiLunar", lastDays: LUNAR },
  { id: "tibetan", fn: "Tibetan", lastDays: LUNAR, repeats: true },
  { id: "mongolian", fn: "Mongolian", lastDays: LUNAR, repeats: true },
  {
    id: "hindu-lunisolar",
    fn: "HinduLunisolar",
    version: {
      label: "Reckoning",
      choices: choicesOf(HINDU_RECKONING_LABELS),
    },
    fortnights: [
      { value: "shukla", label: "Shukla (waxing)" },
      { value: "krishna", label: "Krishna (waning)" },
    ],
    lastDays: [15, 14],
    repeats: true,
  },
  {
    id: "hindu-solar",
    fn: "HinduSolar",
    version: { label: "Rule", choices: choicesOf(HINDU_SOLAR_RULE_LABELS) },
    lastDays: SOLAR_LONG,
  },
  {
    id: "islamic-crescent",
    fn: "IslamicCrescent",
    version: {
      label: "Criterion",
      choices: CRESCENT_EXAMPLES.map((e) => ({ value: e.id, label: e.label })),
    },
    lastDays: LUNAR,
  },
  {
    id: "bangla",
    fn: "Bangla",
    version: { label: "Rule", choices: choicesOf(RULE_LABELS) },
    lastDays: SOLAR_LONG,
  },
  {
    id: "javanese",
    fn: "Javanese",
    version: { label: "Kurup", choices: choicesOf(KURUP_NAMES) },
    lastDays: LUNAR,
  },
  {
    id: "zoroastrian",
    fn: "Zoroastrian",
    version: { label: "Calendar", choices: choicesOf(CALENDAR_NAMES) },
    lastDays: [30, 6, 5],
  },
  {
    id: "japanese-lunisolar",
    fn: "JapaneseLunisolar",
    version: { label: "Resolution", choices: RESOLUTION_CHOICES },
    lastDays: LUNAR,
  },
  {
    id: "nepal-sambat",
    fn: "NepalSambat",
    fortnights: [
      { value: "thva", label: "Thva (waxing)" },
      { value: "ga", label: "Ga (waning)" },
    ],
    lastDays: [15, 14],
    repeats: true,
  },
];

/** Every calendar a `computedFixed` rule can name here, by label. */
export const COMPUTED_CALENDARS: readonly ComputedCalendar[] = byLabel(
  ROWS.map((row) => ({ ...row, label: labelOf(row.id) })),
);

export const computedCalendar = (id: string): ComputedCalendar | undefined =>
  COMPUTED_CALENDARS.find((c) => c.id === id);

/** The repeating cycles a `computedCycle` rule can name here. */
export const COMPUTED_CYCLES = {
  "balinese-pawukon": {
    label: labelOf("balinese-pawukon"),
    fn: "buildDateFromBalinesePawukonOnOrAfter",
    module: "balinese-pawukon",
  },
  "javanese-weton": {
    label: "Javanese weton",
    fn: "buildDateFromJavaneseWetonOnOrAfter",
    module: "javanese",
  },
} as const;

export type CycleId = keyof typeof COMPUTED_CYCLES;
