/**
 * sourceLink: a link to the source of what a widget says, for a link that stands on a line of its
 * own or in a row of links. It is as tall as a pointer target (WCAG 2.2 SC 2.5.8,
 * https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), so stacked sources never
 * crowd each other. A link inside a sentence is exempt there and stays a plain `link`.
 */
import type { SafeHtml } from "./html";
import { link, type LinkOptions } from "./link";
import styles from "./source-link.module.css";

export const sourceLink = (
  o: Required<Pick<LinkOptions, "href" | "body">>,
): SafeHtml => link({ ...o, class: styles.source });
