import { type LocalesArgument, resolveLocale } from "./resolveLocale";
import { twoDigitYear } from "./twoDigitYear";
import { readYearWindowOption, resolveYearWindow } from "./yearWindowStart";
import {
  eraNamesFor,
  meridiemsFor,
  weekdayNamesFor,
  writtenWeekdayNamesFor,
} from "./localeNames";
import { localeMonthNames } from "./localeMonthNames";
import { nativeDigitsFor, readDigits, widenDigitSource } from "./localeDigits";
import {
  calendarPatternSources,
  dateInCalendar,
  calendarYearNow,
  calendarYearText,
  patternCalendarOf,
  type CalendarPatternSource,
  type CalendarTexts,
} from "./patternCalendar";
import {
  buildNameAlternation,
  escapeRegExp,
  matchName,
  namedValue,
  spellingsOf,
  toMatchText,
  type NamedValue,
  type TokenKind,
} from "./patternText";

/**
 * Shared token-pattern engine for J11's `parse*WithPattern` family.
 *
 * This is GMT's one named exception to `context/coding-standards/string-grammars.md`'s
 * "manual string parsing" prohibition (its section "Scoped exception:
 * manual string parsing"). The exception is scoped to this module
 * and the three `parse*WithPattern` public functions, and is bound by
 * three rules, enforced throughout this file:
 *   1. The regex is always built *from the pattern string itself* at call
 *      time (see `compilePattern`) — never hand-rolled per-format string
 *      slicing.
 *   2. Extracted fields are handed to the caller for `Temporal.*.from(...,
 *      { overflow: "reject" })` — a regex match alone only proves *shape*,
 *      never validity (see each `parse*WithPattern` wrapper).
 *   3. Never throws; malformed pattern, no match, or invalid input all
 *      resolve to `null` here (the public wrappers translate that to
 *      `""`).
 */

/** Field categories a pattern token can produce. Each may appear at most once per pattern. */
export type PatternField =
  | "year"
  | "month"
  | "day"
  | "hour"
  | "minute"
  | "second"
  | "millisecond"
  | "weekday"
  | "meridiem"
  | "era";

/** Fields accepted by `parseDateWithPattern` — date-shaped tokens only. */
export const DATE_PATTERN_FIELDS: ReadonlySet<PatternField> = new Set([
  "year",
  "month",
  "day",
  "weekday",
  "era",
]);

/** Fields accepted by `parseTimeWithPattern` — time-shaped tokens only. */
export const TIME_PATTERN_FIELDS: ReadonlySet<PatternField> = new Set([
  "hour",
  "minute",
  "second",
  "millisecond",
  "meridiem",
]);

/** Fields accepted by `parseDateTimeWithPattern` — the full combined set. */
export const DATE_TIME_PATTERN_FIELDS: ReadonlySet<PatternField> = new Set([
  ...DATE_PATTERN_FIELDS,
  ...TIME_PATTERN_FIELDS,
]);

/**
 * Fields accepted by `parseMonthDayWithPattern`: the month and the day.
 *
 * There is no year, weekday or era. A weekday and an era have no meaning without a year
 * (Temporal `PlainMonthDay` keeps only a month, a day and a calendar), and a time field has
 * no place in a month-day.
 */
export const MONTH_DAY_PATTERN_FIELDS: ReadonlySet<PatternField> = new Set([
  "month",
  "day",
]);

/**
 * Fields accepted by `parseYearMonthWithPattern`: the year, the month and the era.
 *
 * No day, weekday or time: Temporal `PlainYearMonth` keeps a year, a month and a calendar. An era
 * is kept because it qualifies the year (`GG` with BC gives year `1 - y`, as the date parser does).
 */
export const YEAR_MONTH_PATTERN_FIELDS: ReadonlySet<PatternField> = new Set([
  "year",
  "month",
  "era",
]);

/** Resolved output of a successful parse — only fields the pattern actually contained are set. */
export interface ParsedPatternFields {
  year?: number;
  month?: number;
  day?: number;
  hour?: number;
  minute?: number;
  second?: number;
  millisecond?: number;
}

interface TokenSpec {
  field: PatternField;
  kind: TokenKind;
  /** Regex source for numeric tokens. Name-based tokens build theirs from locale data at call time (see `compilePattern`). */
  regexSource?: string;
}

