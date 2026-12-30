// The text side of the `parse*WithPattern` readers: literal escaping, Unicode composition and the
// matching of locale names. See `patternToken.ts` and `patternCalendar.ts`.

/** The kind of value a pattern token reads. */
export type TokenKind =
  | "yearFull"
  | "yearShort"
  | "monthNumber"
  | "monthNameShort"
  | "monthNameLong"
  | "day"
  | "hour24"
  | "hour12"
  | "minute"
  | "second"
  | "millisecond"
  | "weekdayShort"
  | "weekdayLong"
  | "meridiem"
  | "eraShort"
  | "eraLong";

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Canonical composition (NFC). Canonically equivalent text must not be read differently
 * (Unicode conformance clause C6; UAX #15), and a `RegExp` compares code units, so the value,
 * the pattern and the locale's names are all brought to this one form. Never NFKC, which also
 * folds compatibility characters such as full-width digits.
 *
 * A zero-width space goes too, as in `normalizeDateTime`: the host writes one inside the Khmer
 * era name, and `formatDate` prints the name without it.
 */
export function toMatchText(text: string): string {
  return text.normalize("NFC").replaceAll("\u200B", "");
}

/** The space characters a name can hold; `normalizeDateTime` prints each as a plain space. */
const SPACES = " \\u00A0\\u2002-\\u200A\\u202F";
const NAME_SPACE = new RegExp(`[${SPACES}]`, "g");
const SPACE_CLASS = `[${SPACES}]`;

/**
 * Build a case-insensitive alternation from a locale's name list.
 *
 * Names are sorted by descending length before joining with `|` so a
 * longer name is tried before a shorter one that happens to be its
 * prefix (e.g. a locale where a short-form weekday name is a strict
 * prefix of a longer name) — otherwise the regex engine's left-to-right
 * alternation would greedily commit to the shorter match and never
 * backtrack into the longer one.
 *
 * A space inside a name matches every space `normalizeDateTime` prints as a plain one: `es`
 * writes "a. m." with a narrow no-break space, and `formatTime` with a plain one.
 */
export function buildNameAlternation(names: readonly string[]): string {
  return [...names]
    .sort((a, b) => b.length - a.length)
    .map((name) => escapeRegExp(name).replace(NAME_SPACE, SPACE_CLASS))
    .join("|");
}

/** One value a name token can stand for: a month, AM or PM, BC or AD. */
export interface NamedValue {
  /** The locale's own names for it. */
  names: readonly string[];
  /** Every spelling the regex accepts for it (`spellingsOf`). */
  spellings: readonly string[];
}

/** Accents and breathings Greek capitals leave out. The dialytika (U+0308) stays. */
const GREEK_ACCENTS = /[\u0300\u0301\u0313\u0314\u0342]/g;
/** An accented vowel before a plain iota or upsilon: `άι`. */
const GREEK_HIATUS = /([ΑΕΟΥ])\u0301([ΙΥ])(?![\u0301\u0308])/g;

/**
 * A Greek name in capitals: no accents, and a dialytika where the accent alone kept two vowels
 * apart (`Μάιος` is `ΜΑΪΟΣ`). Written out here because ECMA-402 TransformCase leaves the Greek
 * mapping to the runtime, and Firefox has none.
 */
function greekCapitals(name: string): string {
  return name
    .toUpperCase()
    .normalize("NFD")
    .replace(GREEK_HIATUS, "$1$2\u0308")
    .replace(GREEK_ACCENTS, "");
}

/**
 * A name as written, and in upper and lower case by the locale's rules and by Unicode's default
 * rules. A `RegExp` `i` flag knows neither: Turkish capitalizes `i` as `İ`, Greek capitals drop
 * the tonos, and the default lower case of `İ` is `i` with a dot above. The `i` flag still
 * applies to each spelling.
 */
export function spellingsOf(name: string, locale: string): string[] {
  const capitals = /^el\b/i.test(locale)
    ? greekCapitals(name)
    : name.toLocaleUpperCase(locale);
  const spellings = [
    name,
    capitals,
    name.toLocaleLowerCase(locale),
    name.toUpperCase(),
    capitals.toLowerCase(),
  ];
  return [...new Set(spellings.map(toMatchText))];
}

export function namedValue(
  names: readonly string[],
  locale: string,
): NamedValue {
  return {
    names,
    spellings: names.flatMap((name) => spellingsOf(name, locale)),
  };
}

/**
 * The indexes of the values `raw` names. A name itself wins over another value's case variant. The
 * second pass matches exactly as the pattern's regex does, so whatever that accepts also resolves.
 */
export function matchingIndexes(
  raw: string,
  values: readonly NamedValue[],
): number[] {
  const indexesWhere = (test: (value: NamedValue) => boolean): number[] =>
    values.flatMap((value, index) => (test(value) ? [index] : []));
  const lower = raw.toLowerCase();
  const hits = indexesWhere((value) =>
    value.names.some((name) => name.toLowerCase() === lower),
  );
  if (hits.length > 0) return hits;
  return indexesWhere((value) =>
    new RegExp(`^(?:${buildNameAlternation(value.spellings)})$`, "i").test(raw),
  );
}

/** The index of the value `raw` names, or -1 when it names none or more than one. */
export function matchName(raw: string, values: readonly NamedValue[]): number {
  const hits = matchingIndexes(raw, values);
  return hits.length === 1 ? (hits[0] as number) : -1;
}
