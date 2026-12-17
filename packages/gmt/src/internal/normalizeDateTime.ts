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
 * - Normalizes common dash/minus characters to ASCII hyphen-minus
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
  s = s.replace(
    /[\u00A0\u202F\u2009\u2007\u2002\u2003\u2004\u2005\u2006\u2008\u200A]/g,
    " ",
  );

  // Treat dash/minus characters specially:
  // - If the dash sits between digits (e.g. dates like 2024–02–03), keep a
  //   compact hyphen (no added spaces).
  // - Otherwise convert dash-like characters to a spaced " - " so ranges like
  //   "AM- 12:00" become "AM - 12:00".
  s = s.replace(
    /(?<=\d)[\u2010\u2011\u2012\u2013\u2014\u2015\u2212](?=\d)/g,
    "-",
  );
  s = s.replace(/[\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/g, " - ");

  // Collapse whitespace and trim
  s = s.replace(/\s+/g, " ").trim();

  // Normalize fraction slash etc. to ASCII slash where appropriate
  s = s.replace(/[\u2044]/g, "/");

  return lower ? s.toLocaleLowerCase(locale) : s;
}