// Recognized vocabulary letters: a subset of the UTS #35 Date Field Symbol
// Table, with its field lengths (`MMM`/`LLL` abbreviated, `MMMM`/`LLLL` wide;
// `M` is the format context, `L` the stand-alone context), restricted
// to what's unambiguous to parse — no offset/zone-name tokens since this
// story is plain-only (Decision 1). Any other unquoted letter in a pattern
// is malformed. Numeric ranges are baked into each regex so a shape
// mismatch (e.g. "13" for a 12-hour token) fails at the regex stage,
// before ever reaching Temporal.
const TOKEN_TABLE: Record<string, TokenSpec> = {
  y4: { field: "year", kind: "yearFull", regexSource: "\\d{4}" },
  y2: { field: "year", kind: "yearShort", regexSource: "\\d{2}" },
  M2: {
    field: "month",
    kind: "monthNumber",
    regexSource: "(?:0[1-9]|1[0-2])",
  },
  M1: {
    field: "month",
    kind: "monthNumber",
    regexSource: "(?:0?[1-9]|1[0-2])",
  },
  M3: { field: "month", kind: "monthNameShort" },
  M4: { field: "month", kind: "monthNameLong" },
  // `L` is the stand-alone month context (UTS #35 Part 4, Date Field Symbol
  // Table). A parser reads both contexts for `M` and `L` alike (§ Parsing
  // Dates and Times), so each `L` token shares its `M` twin's reader.
  L2: {
    field: "month",
    kind: "monthNumber",
    regexSource: "(?:0[1-9]|1[0-2])",
  },
  L1: {
    field: "month",
    kind: "monthNumber",
    regexSource: "(?:0?[1-9]|1[0-2])",
  },
  L3: { field: "month", kind: "monthNameShort" },
  L4: { field: "month", kind: "monthNameLong" },
  d2: { field: "day", kind: "day", regexSource: "(?:0[1-9]|[12]\\d|3[01])" },
  d1: {
    field: "day",
    kind: "day",
    regexSource: "(?:0?[1-9]|[12]\\d|3[01])",
  },
  H2: { field: "hour", kind: "hour24", regexSource: "(?:[01]\\d|2[0-3])" },
  H1: {
    field: "hour",
    kind: "hour24",
    regexSource: "(?:[01]?\\d|2[0-3])",
  },
  h2: { field: "hour", kind: "hour12", regexSource: "(?:0[1-9]|1[0-2])" },
  h1: {
    field: "hour",
    kind: "hour12",
    regexSource: "(?:0?[1-9]|1[0-2])",
  },
  m2: { field: "minute", kind: "minute", regexSource: "[0-5]\\d" },
  m1: { field: "minute", kind: "minute", regexSource: "(?:[0-5]?\\d)" },
  s2: { field: "second", kind: "second", regexSource: "[0-5]\\d" },
  s1: { field: "second", kind: "second", regexSource: "(?:[0-5]?\\d)" },
  S3: { field: "millisecond", kind: "millisecond", regexSource: "\\d{3}" },
  E3: { field: "weekday", kind: "weekdayShort" },
  E4: { field: "weekday", kind: "weekdayLong" },
  a1: { field: "meridiem", kind: "meridiem" },
  G2: { field: "era", kind: "eraShort" },
  G4: { field: "era", kind: "eraLong" },
};

/** The kinds that read digits: each token the table gives a `regexSource`. Name kinds are matched as written. */
const NUMERIC_KINDS: ReadonlySet<TokenKind> = new Set(
  Object.values(TOKEN_TABLE)
    .filter((spec) => spec.regexSource !== undefined)
    .map((spec) => spec.kind),
);

const VOCABULARY_LETTERS = "yMLdHhmsSEaG";

interface PatternPart {
  type: "literal" | "token";
  text?: string;
  letter?: string;
  length?: number;
}

