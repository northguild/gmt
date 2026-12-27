/**
 * monthPage: one month as a title, a weekday header and six week rows, Monday first. The rows
 * come from `monthWeeks`; a day a caller has no cell for is drawn blank, so a month never changes
 * height. `cell(iso)` returns the whole cell for a day, built on the kit's `monthCell` class.
 *
 * `monthSection` is the month alone, for a caller that wraps several months in one image of its
 * own. `monthPage` is the month a reader meets on its own: the grid is `role="img"` with a label,
 * because the image hides the cells from a screen reader, and `list` follows it, so the dates it
 * holds are still read out.
 *
 * With `select` the page is the APG grid instead: the weeks are `role="grid"`, each day a
 * `gridcell` with its own name, and one day is the tab stop. No image and no list, so a day is
 * read once. `cell(iso)` then returns what is drawn inside the day, and the page writes the cell
 * around it. The keys and the pointer belong to `dateGrid` (primitives/date-grid.ts).
 */
import { gateAttr, type GateOption } from "./gate";
import { html, type SafeHtml } from "./html";
import { srOnly } from "./sr-only";
import styles from "./month-page.module.css";

/** The class of every day's cell: its box. A caller adds its own class for what it marks. */
export const monthCell = styles.cell as string;

const WEEKDAY_NAMES = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

const WEEKDAY_FULL = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

/**
 * The seven weekday names, three letters or one under a narrow grid. Hidden from assistive
 * technology, unless `named`: then a row of column headers, each named by the full weekday.
 */
export function weekdayHeader(named = false): SafeHtml {
  const days = WEEKDAY_NAMES.map((name, i) => {
    const drawn = html`<span class="${styles.long}">${name}</span
      ><span class="${styles.short}">${name.slice(0, 1)}</span>`;
    return named
      ? html`<span class="${styles.wd}" role="columnheader"
          ><span aria-hidden="true">${drawn}</span>${srOnly(WEEKDAY_FULL[i]!)}</span
        >`
      : html`<span class="${styles.wd}">${drawn}</span>`;
  });
  return named
    ? html`<div class="${styles.weekdays}" role="row">${days}</div>`
    : html`<div class="${styles.weekdays}" aria-hidden="true">${days}</div>`;
}

/** Days a reader can pick: one is selected, or none when the date is refused. */
interface DaySelect {
  /** The ISO date that is selected and the tab stop, or `null` for none. */
  selected: string | null;
  /** The name a screen reader says for a day. */
  name(iso: string): string;
}

interface MonthSectionOptions {
  title: string;
  /** Six rows of seven, from `monthWeeks`. */
  weeks: readonly (readonly (string | null)[])[];
  /** The whole cell for an ISO date. */
  cell(iso: string): SafeHtml;
  /** A line after the weeks. */
  footer?: SafeHtml;
  /** Attributes for the section, as the caller writes them. */
  attrs?: SafeHtml;
  /** Days a reader can pick; see the file comment. */
  select?: DaySelect;
  /** `false` leaves out the title, for a caller that writes it in a row of its own. */
  titled?: false;
}

const heading = (o: MonthSectionOptions): SafeHtml | "" =>
  o.titled === false ? "" : html`<h4 class="${styles.name}">${o.title}</h4>`;

function selectableWeeks(o: MonthSectionOptions, select: DaySelect): SafeHtml {
  const rows = o.weeks.map(
    (week) =>
      html`<div class="${styles.week}" role="row">${week.map((iso) =>
        iso === null || select.selected === null
          ? html`<div class="${styles.cell}" role="gridcell" data-blank></div>`
          : html`<div
              class="${styles.cell} ${styles.day}"
              role="gridcell"
              data-date="${iso}"
              aria-selected="${String(iso === select.selected)}"
              tabindex="${iso === select.selected ? "0" : "-1"}"
              ><span class="${styles.drawn}" aria-hidden="true"
                >${o.cell(iso)}</span
              >${srOnly(select.name(iso))}</div
            >`,
      )}</div>`,
  );
  return html`<div
    class="${styles.grid}"
    role="grid"
    aria-label="${o.title}"
    >${weekdayHeader(true)}${rows}</div
  >`;
}

export function monthSection(o: MonthSectionOptions): SafeHtml {
  if (o.select !== undefined) {
    return html`<section class="${styles.page}" ${o.attrs}>
      ${heading(o)}
      ${selectableWeeks(o, o.select)}${o.footer}
    </section>`;
  }
  const rows = o.weeks.map(
    (week) =>
      html`<div class="${styles.week}">${week.map((iso) =>
        iso === null
          ? html`<div class="${styles.cell}" data-blank></div>`
          : o.cell(iso),
      )}</div>`,
  );
  return html`<section class="${styles.page}" ${o.attrs}>
    ${heading(o)}
    ${weekdayHeader()}${rows}${o.footer}
  </section>`;
}

type MonthPageBase = MonthSectionOptions & GateOption;

/** A month drawn as an image with a list after it, or as a grid of days to pick: never both. */
export type MonthPageOptions = MonthPageBase &
  (
    | {
        /** What the image says: the span and what the cells show. */
        label: string;
        /** The dates the image holds, as a list a reader can step through. */
        list: SafeHtml;
        select?: undefined;
      }
    | { select: DaySelect; label?: undefined; list?: undefined }
  );

/** The page of days to pick before there is a month: six blank rows, no date and no tab stop. */
export const blankMonthPage = (
  gate: GateOption["gate"],
  o: { titled?: false } = {},
): SafeHtml =>
  monthPage({
    ...o,
    title: "Month",
    weeks: Array.from({ length: 6 }, () => Array<null>(7).fill(null)),
    cell: () => html``,
    select: { selected: null, name: () => "" },
    gate,
  });

/** A month of days to pick, or the blank page without one. */
export const pickMonthPage = (
  month: Pick<MonthSectionOptions, "title" | "weeks"> | null,
  o: { cell(iso: string): SafeHtml; select: DaySelect; titled?: false },
): SafeHtml =>
  month === null
    ? blankMonthPage("grid", o)
    : monthPage({
        title: month.title,
        weeks: month.weeks,
        ...o,
        gate: "grid",
      });

export function monthPage(o: MonthPageOptions): SafeHtml {
  const { label, list, gate, ...section } = o;
  if (section.select !== undefined) {
    return html`<div class="${styles.frame}" ${gateAttr(gate)}>
      ${monthSection(section)}
    </div>`;
  }
  return html`<div class="${styles.frame}" ${gateAttr(gate)}>
    <div role="img" aria-label="${label}">${monthSection(section)}</div>
    ${list}
  </div>`;
}
