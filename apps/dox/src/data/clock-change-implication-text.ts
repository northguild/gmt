/**
 * The words every checker's figures share: the closing source line and
 * the small phrases the figures are written in. A checker's own
 * `src/data/<checker>-implications.ts` supplies the content; nothing here names a place.
 */
import type { KeyPart } from "./clock-change-text";

const FN_HREF = {
  getTimeZones: "/reference/zoned/get/getTimeZones/",
  getDstTransitions: "/reference/zoned/get/getDstTransitions/",
  getTimeZoneOffset: "/reference/zoned/get/getTimeZoneOffset/",
  hasDaylightSaving: "/reference/zoned/validate/hasDaylightSaving/",
  isInDaylightSaving: "/reference/zoned/compare/isInDaylightSaving/",
  formatZonedToParts: "/reference/zoned/format/formatZonedToParts/",
  convertUtcToZoned: "/reference/utc/convert/convertUtcToZoned/",
  diffDate: "/reference/plain/calculate/diffDate/",
  getDaysInYear: "/reference/plain/calculate/getDaysInYear/",
  addDate: "/reference/plain/calculate/addDate/",
} as const;

type ImplicationFn = keyof typeof FN_HREF;

/**
 * The one line under a panel: the data version, then the gmt functions the figure called, each
 * linked to its reference page. `data` names the data, such as `tz 2026e · ICU 78.3`.
 */
export function captionParts(
  data: string,
  fns: readonly ImplicationFn[],
): KeyPart[] {
  if (fns.length === 0) return [data];
  return [
    `${data} · `,
    ...fns.flatMap((fn, i): KeyPart[] => [
      ...(i === 0 ? [] : [", "]),
      { fn, href: FN_HREF[fn] },
    ]),
  ];
}

/** `tz 2026e · ICU 78.3`, the data a tz figure names. */
export const tzData = (facts: { tz: string; icu: string }): string =>
  `tz ${facts.tz} · ICU ${facts.icu}`;

/** "Data: tz release 2026e." The link to the data a figure rests on. */
export const dataSource = (release: {
  text: string;
  href: string;
}): KeyPart[] => ["Data: ", { link: release.text, href: release.href }, "."];

/**
 * The one note that ends the section: how the figures were made. The only home of "Computed at
 * build time".
 */
export function sectionNote(facts: { tz: string; icu: string }): KeyPart[] {
  return [
    `Computed at build time from tz ${facts.tz} (ICU ${facts.icu}) with gmt. Each panel names the functions it called and links its data.`,
  ];
}

export const plural = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;

export const hoursWord = (minutes: number): string =>
  minutes % 60 === 0
    ? plural(Math.abs(minutes) / 60, "hour")
    : plural(Math.abs(minutes), "minute");

export const joinWords = (words: readonly string[]): string =>
  words.length < 3
    ? words.join(" and ")
    : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