/**
 * Split a pattern string into literal and letter-run parts.
 *
 * Literal text follows UTS #35 Part 4, Date Format Patterns
 * (https://unicode.org/reports/tr35/tr35-dates.html#Date_Format_Patterns):
 *   - "Any characters other than A..Z and a..z, including spaces and
 *     punctuation" are literals with no quoting.
 *   - "Any text between single vertical quotes ('xxxx'), which may include
 *     A..Z and a..z as literal text."
 *   - "Two adjacent single vertical quotes (''), which represent a literal
 *     single quote, either inside or outside quoted text."
 *
 * The pattern is read left to right, so a `''` pair is taken before a
 * lone `'` is read as opening or closing quoted text: `''''` is two
 * literal quotes, and `'''T'` is a literal quote followed by the quoted
 * text `T`. UTS #35 defines quoted text only as text *between* two
 * quotes, so a quote that never closes has no defined meaning and the
 * pattern is malformed (`null`).
 */
function tokenizePattern(pattern: string): PatternPart[] | null {
  const parts: PatternPart[] = [];
  let i = 0;

  while (i < pattern.length) {
    const ch = pattern[i];

    if (ch === "'") {
      // `''` outside quoted text: one literal quote, no quoted text opened.
      if (pattern[i + 1] === "'") {
        parts.push({ type: "literal", text: "'" });
        i += 2;
        continue;
      }

      let j = i + 1;
      let text = "";
      let closed = false;
      while (j < pattern.length) {
        if (pattern[j] === "'") {
          if (pattern[j + 1] === "'") {
            text += "'";
            j += 2;
            continue;
          }
          j += 1;
          closed = true;
          break;
        }
        text += pattern[j];
        j += 1;
      }
      // UTS #35 gives quoted text a meaning only between two quotes, so
      // an unterminated quote is a malformed pattern, not a guess at
      // where it should have closed.
      if (!closed) return null;
      parts.push({ type: "literal", text });
      i = j;
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let j = i;
      while (j < pattern.length && pattern[j] === ch) j++;
      parts.push({ type: "token", letter: ch, length: j - i });
      i = j;
      continue;
    }

    parts.push({ type: "literal", text: ch });
    i++;
  }

  return parts;
}

// UAX #15, Stream-Safe Text Format: no more than 30 combining marks in a row. No real text
// holds more, and the cost of normalizing a longer run grows with the square of its length.
const UNSAFE_MARK_RUN = /\p{M}{31}/u;

interface CompiledToken {
  groupName: string;
  field: PatternField;
  kind: TokenKind;
  /** Name tokens only: the values in order (January first; AM, PM; BC, AD). */
  values?: readonly NamedValue[];
  /** A number stands beside this token with no literal between. */
  besideNumber?: boolean;
}

interface CompiledPattern {
  /** The locale's own ten digits, `null` for ASCII-only locales. */
  digits: readonly string[] | null;
  regex: RegExp;
  tokens: CompiledToken[];
}

// Whether a pattern part is a token written as a number.
function isNumber(part: PatternPart | undefined): boolean {
  return (
    part?.type === "token" &&
    TOKEN_TABLE[`${part.letter}${part.length}`]?.regexSource !== undefined
  );
}

/**
 * Compile a token pattern into an anchored `RegExp` plus the metadata
 * needed to resolve each capture back to a field value.
 *
 * Returns `null` for any malformed pattern: an unquoted letter outside
 * the recognized vocabulary, a recognized letter repeated to an
 * unsupported width, a field appearing more than once, a field outside
 * `allowedFields` (e.g. a time token handed to the date-only parser), an
 * unterminated quote, or (for a locale-aware token) a locale that
 * `Intl.Locale` cannot resolve.
 */
