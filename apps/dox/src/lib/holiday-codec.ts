/**
 * The text codec the three holiday tools share: a holiday rule as one `;`-separated line, with an
 * observance policy as a short line of tokens (`holiday-codec-text.ts`).
 *
 * These turn a library value into text and back, so a rule can sit in a
 * permalink, a chat seed or a text field. They are not library rules: neither
 * decides whether a policy or a rule means anything. `parsePolicyText` and
 * `parseRuleLine` return `null` only for text they cannot read; a reader sees
 * the field's error then. A shift onto its own weekday, a month 13 or a date
 * that does not exist all parse, and the library judges them (`observedDate`
 * gives `""`, `isValidHolidayRule` gives `false`), which is what the widget
 * draws. So does a half-filled row: a blank number is written as an empty
 * field and read back as `NaN`, a blank calendar or month code as `""`.
 *
 * A rule that runs on a computed calendar is kept here as plain data, because the library's own
 * rule of that kind holds functions (`holiday-computed.ts` builds them).
 *
 * No gmt import (types only) and no DOM.
 */
import type {
  CalendarSystem,
  EasterComputus,
  HolidayRule,
  IsoWeekday,
  ObservancePolicy,
  WeekdayOrdinal,
} from "@northguild/gmt";
import {
  escapeField,
  formatPolicyText,
  parsePolicyText,
  splitUnescaped,
  unescapeField,
} from "./holiday-codec-text";

/** The Builder's row limit, and the cap on chat and permalink seeds. It keeps
 *  12 rows readable and the `rules` permalink key under its cap. */
export const MAX_RULES = 12;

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

// ---------------------------------------------------------------------------
// Rule lines
// ---------------------------------------------------------------------------

const INTEGER = /^-?\d+$/;
/** `MM-DD`; a day of `-1` is the month's last. */
const MONTH_DAY = /^(\d*)-(-1|\d*)$/;
/** An Easter line's last field; `""` is a computus not yet chosen. */
const COMPUTUS_FIELDS: Readonly<Record<string, EasterComputus>> = {
  g: "gregory",
  j: "julian",
};
const ORDINALS: readonly string[] = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "-1",
  "-2",
  "-3",
  "-4",
  "-5",
  "last",
];

function integer(text: string): number | null {
  return INTEGER.test(text) ? Number(text) : null;
}

/** A number field: an integer, or `NaN` for a blank one (a row with nothing
 *  typed in it gives `NaN`). `null` for anything else. */
function numberField(text: string): number | null {
  return text === "" ? Number.NaN : integer(text);
}

/** The `observed` of a line's last field: left out for a blank policy. */
function observedField(
  text: string | undefined,
): { observed?: ObservancePolicy } | null {
  if (text === undefined || text.trim() === "") return {};
  const policy = parsePolicyText(text);
  return policy === null ? null : { observed: policy };
}

/** A number as its field: `""` for `NaN`, so a half-filled row keeps its
 *  place in a link. */
const numberText = (n: number) => (Number.isNaN(n) ? "" : String(n));
const pad2 = (n: number) =>
  Number.isNaN(n) ? "" : n < 0 ? String(n) : String(n).padStart(2, "0");

/** A line's name and the fields after its kind, to that kind's rule. */
type LineParser = (name: string, rest: string[]) => StoredRule | null;

const parseFixed: LineParser = (name, rest) => {
  if (rest.length < 1 || rest.length > 2) return null;
  const md = MONTH_DAY.exec(rest[0]!);
  const month = md === null ? null : numberField(md[1]!);
  const day = md === null ? null : numberField(md[2]!);
  const observed = observedField(rest[1]);
  if (month === null || day === null || observed === null) return null;
  return { name, kind: "fixed", month, day, ...observed };
};

const parseCalendarFixed: LineParser = (name, rest) => {
  if (rest.length < 3 || rest.length > 4) return null;
  const day = numberField(rest[2]!);
  const observed = observedField(rest[3]);
  if (day === null || observed === null) return null;
  return {
    name,
    kind: "calendarFixed",
    calendar: unescapeField(rest[0]!) as CalendarSystem,
    monthCode: unescapeField(rest[1]!),
    day,
    ...observed,
  };
};

