/**
 * keyPoints: the Key points above a dated clock-change checker (the page has them, the chat does
 * not). A heading and a card for each entry of the checker's list. A checker passes no `heading`.
 * `layout: "tiles"` lays the cards out in as many columns as the box holds, each card packed
 * under the one above it (three at most); the default stacks them. `after` adds wide panels
 * under the cards.
 */
import { KEY_POINTS_HEADING } from "~/data/clock-change-text";
import type { KeyCard } from "~/data/clock-change-text";
import { gateAttr } from "../../builders/gate";
import { html, type SafeHtml } from "../../builders/html";
import { figureBlock } from "./figure-visuals";
import styles from "./key-points.module.css";

interface KeyPointsOptions {
  layout?: "stack" | "tiles";
  /** Drawn inside the section, under the cards: wide panels that belong to the same heading. */
  after?: SafeHtml;
}

export function keyPoints(
  idPrefix: string,
  cards: readonly KeyCard[],
  heading: string = KEY_POINTS_HEADING,
  o: KeyPointsOptions = {},
): SafeHtml {
  const titleId = `${idPrefix}-keypoints-heading`;
  return html`<section class="${styles.points}" ${gateAttr("keypoints")} aria-labelledby="${titleId}">
    <h2 class="${styles.title}" id="${titleId}">${heading}</h2>
    <div class="${styles.grid}" data-layout="${o.layout ?? "stack"}">${cards.map(
      (card) =>
        html`<div class="${styles.card}" ${gateAttr("keypoints-card")} ${card.id ? html`id="${card.id}"` : ""}>
          <h3 class="${styles.heading}">${card.heading}</h3>
          ${card.blocks.map(figureBlock)}
        </div>`,
    )}</div>${o.after === undefined ? "" : html`<div class="${styles.after}">${o.after}</div>`}
  </section>`;
}