function compilePattern(
  pattern: string,
  allowedFields: ReadonlySet<PatternField>,
  locale: string,
  sourceFor?: (
    kind: TokenKind,
    regexSource: string | undefined,
  ) => CalendarPatternSource | undefined,
): CompiledPattern | null {
  const parts = tokenizePattern(pattern);
  if (parts === null) return null;

  const digits = nativeDigitsFor(locale);
  const usedFields = new Set<PatternField>();
  const tokens: CompiledToken[] = [];
  const regexPieces: string[] = [];
  let groupCounter = 0;

  // Literal text is composed once joined: quotes may split a letter from its accent, or one
  // run of marks into several parts.
  let literal = "";
  const addLiteral = (): boolean => {
    if (UNSAFE_MARK_RUN.test(literal)) return false;
    regexPieces.push(escapeRegExp(toMatchText(literal)));
    literal = "";
    return true;
  };

  for (const [index, part] of parts.entries()) {
    if (part.type === "literal") {
      literal += part.text ?? "";
      continue;
    }
    if (!addLiteral()) return null;

    const letter = part.letter as string;
    const length = part.length as number;

    // An unquoted letter outside the recognized vocabulary is always
    // malformed, regardless of run length.
    if (!VOCABULARY_LETTERS.includes(letter)) return null;

    const spec = TOKEN_TABLE[`${letter}${length}`];
    // A recognized letter repeated to a width not in the token table
    // (e.g. "yyy", "hhh", "SS") is malformed.
    if (!spec) return null;

    // A time-only token in a date-only pattern (or vice versa) is
    // rejected here, before ever attempting to match `value` — this is
    // the pattern-parsing-stage rejection the spec requires.
    if (!allowedFields.has(spec.field)) return null;
    // The same field appearing twice (e.g. two independent yyyy runs, or
    // H combined with hh) is malformed — each field may resolve to only
    // one captured value.
    if (usedFields.has(spec.field)) return null;
    usedFields.add(spec.field);

    const groupName = `g${groupCounter++}`;

    // A named calendar reads its years, months and eras by its own rules.
    const own = sourceFor?.(spec.kind, spec.regexSource);
    if (own !== undefined && "textSource" in own) {
      regexPieces.push(`(?<${groupName}>${own.textSource})`);
      const besideNumber = [parts[index - 1], parts[index + 1]].some(isNumber);
      tokens.push({
        groupName,
        field: spec.field,
        kind: spec.kind,
        besideNumber,
      });
      continue;
    }
    const numeric = own?.digitSource ?? spec.regexSource;
    if (numeric !== undefined) {
      const source =
        digits === null ? numeric : widenDigitSource(numeric, digits);
      regexPieces.push(`(?<${groupName}>${source})`);
      tokens.push({ groupName, field: spec.field, kind: spec.kind });
      continue;
    }

    if (spec.kind === "monthNameShort" || spec.kind === "monthNameLong") {
      // Every form (UTS #35 Part 4, Parsing Dates and Times): the format name
      // ("марта") and the stand-alone name ("март"), tried longest first so
      // `März` wins over `Mär`.
      const lists = localeMonthNames(
        locale,
        spec.kind === "monthNameLong" ? "long" : "short",
      );
      if (lists === null) return null; // locale not resolvable, or a name is ambiguous
      // January first, each with every form the locale writes it in.
      const forms = [
        lists.format,
        lists.standAlone,
        lists.besideYear,
        lists.inFullDate,
      ];
      const values = lists.format.map((_, month) => {
        const names = forms.map((list) => toMatchText(list[month] as string));
        return namedValue([...new Set(names)], locale);
      });
      const union = new Set(values.flatMap((value) => value.spellings));
      regexPieces.push(`(?<${groupName}>${buildNameAlternation([...union])})`);
      tokens.push({ groupName, field: spec.field, kind: spec.kind, values });
      continue;
    }

    if (spec.kind === "weekdayShort" || spec.kind === "weekdayLong") {
      // Both forms, as for month names: the name a date writes ("tiistaina") and
      // the stand-alone name ("tiistai").
      const width = spec.kind === "weekdayLong" ? "long" : "short";
      const standAlone = weekdayNamesFor(locale, width);
      if (standAlone.length !== 7) return null;
      const written = writtenWeekdayNamesFor(locale, width);
      const names = [...new Set([...standAlone, ...written].map(toMatchText))];
      // Deliberate scope limit: the weekday name is consumed and matched
      // against the pattern (so the overall shape still has to line up)
      // but is NOT cross-validated against the constructed date — that
      // would require a second weekday-index-to-ISO-dayOfWeek mapping
      // layer this parser does not have. No capturing group is created;
      // nothing about this token feeds `resolvePatternFields`.
      const spellings = names.flatMap((name) => spellingsOf(name, locale));
      regexPieces.push(`(?:${buildNameAlternation(spellings)})`);
      continue;
    }

    // meridiem, or era (eraShort | eraLong): two values each.
    const names = (
      spec.kind === "meridiem"
        ? meridiemsFor(locale)
        : eraNamesFor(locale, spec.kind === "eraLong" ? "long" : "short")
    ).map(toMatchText);
    if (names.length !== 2) return null;
    const values = names.map((name) => namedValue([name], locale));
    const spellings = values.flatMap((value) => value.spellings);
    regexPieces.push(`(?<${groupName}>${buildNameAlternation(spellings)})`);
    tokens.push({ groupName, field: spec.field, kind: spec.kind, values });
  }

  if (!addLiteral()) return null;

  // Anchor the fully assembled pattern so only a whole-string match
  // counts — a `value` that merely starts with something pattern-shaped
  // (e.g. trailing garbage) must not silently succeed. The whole
  // alternation is case-insensitive so locale name matching (and any
  // literal separators) doesn't depend on the caller's casing.
  const regex = new RegExp(`^${regexPieces.join("")}$`, "i");
  return { digits, regex, tokens };
}

