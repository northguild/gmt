import { cachedFormatter } from "./formatterCache";

/**
 * The ten digits of a locale's own numbering system, read from `Intl` (CLDR
 * `defaultNumberingSystem`, or the `-u-nu-` extension of the tag), so GMT keeps
 * no digit table of its own. `null` for a locale whose system is the ASCII
 * digits, whose digits are not ten single UTF-16 code units, or that `Intl`
 * cannot resolve: there is nothing to map.
 *
 * The formatter comes from the shared formatter cache. Answers are memoized per
 * locale tag, at most `LOCALE_DIGITS_MEMO_MAX` of them (past it the memo clears), and
 * are forgotten when `Intl.NumberFormat` is replaced, so no answer outlives the
 * constructor that gave it.
 */
export const LOCALE_DIGITS_MEMO_MAX = 256;

const memo = new Map<string, readonly string[] | null>();
/** The `Intl.NumberFormat` the memo's answers were read with. */
let builtWith: unknown;

/** How many locale tags the memo holds now (a test seam for the bound). */
export function localeDigitsMemoSize(): number {
  return memo.size;
}

export function nativeDigitsFor(locale: string): readonly string[] | null {
  if (builtWith !== Intl.NumberFormat) {
    memo.clear();
    builtWith = Intl.NumberFormat;
  }
  const known = memo.get(locale);
  if (known !== undefined) return known;
  let digits: readonly string[] | null = null;
  try {
    const format = cachedFormatter("NumberFormat", locale, {
      useGrouping: false,
    });
    if (format.resolvedOptions().numberingSystem !== "latn") {
      const printed = Array.from({ length: 10 }, (_, n) => format.format(n));
      if (
        printed.every((digit) => digit.length === 1 && !/[0-9]/.test(digit))
      ) {
        digits = printed;
      }
    }
  } catch {
    digits = null;
  }
  if (memo.size >= LOCALE_DIGITS_MEMO_MAX) memo.clear();
  memo.set(locale, digits);
  return digits;
}

/**
 * Widen a numeric token's regex source so each ASCII digit, range and `\d`
 * also accepts the same digits in the locale's system (`[0-5]` gains the
 * native 0 to 5). `{4}` quantifiers are left alone.
 */
export function widenDigitSource(
  source: string,
  digits: readonly string[],
): string {
  const at = (d: string): string => digits[Number(d)] ?? d;
  return source.replace(
    /\\d|\{[0-9]+\}|\[([^\]]*)\]|[0-9]/g,
    (part: string, cls: string | undefined) => {
      if (part === "\\d") return `[0-9${digits.join("")}]`;
      if (part.startsWith("{")) return part;
      if (cls !== undefined) {
        // The native digits are not contiguous code points (hanidec), so a
        // range `a-b` is listed digit by digit.
        const native = cls
          .replace(/([0-9])-([0-9])/g, (_, a: string, b: string) => {
            let list = "";
            for (let n = Number(a); n <= Number(b); n += 1)
              list += at(String(n));
            return list;
          })
          .replace(/[0-9]/g, at);
        return `[${cls}${native}]`;
      }
      return `[${part}${at(part)}]`;
    },
  );
}

/**
 * Read a numeric capture as ASCII digits and say which system it used.
 * `null` when it mixes systems within the one capture.
 */
export function readDigits(
  raw: string,
  digits: readonly string[] | null,
): { ascii: string; native: boolean } | null {
  if (digits === null) return { ascii: raw, native: false };
  let native = false;
  let ascii = false;
  let out = "";
  for (const char of raw) {
    const index = digits.indexOf(char);
    if (index === -1) {
      ascii = true;
      out += char;
    } else {
      native = true;
      out += String(index);
    }
  }
  return native && ascii ? null : { ascii: out, native };
}
