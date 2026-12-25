import type { Page } from "@playwright/test";
import { THRESHOLD_PRESETS } from "../src/data/crescent-threshold-map-presets";
import { describeBoxHolds } from "./lib/box-holds";

const SLUG = "crescent-threshold-map";

type Visit = (label: string, act: () => Promise<unknown>) => Promise<void>;

/** Resolves once the map is drawn: the plane is busy while it is traced. */
const drawn = (page: Page) =>
  page.waitForFunction(
    (slug) =>
      document.querySelector(`[data-widget="${slug}"] gmt-plane[aria-busy]`) ===
      null,
    SLUG,
  );

/**
 * The map's arrival; each slider from end to end; a drag across the whole plane each way, so over
 * every edge; and values typed beyond the axes: no box moves.
 */
async function pairsAndDrags(page: Page, visit: Visit): Promise<void> {
  await visit("map drawn", () => drawn(page));

  for (const [name, values] of [
    ["Elongation at least", [0, 3, 6.4, 8, 10, 12.5, 15, 20]],
    ["Altitude at least", [0, 2, 3, 5, 7.5, 10, 12.5, 15]],
  ] as const) {
    const slider = page.getByRole("slider", { name });
    for (const value of values) {
      await visit(`${name} ${value}`, () => slider.fill(String(value)));
    }
    for (const key of ["Home", "ArrowRight", "End"]) {
      await visit(`${name} ${key}`, () => slider.press(key));
    }
  }

  const picture = page.locator(`[data-widget="${SLUG}"] [data-drawing]`);
  await picture.scrollIntoViewIfNeeded();
  const box = (await picture.boundingBox())!;
  const at = (x: number, y: number) =>
    page.mouse.move(box.x + box.width * x, box.y + box.height * y);
  await at(0.02, 0.98);
  await page.mouse.down();
  for (let step = 1; step <= 8; step += 1) {
    const t = step / 8.2;
    await visit(`drag across ${step}`, () => at(t, 0.8));
    await visit(`drag up ${step}`, () => at(0.3, 1 - t));
    await visit(`drag along ${step}`, () => at(t, 1 - t));
  }
  await page.mouse.up();

  for (const [name, value] of [
    ["Elongation at least (degrees)", "25"],
    ["Altitude at least (degrees)", "-1"],
    ["Altitude at least (degrees)", "x"],
    ["Altitude at least (degrees)", "3"],
    ["Elongation at least (degrees)", "6.4"],
  ] as const) {
    const field = page.getByRole("textbox", { name });
    await visit(`${name} typed "${value}"`, () => field.fill(value));
  }
}

/* Crescent Threshold Map keeps its boxes still through both values, however they are set. */
for (const { id } of THRESHOLD_PRESETS) {
  describeBoxHolds({
    title: `Crescent Threshold Map holds on ${id}`,
    path: `/tools/${SLUG}/?w=${SLUG}&wa=${encodeURIComponent(JSON.stringify({ preset: id }))}`,
    slug: SLUG,
    gates: ["frame", "grid", "hold", "plane", "codeframe"],
    visits: pairsAndDrags,
  });
}