/**
 * Resolve a successful regex match's captures back into date/time field
 * values, resolving a two-digit year in the caller's window, converting
 * 12-hour to 24-hour (via a matched meridiem), and adjusting a BCE year.
 *
 * This step only ever produces a *candidate* fields object — it does not
 * itself prove the fields form a real date/time. The caller is
 * responsible for handing the result to `Temporal.*.from(fields, {
 * overflow: "reject" })`, which is what actually validates it.
 *
 * `yearWindow` is the caller's `TwoDigitYearOptions.yearWindow`, already read once and
 * checked against the types by `parseValueWithPattern`. It is resolved
 * only when a `yy` token matched (`resolveYearWindow`): a pattern
 * with no `yy` never reads the clock a `"rolling"` window needs.
 * Returns `null` when a `yy` token matched and
 * the bag names no valid window: no standard says which century a
 * two-digit year belongs to, so without the caller's window the value
 * cannot be read. `hasEra` says the pattern has a `G` token, so the year read is an era year: no
 * text writes one below 1, so a `"rolling"` window starts no lower than 1 and a year below 1
 * returns `null`. Reading a hostile bag throws; the public function's
 * `try` turns that into its sentinel.
 */
function resolvePatternFields(
  match: RegExpMatchArray,
  tokens: CompiledToken[],
  yearWindow: unknown,
  digits: readonly string[] | null,
  hasEra: boolean,
  yearNow?: () => number,
): ParsedPatternFields | null {
  const rawGroups = (match.groups ?? {}) as Record<string, string | undefined>;
  // Numeric captures are ASCII 0-9 or the locale's own digits, one system
  // across all of them (UTS #39 section 5.3, Mixed-Number Detection). Name
  // tokens and literals are matched as written and take no part in it.
  const groups: Record<string, string | undefined> = { ...rawGroups };
  let usesNative = false;
  let usesAscii = false;
  for (const token of tokens) {
    if (!NUMERIC_KINDS.has(token.kind)) continue;
    const raw = rawGroups[token.groupName];
    if (raw === undefined) continue;
    const read = readDigits(raw, digits);
    if (read === null) return null;
    if (read.native) usesNative = true;
    else usesAscii = true;
    groups[token.groupName] = read.ascii;
  }
  if (usesNative && usesAscii) return null;
  const fields: ParsedPatternFields = {};

  let hourIsTwelveHour = false;
  let meridiemIsPM = false;
  let eraIsBCE: boolean | undefined; // undefined: no era was matched here

  for (const token of tokens) {
    const raw = groups[token.groupName];
    if (raw === undefined) continue;

    switch (token.kind) {
      case "yearFull":
        fields.year = Number.parseInt(raw, 10);
        break;
      case "yearShort": {
        // A pattern holds one year token at most (`compilePattern` rejects
        // a repeated field), so this resolves the window once.
        const yearWindowStart = resolveYearWindow(yearWindow, yearNow);
        if (yearWindowStart === null) return null;
        fields.year = twoDigitYear(
          Number.parseInt(raw, 10),
          hasEra && yearWindow === "rolling"
            ? Math.max(yearWindowStart, 1)
            : yearWindowStart,
        );
        if (hasEra && fields.year < 1) return null;
        break;
      }
      case "monthNumber":
        fields.month = Number.parseInt(raw, 10);
        break;
      case "monthNameShort":
      case "monthNameLong": {
        const index = matchName(raw, token.values ?? []);
        if (index === -1) return null;
        fields.month = index + 1;
        break;
      }
      case "day":
        fields.day = Number.parseInt(raw, 10);
        break;
      case "hour24":
        fields.hour = Number.parseInt(raw, 10);
        break;
      case "hour12":
        hourIsTwelveHour = true;
        fields.hour = Number.parseInt(raw, 10);
        break;
      case "minute":
        fields.minute = Number.parseInt(raw, 10);
        break;
      case "second":
        fields.second = Number.parseInt(raw, 10);
        break;
      case "millisecond":
        fields.millisecond = Number.parseInt(raw, 10);
        break;
      case "meridiem":
      case "eraShort":
      case "eraLong": {
        const values = token.values ?? [];
        const index = matchName(raw, values);
        // A locale that names both values alike leaves nothing to tell apart: AM, or AD. A
        // spelling shared by two different names is refused.
        const [first, second] = values.map((value) =>
          value.names[0]?.toLowerCase(),
        );
        if (index === -1 && first !== second) return null;
        if (token.kind === "meridiem") meridiemIsPM = index === 1;
        else eraIsBCE = index === 0;
        break;
      }
      default:
        break;
    }
  }

  if (hourIsTwelveHour && fields.hour !== undefined) {
    // Resolve h/hh to 24-hour. With no `a` token present in the pattern
    // at all, `meridiemIsPM` stays false and this falls through the same
    // branch as an explicit AM match — the documented "ambiguous AM
    // default" behavior.
    if (meridiemIsPM && fields.hour !== 12) fields.hour += 12;
    if (!meridiemIsPM && fields.hour === 12) fields.hour = 0;
  }

  // A Gregorian era counts from 1: neither era has a year 0.
  if (eraIsBCE !== undefined && fields.year !== undefined && fields.year < 1) {
    return null;
  }

  if (eraIsBCE && fields.year !== undefined) {
    // Proleptic Gregorian: 1 BCE = year 0, 2 BCE = year -1, etc.
    fields.year = 1 - fields.year;
  }

  return fields;
}

