/*
 * D16, D17, D25 and D29: the text an engine puts between two dates of a range.
 *
 * UTS #35 `intervalFormatFallback` (`{0} – {1}`) and ECMA-402 PartitionDateTimeRangePattern give a
 * range whose two ends differ in a field the engine has no interval pattern for. A repair that has
 * to write a range from two single-date texts needs that joiner. GMT owns no joiner datum: it is
 * read from the engine, as the text between the two singles in a helper range, so the output of a
 * fixed engine is never replaced.
 */

/** The text of a fallback range around the two single texts: `P + a + J + b + S`. */
export interface FallbackTemplate {
  readonly prefix: string;
  readonly joiner: string;
  readonly suffix: string;
}

const HELPER = {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
} as const;
const FROM = 1718457900000; // 2024-06-15T13:25Z;
const TO = 1718630700000; // 2024-06-17T13:25Z;
const WORD = /[\p{Nd}\p{L}\p{M}]/u;
// A digit of any numbering system. `hanidec` digits are not `\p{Nd}` (〇 is a letter number, 一
// to 九 are letters), so they are listed.
const DIGIT = /[\p{Nd}〇一二三四五六七八九]/u;
const DIGITS_OR_ONE = new RegExp(`${DIGIT.source}+|[^]`, "gu");

const templates = new Map<string, FallbackTemplate | null>();
let templatesBuiltWith: unknown;

/** Forget every template (the `Intl.DateTimeFormat` constructor was replaced, a test seam). */
export function forgetFallbackTemplates(): void {
  templates.clear();
  templatesBuiltWith = undefined;
}

/**
 * A text with every space as U+0020 and no bidi mark, to compare a range with its single dates: V8
 * writes a narrow no-break space of a single date as U+0020 and leaves it in a range.
 *
 * @example plainSpaces("6\u202fAM") // "6 AM"
 */
export function plainSpaces(text: string): string {
  return text.replace(/\p{Zs}/gu, " ").replace(/[\u061c\u200e\u200f]/g, "");
}

/**
 * Whether `text` sits in `range` as whole words, not inside a longer word.
 *
 * @example holdsWhole("10:00 AM UTC", "10:00 AM") // true
 * @example holdsWhole("10:00 AMish UTC", "10:00 AM") // false
 */
export function holdsWhole(range: string, text: string): boolean {
  let at = range.indexOf(text);
  while (at >= 0 && !isWhole(range, at, text)) {
    at = range.indexOf(text, at + 1);
  }
  return at >= 0;
}

/** Whether a single's text sits in the range as whole words (not inside a longer word). */
function isWhole(range: string, at: number, text: string): boolean {
  return (
    !(WORD.test(range[at - 1] ?? "") && WORD.test(text[0] ?? "")) &&
    !(WORD.test(range[at + text.length] ?? "") && WORD.test(text.at(-1) ?? ""))
  );
}

/**
 * The template read off a helper range and its two single texts, or `null` when it has no
 * recognisable shape.
 *
 * @example readTemplate("6/15/2024 – 6/17/2024", "6/15/2024", "6/17/2024") // { prefix: "", joiner: " – ", suffix: "" }
 * @example readTemplate("du 15/06 au 17/06", "15/06", "17/06") // { prefix: "du ", joiner: " au ", suffix: "" }
 */
