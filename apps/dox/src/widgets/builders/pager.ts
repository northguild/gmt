/**
 * pager: a kit builder, shared by the clock-check figures and the calendrical tools' lanes. A few
 * pages in one place, one shown at a time, on the kit's carousel (`carousel.ts`). `pager` renders
 * the pages, the two buttons, the dots' element and the live region; `wirePagers` hands each to
 * `wireCarousel`.
 *
 * A pager can drive a chart (`drives`, the chart's id): each page names a `row`, and the chart's
 * lane with that `row` is the active one while the page shows (`linkRows`). The link runs both
 * ways: a click on a lane opens its page (`pickRows`). That is a pointer shortcut; the keyboard
 * path to every page is the pager's own buttons and dots, so a lane stays a picture, not a
 * control. Pages can also be `named`: tabs that show each page's label as text, above the pages.
 *
 * The first page, or `start`, is shown (`data-shown`) in the markup, and the place is as tall as its tallest
 * page, so nothing moves when the script wires up. Where scripting is off every page reads in
 * order (`pager.module.css`).
 */
import { chevron } from "./chevron";
import {
  wireCarousel,
  type CarouselPage,
  type CarouselHandle,
} from "./carousel";
import { html, type SafeHtml } from "./html";
import styles from "./pager.module.css";

interface PagerPage {
  /** The page's name: its dot, its button and what the live region says. */
  label: string;
  /** The row of the driven chart this page is about. */
  row?: string;
  body: SafeHtml;
}

interface PagerOptions {
  /** The id of the chart whose lanes this pager marks. */
  drives?: string;
  /** Tabs that show each page's label as text. */
  named?: boolean;
  /** The page shown first, from 0. */
  start?: number;
  /** A pager of one page draws no buttons and no dots: it has nowhere to step to. */
  hideLone?: boolean;
}

export function pager(
  label: string,
  pages: readonly PagerPage[],
  o: PagerOptions = {},
): SafeHtml {
  const body = html`<div class="${styles.pages}">${pages.map(
    (page, i) =>
      html`<div class="${styles.page}" data-pager-page data-label="${page.label}"${page.row === undefined ? "" : html` data-pager-row="${page.row}"`}${i === (o.start ?? 0) ? html` data-shown` : ""}>${page.body}</div>`,
  )}</div>`;
  const bar =
    o.hideLone && pages.length < 2
      ? html``
      : html`<div class="${styles.bar}">
      <button type="button" class="${styles.step}" data-pager-step="-1" aria-label="Previous page">${chevron("previous")}</button>
      <div class="${styles.dots}" data-pager-dots></div>
      <button type="button" class="${styles.step}" data-pager-step="1" aria-label="Next page">${chevron("next")}</button>
    </div>`;
  return html`<div class="${styles.pager}" data-pager data-pager-label="${label}"${o.drives === undefined ? "" : html` data-pager-drives="${o.drives}"`}${o.named ? html` data-pager-named` : ""}${o.start === undefined ? "" : html` data-pager-start="${String(o.start)}"`}>
    ${o.named ? html`${bar}${body}` : html`${body}${bar}`}
    <p class="gmt-sr-only" data-pager-live aria-live="polite" aria-atomic="true"></p>
  </div>`;
}

/** The heading of a page, so the page reads on its own where it is not the one shown. */
export function pageTitle(label: string): SafeHtml {
  return html`<h4 class="${styles.title}">${label}</h4>`;
}

/**
 * Marks, in the chart the pager drives, the lane of the shown page: `data-rows-linked` on the
 * chart and `data-row-active` on that lane, from the start and on every change. Nothing is said
 * to assistive technology (the live region already names the page). Aborting removes both.
 */
function linkRows(
  root: HTMLElement,
  pages: readonly HTMLElement[],
  signal: AbortSignal,
): ((index: number) => void) | undefined {
  const id = root.dataset.pagerDrives;
  const target = id ? root.ownerDocument.getElementById(id) : null;
  if (!target) return undefined;
  const rows = Array.from(target.querySelectorAll<HTMLElement>("[data-row]"));
  target.setAttribute("data-rows-linked", "");
  const show = (index: number): void => {
    const row = pages[index]?.dataset.pagerRow;
    for (const lane of rows)
      lane.toggleAttribute("data-row-active", lane.dataset.row === row);
  };
  signal.addEventListener(
    "abort",
    () => {
      target.removeAttribute("data-rows-linked");
      for (const lane of rows) lane.removeAttribute("data-row-active");
    },
    { once: true },
  );
  return show;
}