// No `locale` is required to parse a pattern containing only numeric
// tokens, but a name-based token (MMM/MMMM/EEE/EEEE/a/GG/GGGG) needs
// *some* locale to resolve against — default to "en" rather than
// silently returning "" for every caller who didn't have another
// locale in mind. CLDR's `en` holds the English month, weekday, era
// and day-period names; a regional tag such as `en-US` adds none of
// its own, so the default names the language and no one country
// (coding-standards § International authority first). An empty
// preference list names no locale either, so it takes that same
// default: ECMA-402 ResolveLocale would answer `[]` with the *host*
// locale, which would make a decoder of a fixed producer format read
// differently on a French machine (house rule, ./resolveLocale.ts).
function patternLocale(locale: LocalesArgument | undefined): string | null {
  const omitted =
    locale === undefined || (Array.isArray(locale) && locale.length === 0);
  return omitted ? "en" : resolveLocale(locale);
}

// A month or era written as one of the calendar's names.
function isCalendarName(token: CompiledToken): boolean {
  return (
    token.field === "era" ||
    (token.field === "month" && token.kind !== "monthNumber")
  );
}

// The month and era names a match captured, or `null` when a month name written as digits (`cs`
// "11") stands beside a number, which splits more than one way.
function readCalendarNames(
  tokens: readonly CompiledToken[],
  groups: Record<string, string>,
): CalendarTexts | null {
  const texts: CalendarTexts = {};
  for (const token of tokens.filter(isCalendarName)) {
    const text = groups[token.groupName]!;
    if (token.field === "era") {
      texts.era = { text, width: token.kind === "eraLong" ? "long" : "short" };
      continue;
    }
    if (token.besideNumber === true && /^\p{Nd}+$/u.test(text)) return null;
    texts.month = {
      text,
      width: token.kind === "monthNameLong" ? "long" : "short",
    };
  }
  return texts;
}