export function readTemplate(
  range: string,
  first: string,
  last: string,
): FallbackTemplate | null {
  // 1. The range is the two singles and a joiner.
  if (
    range.length > first.length + last.length &&
    range.startsWith(first) &&
    range.endsWith(last)
  ) {
    return {
      prefix: "",
      joiner: range.slice(first.length, range.length - last.length),
      suffix: "",
    };
  }
  // 2. The range is one block written twice (digits masked) and a joiner.
  const masked: string[] = [];
  const at: number[] = [];
  for (const match of range.matchAll(DIGITS_OR_ONE)) {
    masked.push(DIGIT.test(match[0]) ? "#" : match[0]);
    at.push(match.index);
  }
  at.push(range.length);
  const n = masked.length;
  for (let size = Math.floor((n - 1) / 2); size > 0; size--) {
    const second = n - size;
    if (
      second > size &&
      masked.slice(0, size).includes("#") &&
      masked.slice(0, size).join("") === masked.slice(second).join("")
    ) {
      return {
        prefix: "",
        joiner: range.slice(at[size], at[second]),
        suffix: "",
      };
    }
  }
  // 3. The singles inside the range with words around them ('du ... au ...').
  let p = range.indexOf(first);
  while (p >= 0 && !isWhole(range, p, first)) {
    p = range.indexOf(first, p + 1);
  }
  let q = range.lastIndexOf(last);
  while (q > 0 && !isWhole(range, q, last)) {
    q = range.lastIndexOf(last, q - 1);
  }
  if (p >= 0 && q >= p + first.length && isWhole(range, q, last)) {
    return {
      prefix: range.slice(0, p),
      joiner: range.slice(p + first.length, q),
      suffix: range.slice(q + last.length),
    };
  }
  return null;
}

/**
 * The fallback template of a locale and numbering system, read from a helper formatter (bounded:
 * one `formatRange` and two `format` calls, then cached, at most 256 entries).
 *
 * @param locale the locale the formatter resolved
 * @param numberingSystem the numbering system it resolved
 * @param calendar the calendar the helper prints in
 * @returns the template, or `null` when the engine's range has no shape this reads
 *
 * @example fallbackTemplate("en", "latn", "gregory") // { prefix: "", joiner: " – ", suffix: "" }
 */
export function fallbackTemplate(
  locale: string,
  numberingSystem: string,
  calendar: string,
): FallbackTemplate | null {
  if (templatesBuiltWith !== Intl.DateTimeFormat) {
    templates.clear();
    templatesBuiltWith = Intl.DateTimeFormat;
  }
  const key = JSON.stringify([locale, numberingSystem, calendar]);
  if (templates.has(key)) {
    return templates.get(key) ?? null;
  }
  let template: FallbackTemplate | null = null;
  try {
    const helper = new Intl.DateTimeFormat(locale, {
      ...HELPER,
      calendar,
      numberingSystem,
      timeZone: "UTC",
    });
    template = readTemplate(
      helper.formatRange(FROM, TO),
      helper.format(FROM),
      helper.format(TO),
    );
  } catch {
    template = null;
  }
  if (templates.size >= 256) {
    templates.clear();
  }
  templates.set(key, template);
  return template;
}

/**
 * A range written from two single-date texts.
 *
 * @example joinFallback({ prefix: "", joiner: " – ", suffix: "" }, "1872 AD", "6 Meiji") // "1872 AD – 6 Meiji"
 */
export function joinFallback(
  template: FallbackTemplate,
  first: string,
  last: string,
): string {
  return template.prefix + first + template.joiner + last + template.suffix;
}

/**
 * The range as the locale's fallback writes it from the formatter's own single texts, or `""` when
 * the joiner or a single is unavailable (the house value). One instant is written once (ECMA-402
 * PartitionDateTimeRangePattern).
 *
 * @example rangeFromSingles(new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }), 1715731200000, 1715904000000) // "May 15, 2024 – May 17, 2024"
 */
export function rangeFromSingles(
  formatter: Intl.DateTimeFormat,
  startMs: number,
  endMs: number,
): string {
  try {
    const { locale, numberingSystem, calendar } = formatter.resolvedOptions();
    const template = fallbackTemplate(locale, numberingSystem, calendar);
    const first = formatter.format(startMs);
    if (startMs === endMs) {
      return first;
    }
    const last = formatter.format(endMs);
    return template === null || first === "" || last === ""
      ? ""
      : joinFallback(template, first, last);
  } catch {
    return "";
  }
}