/** An older link's `j` or `r` line: a month code and day in that one calendar. */
const parseOlderComputed =
  (calendar: string): LineParser =>
  (name, rest) => {
    if (rest.length < 2 || rest.length > 3) return null;
    const day = numberField(rest[1]!);
    const observed = observedField(rest[2]);
    if (day === null || observed === null) return null;
    return {
      name,
      kind: "computedFixed",
      calendar,
      monthCode: unescapeField(rest[0]!),
      day,
      ...observed,
    };
  };

const parseComputedFixed: LineParser = (name, rest) => {
  if (rest.length < 5 || rest.length > 6) return null;
  const [calendar, version, fortnight, monthCode] = rest
    .slice(0, 4)
    .map(unescapeField) as [string, string, string, string];
  const day = numberField(rest[4]!);
  const observed = observedField(rest[5]);
  if (day === null || observed === null) return null;
  return {
    name,
    kind: "computedFixed",
    calendar,
    ...(version === "" ? {} : { version }),
    ...(fortnight === "" ? {} : { fortnight }),
    monthCode,
    day,
    ...observed,
  };
};

const parseCycle: LineParser = (name, rest) => {
  if (rest.length < 3 || rest.length > 4) return null;
  const first = numberField(rest[1]!);
  const second = numberField(rest[2]!);
  const observed = observedField(rest[3]);
  if (first === null || second === null || observed === null) return null;
  const rule = { name, kind: "computedCycle" as const };
  switch (rest[0]) {
    case "balinese-pawukon":
      return {
        ...rule,
        cycle: "balinese-pawukon",
        wuku: first,
        dayOfWeek: second,
        ...observed,
      };
    case "javanese-weton":
      return {
        ...rule,
        cycle: "javanese-weton",
        dayOfWeek: first,
        pasaran: second,
        ...observed,
      };
    default:
      return null;
  }
};

const parseNthWeekday: LineParser = (name, rest) => {
  if (rest.length !== 3) return null;
  const month = numberField(rest[0]!);
  const weekday = rest[1]!;
  const ordinal = rest[2]!;
  if (month === null || !/^[1-7]$/.test(weekday)) return null;
  if (!ORDINALS.includes(ordinal)) return null;
  return {
    name,
    kind: "nthWeekday",
    month,
    weekday: Number(weekday) as IsoWeekday,
    n: (ordinal === "last" ? "last" : Number(ordinal)) as WeekdayOrdinal,
  };
};

const parseEaster: LineParser = (name, rest) => {
  if (rest.length < 1 || rest.length > 2) return null;
  const offsetDays = numberField(rest[0]!);
  if (offsetDays === null) return null;
  const field = rest[1];
  // A link shared before a rule had to name its computus was Gregorian without saying so.
  if (field === undefined) {
    return {
      name,
      kind: "easterRelative",
      offsetDays,
      computus: "gregory",
    };
  }
  if (field === "") return { name, kind: "easterRelative", offsetDays };
  const computus = COMPUTUS_FIELDS[field];
  if (computus === undefined) return null;
  return { name, kind: "easterRelative", offsetDays, computus };
};

const parseDates: LineParser = (name, rest) => {
  if (rest.length !== 1) return null;
  const dates = splitUnescaped(rest[0]!, ",")
    .map((date) => date.trim())
    .filter((date) => date !== "")
    .map(unescapeField);
  return { name, kind: "dates", dates };
};

/** The parser of each kind letter. */
const LINE_PARSERS: ReadonlyMap<string, LineParser> = new Map([
  ["f", parseFixed],
  ["c", parseCalendarFixed],
  ["j", parseOlderComputed("julian")],
  ["r", parseOlderComputed("revised-julian")],
  ["x", parseComputedFixed],
  ["y", parseCycle],
  ["n", parseNthWeekday],
  ["e", parseEaster],
  ["d", parseDates],
]);

