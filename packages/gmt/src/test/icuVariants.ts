/**
 * CLDR data embedded in Node's ICU build changes between major ICU
 * versions, and the ICU version changes within a Node line too (see
 * https://nodejs.org/en/download/releases for the ICU version each Node
 * release ships). A handful of goldens in this suite depend on locale
 * strings that changed wording between ICU 77 (CLDR 47) and ICU 78
 * (CLDR 48) — e.g. pt-PT's day period ("da tarde" -> "p.m."), Turkish
 * and Korean long time zone names, and Hebrew/Swedish relative-time
 * phrasing. No Node inside `engines` ships ICU 77 any more. The variants
 * stay because the browser suite (`vitest.browser.config.ts`) runs engines
 * with their own ICU builds. These are not "full" vs "partial" ICU — every Node LTS here
 * ships complete locale data; the *wording* CLDR chose for a given
 * locale/option simply changed.
 *
 * `oneOfIcu` accepts any of the known-valid strings for a case like this,
 * so the assertion still fails if the formatter starts returning
 * something else, but doesn't fail on a CLDR wording revision alone.
 *
 * Use this only for goldens verified (against real runs of the Node release that ships each ICU) to
 * differ solely by CLDR wording, not for masking an actual bug — every
 * variant listed should be independently confirmed to come from a real
 * ICU version.
 */
export function oneOfIcu(...variants: string[]): Set<string> {
  return new Set(variants);
}

// WebKit ships an older CLDR for `vi`: its long and medium dates read "ngày 3 tháng 2, 2024",
// with "ngày" (day) before the day number, where CLDR 48 prints "3 tháng 2, 2024". Both are real
// engine output; the variant set holds the Node 26 text and the WebKit text for one golden. A
// golden written as JSON parts carries the word in the literal before the day part.
export function viNgayVariants(expected: string): Set<string> {
  return oneOfIcu(
    expected,
    expected
      .replace(/(\d{1,2}) (tháng|thg) /, "ngày $1 $2 ")
      .replace(
        '{"type":"literal","value":" "},{"type":"day"',
        '{"type":"literal","value":" ngày "},{"type":"day"',
      ),
  );
}

export function expectOneOfIcu(actual: string, variants: Set<string>): void {
  if (!variants.has(actual)) {
    throw new Error(
      `Expected one of ${JSON.stringify([...variants])}, got ${JSON.stringify(actual)}`,
    );
  }
}

// ICU 78.2 (Node 22.22.1 to 22.23.2) prints the day-period marker for `ko`
// as ASCII "AM"/"PM" instead of the native-script word; ICU 78.3 prints
// `오전`. No Node inside `engines` ships 78.2 now, and the helper stays for
// browsers. This is a test-
// comparison concern only — the functions under test are not changed to
// normalize their output, since that would alter real formatted output for
// every caller. Use `expectDateTimeEqual` in place of `toEqual`/`toBe` for
// any golden containing one of these words.
const DAY_PERIOD_VARIANTS: Record<string, "AM" | "PM"> = {
  오전: "AM",
  오후: "PM",
  午前: "AM",
  午後: "PM",
  上午: "AM",
  下午: "PM",
};

const DAY_PERIOD_PATTERN = new RegExp(
  Object.keys(DAY_PERIOD_VARIANTS).join("|"),
  "g",
);

// The same ICU (78.3) yields different spaces depending on V8: Node 24 (V8 13.6)
// emits U+202F NARROW NO-BREAK SPACE where CLDR puts one (en-US "2:30 PM",
// ru-RU "2024 г."), while Node 26 (V8 14.6) replaces it with a plain U+0020.
// Both are real engine output, verified on those two runtimes, so the
// comparison treats them as equal; a different character still fails.
const NARROW_NO_BREAK_SPACE = / /g;

function canonicalizeDayPeriod(value: string): string {
  return value
    .replace(DAY_PERIOD_PATTERN, (match) => DAY_PERIOD_VARIANTS[match] ?? match)
    .replace(NARROW_NO_BREAK_SPACE, " ");
}

export function expectDateTimeEqual(actual: string, expected: string): void {
  if (canonicalizeDayPeriod(actual) !== canonicalizeDayPeriod(expected)) {
    throw new Error(
      `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  }
}

// Combines expectOneOfIcu's set-membership tolerance with day-period
// canonicalization, for goldens that vary by both CLDR wording and day
// period across ICU builds.
export function expectOneOfDateTimeIcu(
  actual: string,
  variants: Set<string>,
): void {
  const canonicalActual = canonicalizeDayPeriod(actual);
  const canonicalVariants = new Set(
    [...variants].map((variant) => canonicalizeDayPeriod(variant)),
  );
  if (!canonicalVariants.has(canonicalActual)) {
    throw new Error(
      `Expected one of ${JSON.stringify([...variants])}, got ${JSON.stringify(actual)}`,
    );
  }
}
