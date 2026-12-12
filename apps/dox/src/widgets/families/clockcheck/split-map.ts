/**
 * splitMap: two static maps of one drawing, side by side and stacked on a narrow panel. The first
 * draws the zones as they are, over faint region lines. The second cuts every region along the zones
 * that cover it: each piece of a split region is a zone of its own, its edges as heavy as a zone's,
 * and the region's count written on it. A line under both names each split region and its count,
 * so the split never rests on colour.
 *
 * Every shape is defined once, in the first map's `<defs>`, and both maps `<use>` it; the second
 * clips a zone to a region with a `<clipPath>` of that region. The markup is the page's own, with
 * no script, so it follows the theme and prints.
 */
import { splitRegions, type FigureVisual } from "~/data/clock-change-figure";
import { html, type SafeHtml } from "../../builders/html";
import { idScope } from "../../builders/ids";
import { framePath } from "./zone-map";
import styles from "./split-map.module.css";

type SplitMap = Extract<FigureVisual, { kind: "split-map" }>;

/** How many shades a split region's pieces cycle through, so two pieces side by side differ. */
const SHADES = 4;

export function splitMap(visual: SplitMap): SafeHtml {
  const id = idScope(visual.id);
  const zoneId = new Map(
    visual.zones.map((zone, i) => [zone.key, id(`z${i}`)]),
  );
  const regionId = (key: string) => id(`r-${key}`);
  const split = splitRegions(visual);
  const href = (target: string) => `#${target}`;
  const box = `0 0 ${visual.width} ${visual.height}`;
  const frames = html`<g class="${styles.frames}">${visual.frames.map(
    (frame) => html`<path d="${framePath(frame)}"></path>`,
  )}</g>`;
  const land = html`<g class="${styles.land}">${visual.regions.map(
    (region) => html`<use href="${href(regionId(region.key))}"></use>`,
  )}</g>`;

  const today = html`<svg class="${styles.svg}" viewBox="${box}" role="img" aria-label="${visual.today}">
    <defs>
      ${visual.zones.map(
        (zone) =>
          html`<path id="${zoneId.get(zone.key)!}" d="${zone.d}"></path>`,
      )}
      ${visual.regions.map(
        (region) =>
          html`<path id="${regionId(region.key)}" d="${region.d}"></path>`,
      )}
      <clipPath id="${id("land")}">${visual.regions.map(
        (region) => html`<use href="${href(regionId(region.key))}"></use>`,
      )}</clipPath>
      ${split.map(
        (region) =>
          html`<clipPath id="${id(`c-${region.key}`)}"><use href="${href(regionId(region.key))}"></use></clipPath>`,
      )}
    </defs>
    ${frames}${land}
    <g class="${styles.zones}" clip-path="url(${href(id("land"))})">${visual.zones.map(
      (zone) => html`<use href="${href(zoneId.get(zone.key)!)}"></use>`,
    )}</g>
  </svg>`;

  const alone = html`<svg class="${styles.svg}" viewBox="${box}" role="img" aria-label="${visual.alone}">
    ${frames}${land}
    <g class="${styles.pieces}">${split.map((region) =>
      region.zones.map(
        (zone, i) =>
          html`<use href="${href(zoneId.get(zone)!)}" clip-path="url(${href(id(`c-${region.key}`))})" data-shade="${String((i % SHADES) + 1)}"></use>`,
      ),
    )}</g>
    <g class="${styles.borders}">${visual.regions.map(
      (region) => html`<use href="${href(regionId(region.key))}"></use>`,
    )}</g>
    <g class="${styles.counts}">${split.map(
      (region) =>
        html`<text x="${String(region.at[0])}" y="${String(region.at[1])}">${String(region.zones.length)}</text>`,
    )}</g>
  </svg>`;

  return html`<div class="${styles.maps}" role="group" aria-label="${visual.label}">
    <div class="${styles.pair}">
      <figure class="${styles.map}"><figcaption class="${styles.title}">${visual.today}</figcaption>${today}</figure>
      <figure class="${styles.map}"><figcaption class="${styles.title}">${visual.alone}</figcaption>${alone}</figure>
    </div>
    <p class="${styles.line}">Zones in each split ${visual.regionWord.toLowerCase()}: ${split
      .map((region) => `${region.name} ${region.zones.length}`)
      .join(", ")}.</p>
  </div>`;
}
