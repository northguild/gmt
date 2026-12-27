/**
 * The identity of each count a Javanese tool draws: its name, series colour and pattern, held
 * once. Plates, chart keys, day cells and lanes read it from here, always beside the name, so a
 * count is never told by colour alone.
 */
import { KURUP_NAMES } from "~/data/javanese-names";
import { html, type SafeHtml } from "~/widgets/builders/html";
import { swatch } from "~/widgets/builders/swatch";
import styles from "./count-identity.module.css";

export const COUNT_IDENTITY = {
  asapon: { name: KURUP_NAMES.asapon, series: 1, pattern: "solid" },
  aboge: { name: KURUP_NAMES.aboge, series: 2, pattern: "hatch" },
  islamic: { name: "Islamic rule", series: 3, pattern: "dotted" },
} as const;

export type JavaneseCount = keyof typeof COUNT_IDENTITY;

/** The chart key's item for a count. */
export const countKey = (count: JavaneseCount) => {
  const { name, series, pattern } = COUNT_IDENTITY[count];
  return { series, pattern, words: name };
};

/** The count's swatch, to sit beside words that name it. */
export const countSwatch = (count: JavaneseCount): SafeHtml => {
  const { series, pattern } = COUNT_IDENTITY[count];
  return swatch({ series, pattern });
};

/**
 * A count's mark around a short text: plain, or filled in the count's identity where something
 * `begins`, with the text on an opaque plate. A plain mark is told apart by where it sits, so
 * the key names each place.
 */
export function countMark(
  count: JavaneseCount,
  text: string | number | SafeHtml,
  o: { begins?: boolean } = {},
): SafeHtml {
  const fill = o.begins
    ? html` data-begins data-pattern="${COUNT_IDENTITY[count].pattern}"`
    : "";
  return html`<span class="${styles.mark}" data-count="${count}"${fill}
    ><span class="${styles.text}">${text}</span></span
  >`;
}