// `parseValueWithPattern` for a calendar with dates of its own. The month and era names belong
// to the calendar; every other capture is read as in a Gregorian one.
function resolveNamedFields(
  match: RegExpMatchArray,
  compiled: NonNullable<ReturnType<typeof compilePattern>>,
  { locale, calendar }: { locale: string; calendar: string },
  yearWindow: Parameters<typeof resolveYearWindow>[0],
  allowedFields: ReadonlySet<PatternField>,
): ParsedPatternFields | null {
  const hasEra = compiled.tokens.some((token) => token.field === "era");
  const groups: Record<string, string> = { ...match.groups };
  const texts = readCalendarNames(compiled.tokens, groups);
  if (texts === null) return null;

  const tokens = compiled.tokens.filter((token) => !isCalendarName(token));
  let yearDigits: number | undefined;
  for (const token of tokens) {
    if (token.field !== "year") continue;
    const year = calendarYearText(locale, calendar, groups[token.groupName]!);
    groups[token.groupName] = year;
    yearDigits = Number(readDigits(year, compiled.digits)?.ascii);
  }

  const fields = resolvePatternFields(
    Object.assign(match, { groups }),
    tokens,
    yearWindow,
    compiled.digits,
    hasEra,
    () => calendarYearNow(calendar),
  );
  if (fields === null) return null;

  const date = dateInCalendar(
    locale,
    calendar,
    {
      year: allowedFields.has("year"),
      day: allowedFields.has("day"),
    },
    { ...texts, fields, yearDigits },
  );
  return date === null ? null : { ...fields, ...date };
}

/**
 * Parse `value` against `pattern` and return the resolved candidate
 * fields, or `null` on malformed pattern / no match / invalid input.
 *
 * `null` here always means "return the sentinel" to the caller — it
 * never distinguishes malformed-pattern from no-match from invalid-input
 * from a `yy` token with no window, matching the shared never-throw /
 * sentinel-return contract.
 *
 * `options` is the caller's `TwoDigitYearOptions` bag, already accepted
 * by `isOptionsArgument`. `yearWindow` is read once, once the value matches, and a value
 * the types reject (not `undefined`, `"rolling"` or a number) returns
 * `null` even when the pattern has no `yy`. Only a matched `yy` token
 * resolves it, so a pattern without `yy` never reads the clock. A bag that
 * throws when read makes this function throw; every caller runs it inside
 * `try`.
 */
export function parseValueWithPattern(
  value: string,
  pattern: string,
  locale: LocalesArgument | undefined,
  allowedFields: ReadonlySet<PatternField>,
  options?: unknown,
): ParsedPatternFields | null {
  if (typeof value !== "string" || value.length === 0) return null;
  if (typeof pattern !== "string" || pattern.length === 0) return null;

  const resolvedLocale = patternLocale(locale);
  if (resolvedLocale === null) return null;

  // The calendar a date is read in: the one the tag names, else the locale's own when that is
  // Gregorian. A time holds no date field, so it has no calendar to check.
  const dated = allowedFields.has("month");
  const calendar = dated ? patternCalendarOf(resolvedLocale) : "gregory";
  if (calendar === null) return null;
  const named = calendar === "gregory" ? null : calendar;

  // Refused before normalizing (see `UNSAFE_MARK_RUN`).
  if (UNSAFE_MARK_RUN.test(value) || UNSAFE_MARK_RUN.test(pattern)) return null;

  // Before tokenizing: a decomposed "é" would otherwise split into the token letter `e`.
  const compiled = compilePattern(
    toMatchText(pattern),
    allowedFields,
    resolvedLocale,
    named === null ? undefined : calendarPatternSources(resolvedLocale, named),
  );
  if (compiled === null) return null;

  const match = toMatchText(value).match(compiled.regex);
  if (match === null) return null;

  // Read once, and checked whether or not the pattern has a `yy`: a value the types reject
  // returns null. (No match returns null anyway, so the read waits for one.)
  const window = readYearWindowOption(options);
  if (window === null) return null;

  const hasEra = compiled.tokens.some((token) => token.field === "era");
  if (named === null) {
    return resolvePatternFields(
      match,
      compiled.tokens,
      window.yearWindow,
      compiled.digits,
      hasEra,
    );
  }

  return resolveNamedFields(
    match,
    compiled,
    { locale: resolvedLocale, calendar: named },
    window.yearWindow,
    allowedFields,
  );
}
