/**
 * The names of the Balinese Pawukon, which the library does not keep: the 30 wuku, the days of the
 * 7-day week and the ten weeks, beside the numbers the library returns. No value import from the
 * library, so a server template can read it before the library loads.
 *
 * Source of the names: Wariga Siddhi,
 * https://purikauhanubud.org/wp-content/uploads/2023/11/Wariga-Siddhi-1.pdf, the wuku from table 3
 * (pp. 16-17). Where the source spells a week day two ways, the library's spelling is used.
 */
import type { BalinesePawukonDate, IsoWeekday } from "@northguild/gmt";
import { namedCodes, type NamedCodes } from "../lib/month-names";

/** Names that count from 1, in order. */
const fromOne = (...names: string[]): NamedCodes<number> =>
  namedCodes(names.map((name, i) => ({ code: i + 1, name })));

/** The weeks of the cycle, 1 to 30. */
export const WUKU = fromOne(
  "Sinta",
  "Landep",
  "Ukir",
  "Kulantir",
  "Tolu",
  "Gumbreg",
  "Wariga",
  "Warigadean",
  "Julungwangi",
  "Sungsang",
  "Dungulan",
  "Kuningan",
  "Langkir",
  "Medangsia",
  "Pujut",
  "Pahang",
  "Krulut",
  "Mrakih",
  "Tambir",
  "Madangkungan",
  "Matal",
  "Uye",
  "Menail",
  "Perangbakat",
  "Bala",
  "Ugu",
  "Wayang",
  "Klau",
  "Dukut",
  "Watugunung",
);

/** The days of the 7-day week in the order a wuku runs, by ISO number: Sunday first. */
export const WEEKDAYS = namedCodes<IsoWeekday>([
  { code: 7, name: "Redite" },
  { code: 1, name: "Soma" },
  { code: 2, name: "Anggara" },
  { code: 3, name: "Buda" },
  { code: 4, name: "Wraspati" },
  { code: 5, name: "Sukra" },
  { code: 6, name: "Saniscara" },
]);

interface PawukonWeek {
  /** The field of a date that holds this week's number. */
  readonly field: Exclude<keyof BalinesePawukonDate, "day" | "wuku">;
  /** `3-day week (triwara)`. */
  readonly label: string;
  readonly days: NamedCodes<number>;
}

/** The ten weeks, shortest first. */
export const WEEKS: readonly PawukonWeek[] = [
  { field: "ekawara", label: "1-day week (ekawara)", days: fromOne("Luang") },
  {
    field: "dwiwara",
    label: "2-day week (dwiwara)",
    days: fromOne("Menga", "Pepet"),
  },
  {
    field: "triwara",
    label: "3-day week (triwara)",
    days: fromOne("Pasah", "Beteng", "Kajeng"),
  },
  {
    field: "caturwara",
    label: "4-day week (caturwara)",
    days: fromOne("Sri", "Laba", "Jaya", "Menala"),
  },
  {
    field: "pancawara",
    label: "5-day week (pancawara)",
    days: fromOne("Umanis", "Paing", "Pon", "Wage", "Kliwon"),
  },
  {
    field: "sadwara",
    label: "6-day week (sadwara)",
    days: fromOne("Tungleh", "Aryang", "Urukung", "Paniron", "Was", "Maulu"),
  },
  { field: "dayOfWeek", label: "7-day week (saptawara)", days: WEEKDAYS },
  {
    field: "astawara",
    label: "8-day week (astawara)",
    days: fromOne(
      "Sri",
      "Indra",
      "Guru",
      "Yama",
      "Ludra",
      "Brahma",
      "Kala",
      "Uma",
    ),
  },
  {
    field: "sangawara",
    label: "9-day week (sangawara)",
    days: fromOne(
      "Dangu",
      "Jangur",
      "Gigis",
      "Nohan",
      "Ogan",
      "Erangan",
      "Urungan",
      "Tulus",
      "Dadi",
    ),
  },
  {
    field: "dasawara",
    label: "10-day week (dasawara)",
    days: fromOne(
      "Pandita",
      "Pati",
      "Suka",
      "Duka",
      "Sri",
      "Manuh",
      "Manusa",
      "Raja",
      "Dewa",
      "Raksasa",
    ),
  },
];

/** A week's two names: `3-day week (triwara)` is `3-day week` and `triwara`. */
export function weekNames(label: string): [plain: string, balinese: string] {
  const [plain, balinese] = label.split(" (");
  return [plain!, balinese!.slice(0, -1)];
}

/** The cells of the whole cycle, a day of the week in each wuku: the widest day number to reserve. */
export const CYCLE_CELLS = WUKU.entries.length * WEEKDAYS.entries.length;

export const SPELLING_NOTE =
  "The names follow the Balinese handbook Wariga Siddhi. Other sources spell some of them differently.";

export const SUNRISE_NOTE =
  "A Balinese day begins at sunrise. A result here is the day that begins at sunrise on the date shown.";
