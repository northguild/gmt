/**
 * A dash between decimal digits (Unicode Nd), less U+06F0-06F9. Han numerals are not in it: the
 * same characters end weekday and lunar day names (星期六, 廿九), which take the spaced form.
 */
const COMPACT_DASH =
  /(?<=(?![\u06F0-\u06F9])\p{Nd})[\u2010-\u2015\u2212](?=(?![\u06F0-\u06F9])\p{Nd})/gu;

/**
 * A minus sign (U+2212) directly before a number and not directly after one: the sign of a year
 * before zero or of a zone offset (`fi` "20.4.−271278", `sv` "GMT−5", "M11 −543"), not a range
 * dash, which is spaced on both sides or on neither.
 */
const MINUS_SIGN =
  /(?<!\p{Nd})\u2212(?=[\p{Nd}\u3007\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D])/gu;

/**
 * Normalize formatted date/time strings for stable comparisons.
 *
 * - Removes bidi control characters (the Unicode `Bidi_Control` property, UAX #9:
 *   LRM/RLM/ALM/LRE/RLE/PDF/LRO/RLO/isolates) and nothing else of category Cf: U+200C
 *   ZWNJ and U+200D ZWJ (Unicode 16.0 §23.2; Persian سه‌شنبه needs ZWNJ), U+070F
 *   Syriac abbreviation mark (§9.3), soft hyphen and word joiner are part of the text
 * - Removes zero-width space and BOM
 * - Normalizes various non-breaking and narrow spaces to plain space
 * - Collapses repeated whitespace to a single space and trims
 * - Normalizes common dash/minus characters to ASCII hyphen-minus; a minus sign stays
 *   attached to the number it signs
 * - Optionally lowercases the result (disabled by default), in
 *   `opts.locale` (default `"en"`: a language, not one country)
 */
export function normalizeDateTime(
  input: string,
  opts?: { lower?: boolean; locale?: string },
): string {
  if (typeof input !== "string") return "";

  const { lower = false, locale = "en" } = opts ?? {};

  // Use NFC where available for stable composed characters
  let s =
    typeof input.normalize === "function" ? input.normalize("NFC") : input;

  // Remove the bidi controls (UAX #9 Bidi_Control: U+061C, U+200E/F, U+202A-E, U+2066-9),
  // zero-width space and BOM. Other format characters (ZWNJ/ZWJ, U+070F, soft hyphen,
  // word joiner) are part of the text and stay.
  s = s.replace(/[\p{Bidi_Control}\u200B\uFEFF]/gu, "");

  // Normalize various space characters to ordinary space
  s = s.replace(/[\u00A0\u2002-\u200A\u202F]/g, " ");

  // Treat dash/minus characters specially:
  // - If the dash sits between decimal digits of any script (2024–02–03, ৩–৫), keep a
  //   compact hyphen (no added spaces).
  // - Extended Arabic digits (۰-۹: Urdu, Pashto) take the spaced form: UAX #9 rule W4 reads
  //   "۳-۵" as one left-to-right number, which shows a right-to-left range backwards.
  // - Otherwise convert dash-like characters to a spaced " - " so ranges like
  //   "AM- 12:00" become "AM - 12:00".
  s = s.replace(MINUS_SIGN, "-").replace(COMPACT_DASH, "-");
  s = s.replace(/[\u2010-\u2015\u2212]/g, " - ");

  // Collapse whitespace and trim
  s = s.replace(/\s+/g, " ").trim();

  // Normalize fraction slash etc. to ASCII slash where appropriate
  s = s.replace(/[\u2044]/g, "/");

  return lower ? s.toLocaleLowerCase(locale) : s;
}

/** Scripts written right to left (UAX #9) that a locale can resolve to. */
const RIGHT_TO_LEFT_SCRIPTS =
  /^(?:Adlm|Arab|Aran|Hebr|Mand|Nkoo|Rohg|Samr|Syrc|Thaa|Yezi)$/;

/** A dash between two digits 0-9, with any bidi controls next to it. */
const DASH_BETWEEN_ASCII_DIGITS =
  /(?<=[0-9]\p{Bidi_Control}*)[\u2010-\u2015\u2212](?=\p{Bidi_Control}*[0-9])/gu;

/**
 * `normalizeDateTime` for a formatted range. In a right-to-left locale, a dash between two digits
 * 0-9 takes the spaced form: UAX #9 rule W4 reads "14:30-16:46" as one left-to-right number, which
 * shows the range backwards. The locale's script decides, not `getTextInfo()`, which not every
 * runtime has.
 *
 * @param text the range as the runtime wrote it
 * @param formatter the formatter that wrote it, asked for its locale only when a dash needs it
 * @returns the normalized range
 */
export function normalizeRangeText(
  text: string,
  formatter: Intl.DateTimeFormat,
): string {
  const spaced = text.replace(DASH_BETWEEN_ASCII_DIGITS, " - ");
  if (spaced === text) return normalizeDateTime(text);
  const { script } = new Intl.Locale(
    formatter.resolvedOptions().locale,
  ).maximize();
  return normalizeDateTime(
    RIGHT_TO_LEFT_SCRIPTS.test(script ?? "") ? spaced : text,
  );
}