/**
 * One rule line to a rule: `name;kind;fields…[;policy]`.
 *
 * - `name;f;MM-DD[;policy]` is `fixed`;
 * - `name;c;calendar;monthCode;day[;policy]` is `calendarFixed`;
 * - `name;x;calendar;version;fortnight;monthCode;day[;policy]` is `computedFixed`, the version
 *   and the fortnight empty for a calendar without one;
 * - `name;j;monthCode;day[;policy]` and `name;r;monthCode;day[;policy]`, which older links
 *   carry, are `computedFixed` in the Julian and the Revised Julian calendar;
 * - `name;y;balinese-pawukon;wuku;weekday[;policy]` and
 *   `name;y;javanese-weton;weekday;pasaran[;policy]` are `computedCycle`;
 * - `name;n;month;weekday;ordinal` is `nthWeekday` (`ordinal` is `1`..`5`,
 *   `-1`..`-5` or `last`);
 * - `name;e;offset;computus` is `easterRelative` (`g` Gregorian, `j` Julian, empty not yet
 *   chosen); an older link without the last field is Gregorian;
 * - `name;d;date,date,…` is `dates`.
 *
 * In the name, a calendar, a month code or a date, `\;`, `\,` and `\\` are a
 * `;`, `,` and `\`, and `\n` and `\r` a line break (`escapeField`). A blank
 * policy is left out of the rule, never filled in. A blank number is `NaN` and
 * a blank calendar or month code `""`. `null` for a line it cannot read.
 * Validity is the library's to decide.
 */
export function parseRuleLine(line: string): StoredRule | null {
  const parts = splitUnescaped(line, ";").map((part) => part.trim());
  const parse = LINE_PARSERS.get(parts[1] ?? "");
  if (parse === undefined) return null;
  return parse(unescapeField(parts[0]!), parts.slice(2));
}

/** A rule as one line, each text field escaped (`escapeField`). The inverse of
 *  `parseRuleLine`: `parseRuleLine(formatRuleLine(rule))` equals the rule,
 *  except that space around a text field, an empty date and an empty policy
 *  come back left out. */
export function formatRuleLine(rule: StoredRule): string {
  const name = escapeField(rule.name.trim());
  const policy = (observed: ObservancePolicy | undefined): string[] => {
    const text = observed === undefined ? "" : formatPolicyText(observed);
    return text === "" ? [] : [text];
  };
  switch (rule.kind) {
    case "fixed":
      return [
        name,
        "f",
        `${pad2(rule.month)}-${pad2(rule.day)}`,
        ...policy(rule.observed),
      ].join(";");
    case "calendarFixed":
      return [
        name,
        "c",
        escapeField(rule.calendar),
        escapeField(rule.monthCode),
        numberText(rule.day),
        ...policy(rule.observed),
      ].join(";");
    case "computedFixed":
      return [
        name,
        "x",
        escapeField(rule.calendar),
        escapeField(rule.version ?? ""),
        escapeField(rule.fortnight ?? ""),
        escapeField(rule.monthCode),
        numberText(rule.day),
        ...policy(rule.observed),
      ].join(";");
    case "computedCycle": {
      const position =
        rule.cycle === "balinese-pawukon"
          ? [rule.wuku, rule.dayOfWeek]
          : [rule.dayOfWeek, rule.pasaran];
      return [
        name,
        "y",
        rule.cycle,
        ...position.map(numberText),
        ...policy(rule.observed),
      ].join(";");
    }
    case "nthWeekday":
      return [
        name,
        "n",
        numberText(rule.month),
        String(rule.weekday),
        String(rule.n),
      ].join(";");
    case "easterRelative":
      return [
        name,
        "e",
        numberText(rule.offsetDays),
        rule.computus === undefined
          ? ""
          : rule.computus === "julian"
            ? "j"
            : "g",
      ].join(";");
    case "dates":
      return [name, "d", rule.dates.map(escapeField).join(",")].join(";");
  }
}

/** Rule lines to rules, one slot per non-empty line (`null` where a line
 *  cannot be read), cut at `MAX_RULES`. */
export function parseRuleLines(text: string): (StoredRule | null)[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .slice(0, MAX_RULES)
    .map(parseRuleLine);
}

/** Rules as lines, cut at `MAX_RULES`. */
export function formatRuleLines(rules: readonly StoredRule[]): string {
  return rules.slice(0, MAX_RULES).map(formatRuleLine).join("\n");
}