/**
 * Lets a click on a lane of the driven chart open the page about that lane's row. A lane with a
 * page gets `data-row-pick`, so the sheet shows it can be clicked. Aborting removes the mark and
 * the listeners.
 */
function pickRows(
  root: HTMLElement,
  pages: readonly HTMLElement[],
  open: (index: number) => void,
  signal: AbortSignal,
): void {
  const id = root.dataset.pagerDrives;
  const target = id ? root.ownerDocument.getElementById(id) : null;
  if (!target) return;
  const pageOf = new Map(
    pages.flatMap((page, i) =>
      page.dataset.pagerRow === undefined
        ? []
        : [[page.dataset.pagerRow, i] as const],
    ),
  );
  const lanes = Array.from(
    target.querySelectorAll<HTMLElement>("[data-row]"),
  ).filter(
    (lane) => lane.dataset.row !== undefined && pageOf.has(lane.dataset.row),
  );
  for (const lane of lanes) {
    lane.setAttribute("data-row-pick", "");
    lane.addEventListener(
      "click",
      () => {
        const index = pageOf.get(lane.dataset.row ?? "");
        if (index !== undefined) open(index);
      },
      { signal },
    );
  }
  signal.addEventListener(
    "abort",
    () => {
      for (const lane of lanes) lane.removeAttribute("data-row-pick");
    },
    { once: true },
  );
}

interface PagerWiring {
  /** Called with a page's row when the reader opens it. */
  onRow?: (row: string) => void;
}

const carousels = new WeakMap<Element, CarouselHandle>();

/**
 * Renames the pages of the wired pagers under `scope`, found by `row`: their tabs, their buttons
 * and their own names are written in place, so the page shown and the focus stay where they are.
 */
export function namePagerPages(
  scope: ParentNode,
  pages: readonly { row?: string; label: string }[],
): void {
  for (const { row, label } of pages) {
    const el = scope.querySelector<HTMLElement>(`[data-pager-row="${row}"]`);
    if (el !== null) el.dataset.label = label;
  }
  for (const root of scope.querySelectorAll("[data-pager]")) {
    carousels.get(root)?.refresh();
  }
}

/** Opens the page about `row` in the wired pager under `scope` that has one. */
export function showPagerRow(scope: ParentNode, row: string): void {
  for (const root of scope.querySelectorAll("[data-pager]")) {
    const index = [...root.querySelectorAll("[data-pager-page]")].findIndex(
      (page) => page.getAttribute("data-pager-row") === row,
    );
    if (index >= 0) carousels.get(root)?.select(index);
  }
}

/** Wires every pager under `scope`; they let go when `signal` aborts. */
export function wirePagers(
  scope: ParentNode,
  signal: AbortSignal,
  o: PagerWiring = {},
): void {
  scope.querySelectorAll<HTMLElement>("[data-pager]").forEach((root, n) => {
    const pages: CarouselPage[] = Array.from(
      root.querySelectorAll<HTMLElement>("[data-pager-page]"),
    ).map((el) => ({
      el,
      get label(): string {
        return el.dataset.label ?? "";
      },
    }));
    const prev = root.querySelector<HTMLButtonElement>(
      '[data-pager-step="-1"]',
    );
    const next = root.querySelector<HTMLButtonElement>('[data-pager-step="1"]');
    const dots = root.querySelector<HTMLElement>("[data-pager-dots]");
    const live = root.querySelector<HTMLElement>("[data-pager-live]");
    if (!prev || !next || !dots || !live || pages.length < 2) return;
    const show = linkRows(
      root,
      pages.map((page) => page.el),
      signal,
    );
    const start = Number(root.dataset.pagerStart ?? 0);
    show?.(start);
    const onSelect = (index: number): void => {
      show?.(index);
      const row = pages[index]?.el.dataset.pagerRow;
      if (row !== undefined) o.onRow?.(row);
    };
    const carousel = wireCarousel(root, {
      signal,
      pages,
      start,
      prev,
      next,
      dots,
      live,
      keyArea: root,
      label: root.dataset.pagerLabel ?? "Pages",
      idPrefix: `pager-${n + 1}`,
      named: root.hasAttribute("data-pager-named"),
      onSelect,
    });
    carousels.set(root, carousel);
    signal.addEventListener("abort", () => carousels.delete(root), {
      once: true,
    });
    if (show)
      pickRows(
        root,
        pages.map((page) => page.el),
        (index) => carousel.select(index, "control"),
        signal,
      );
  });
}
