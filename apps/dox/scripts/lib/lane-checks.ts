/**
 * What the hold tests read off a built tool: where the month ticks of a lanes chart's scale fall
 * against the tracks, whether the chosen day's date covers anything, whether a sentence runs past
 * the line it is on, and whether a select is too narrow for one of its choices.
 */
import { addDate, diffDate } from "@northguild/gmt/plain/calculate";
import type { Page } from "@playwright/test";

/** Each month start of the ISO days `from` to `to`, as a share of the days. */
function monthShares(from: string, to: string): number[] {
  const days = Number(diffDate(from, to, "days")) + 1;
  const shares: number[] = [];
  for (let at = from; at !== "" && at <= to; at = addDate(at, { months: 1 })) {
    shares.push(Number(diffDate(from, at, "days")) / days);
  }
  return shares;
}

/** The month ticks of `from` to `to` that are more than 1 px from their place along the tracks. */
export const ticksOffTracks = (
  page: Page,
  slug: string,
  from: string,
  to: string,
) =>
  page.evaluate(
    ({ slug, shares }) => {
      const rows = document.querySelector(
        `[data-widget="${slug}"] [data-rows]`,
      )!;
      const ticks = [...rows.lastElementChild!.children];
      if (ticks.length !== shares.length) {
        return [`${ticks.length} ticks for ${shares.length} months`];
      }
      const off: string[] = [];
      for (const row of rows.querySelectorAll("[data-row]")) {
        const track = row.lastElementChild as HTMLElement;
        const start = track.getBoundingClientRect().left + track.clientLeft;
        ticks.forEach((tick, i) => {
          const box = tick.getBoundingClientRect();
          if (box.width === 0) return;
          const by = box.left - (start + shares[i]! * track.clientWidth);
          if (Math.abs(by) > 1) off.push(`${tick.textContent}: ${by}px`);
        });
      }
      return off;
    },
    { slug, shares: monthShares(from, to) },
  );

/** For each lane's ISO date text, whatever in the lane it covers, and a date outside its track. */
export const datesCovering = (page: Page, slug: string) =>
  page.evaluate((slug) => {
    const covered: string[] = [];
    let dates = 0;
    for (const row of document.querySelectorAll(
      `[data-widget="${slug}"] [data-rows] [data-row]`,
    )) {
      const track = row.lastElementChild!;
      const room = track.getBoundingClientRect();
      const parts = [...track.children]
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter((p) => p.box.width > 0);
      for (const date of parts) {
        const text = date.el.textContent ?? "";
        if (!/^\d{4}-\d\d-\d\d$/.test(text)) continue;
        dates += 1;
        const a = date.box;
        if (a.left < room.left || a.right > room.right) {
          covered.push(`${text} leaves its track`);
        }
        for (const other of parts) {
          const b = other.box;
          if (
            other !== date &&
            a.left < b.right - 0.5 &&
            b.left < a.right - 0.5 &&
            a.top < b.bottom - 0.5 &&
            b.top < a.bottom - 0.5
          ) {
            covered.push(
              `${text} covers ${other.el.getAttribute("aria-label") ?? other.el.textContent}`,
            );
          }
        }
      }
    }
    return { dates, covered };
  }, slug);

/** The shown texts of a widget's paragraphs that run past their paragraph. */
export const cutSentences = (page: Page, slug: string) =>
  page.evaluate((slug) => {
    const cut: string[] = [];
    for (const p of document.querySelectorAll(`[data-widget="${slug}"] p`)) {
      const right = p.getBoundingClientRect().right;
      for (const el of p.querySelectorAll(
        "[data-state]:not([data-state=off])",
      )) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const widest = Math.max(
          0,
          ...[...range.getClientRects()].map((r) => r.right),
        );
        if (widest > right + 0.5) cut.push(el.textContent ?? "");
      }
    }
    return cut;
  }, slug);

/** The choices a shown select of a widget, the preset's aside, is too narrow to write whole. */
export const cutChoices = (page: Page, slug: string) =>
  page.evaluate((slug) => {
    const cut: string[] = [];
    const context = document.createElement("canvas").getContext("2d")!;
    // A preset's choices are whole sentences, longer than a phone is wide: its menu writes them.
    for (const select of document.querySelectorAll<HTMLSelectElement>(
      `[data-widget="${slug}"] select`,
    )) {
      if (select.closest("gmt-preset")) continue;
      const box = select.getBoundingClientRect();
      if (box.width === 0) continue;
      const style = getComputedStyle(select);
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const room =
        select.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      for (const option of select.options) {
        if (context.measureText(option.text).width > room + 0.5) {
          cut.push(`${option.text} in ${Math.round(room)}px`);
        }
      }
    }
    return cut;
  }, slug);
