/**
 * The calendar of the day on /why-gmt: a date, a calendar picker with Previous and Next, one
 * plate with that date in that calendar, and the call that made it. The server writes a true
 * example for a fixed date; the mount, which loads the library, replaces it with the reader's
 * today. Its module imports the library by dynamic import only, so a page that never shows the
 * figure never fetches it.
 */
import {
  button,
  buttonRow,
  dateInput,
  field,
  hint,
  html,
  idScope,
  paintCodeFrame,
  select,
  type SafeHtml,
} from "../widgets/builders";
import { defineElements } from "../widgets/define";
import {
  paintSignalPlates,
  signalPlates,
  type SignalPlate,
} from "../widgets/families/holiday/signal-plates";
import { callsFrame } from "../widgets/families/yearly/calls-frame";
import styles from "../widgets/tools/calendar-of-the-day.module.css";
import {
  calendarForDay,
  choiceWords,
  dayCalendars,
  leftOutSentence,
  loadWriter,
  rangeLine,
  stepCalendar,
  type DayCalendar,
  type Writing,
} from "./calendar-of-the-day";
import { ORDER_HINT } from "./calendar-systems";
import { NO_CALENDAR_DATE } from "./calendrical-text";
import {
  onceDestroy,
  showUnavailable,
  WidgetLoadError,
  type MountFn,
} from "./widget-mount";

export const CALENDAR_OF_THE_DAY = "data-calendar-of-the-day";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** What the figure shows: a date, a calendar and that date written in it. */
export interface DayView {
  readonly date: string;
  readonly calendar: DayCalendar;
  readonly writing: Writing;
}

/** The widest text each slot can show, so the plate and the calls hold still. */
export interface DaySamples {
  readonly values: readonly string[];
  readonly call: string;
}

function plateOf(view: DayView, samples: DaySamples): SignalPlate {
  const { date, calendar, writing } = view;
  const refused = !ISO_DATE.test(date);
  const outside = !refused && writing.text === null;
  return {
    caption: refused ? calendar.name : `${calendar.name}, ${date}`,
    value: refused ? null : (writing.text ?? NO_CALENDAR_DATE),
    muted: outside,
    line: outside ? rangeLine(calendar) : choiceWords(calendar),
    lineSamples: dayCalendars().offered.flatMap((c) => [
      choiceWords(c),
      rangeLine(c),
    ]),
    series: 1,
    samples: [...samples.values, NO_CALENDAR_DATE],
  };
}

const goLabel = (way: "Previous" | "Next", to: DayCalendar) =>
  `${way}: ${to.name}`;

export function renderCalendarOfTheDay(
  idPrefix: string,
  view: DayView,
  samples: DaySamples,
): SafeHtml {
  const id = idScope(idPrefix);
  const { offered, leftOut } = dayCalendars();
  const current = view.calendar.id;
  const to = (steps: number) => stepCalendar(offered, current, steps);
  return html`<div class="${styles.root}" data-calendar-of-the-day="${idPrefix}">
    <div class="${styles.controls}">
      ${field({
        id: id("date"),
        label: "Date",
        control: (c) => dateInput({ ...c, value: view.date }),
      })}
      ${field({
        id: id("calendar"),
        label: "Calendar",
        hint: hint(id("calendar-hint"), ORDER_HINT),
        control: (c) =>
          select({
            ...c,
            value: current,
            options: offered.map((o) => ({ value: o.id, label: o.name })),
          }),
      })}
    </div>
    <div class="${styles.plate}" id="${id("plate")}">${signalPlates([plateOf(view, samples)])}</div>
    <div class="${styles.steps}">${buttonRow(
      html`${button({ id: id("previous"), label: goLabel("Previous", to(-1)) })}${button({ id: id("next"), label: goLabel("Next", to(1)) })}`,
    )}</div>
    <div id="${id("calls")}">${callsFrame(view.writing.call, 1, samples.call)}</div>
    <p class="${styles.note}">It opens on a different calendar each day. ${leftOutSentence(leftOut)}</p>
  </div>`;
}

/** Writes the example's own words into a button without replacing it, so focus stays. */
function relabel(el: HTMLElement, label: string): void {
  if (el.textContent !== label) el.textContent = label;
}

/**
 * Wires the figure. It opens on today in the calendar of the day; a date or a calendar the reader
 * picks is kept from then on.
 */
export const mountCalendarOfTheDay: MountFn = async (root, _args, signal) => {
  const el = root.matches(`[${CALENDAR_OF_THE_DAY}]`)
    ? root
    : root.querySelector<HTMLElement>(`[${CALENDAR_OF_THE_DAY}]`)!;
  const id = idScope(el.getAttribute(CALENDAR_OF_THE_DAY)!);
  const part = <T extends HTMLElement = HTMLElement>(local: string): T =>
    el.querySelector<T>(`#${CSS.escape(id(local))}`)!;
  const controller = new AbortController();
  signal.addEventListener("abort", () => controller.abort(), {
    once: true,
    signal: controller.signal,
  });
  const handle = onceDestroy(() => controller.abort());

  const { offered } = dayCalendars();
  const writers = new Map<string, Promise<(iso: string) => Writing>>();
  const writerOf = (calendar: DayCalendar) => {
    let writer = writers.get(calendar.id);
    if (!writer) {
      writer = loadWriter(calendar);
      writers.set(calendar.id, writer);
    }
    return writer;
  };

  let today: string;
  let dayOfYear: number;
  try {
    const [{ readersDate }, { getDayOfYear }] = await Promise.all([
      import("./year-input"),
      import("@northguild/gmt/plain/calculate"),
    ]);
    today = readersDate();
    dayOfYear = getDayOfYear(today)!;
  } catch (cause) {
    throw new WidgetLoadError(cause);
  }
  if (controller.signal.aborted) return handle;

  const date = part<HTMLInputElement>("date");
  const picker = part<HTMLSelectElement>("calendar");
  const previous = part<HTMLButtonElement>("previous");
  const next = part<HTMLButtonElement>("next");
  date.value = today;
  picker.value = calendarForDay(dayOfYear, today, offered).id;

  let latest = 0;
  const draw = async (): Promise<void> => {
    const turn = ++latest;
    const calendar = offered.find((c) => c.id === picker.value)!;
    const iso = date.value;
    const write = await writerOf(calendar);
    if (turn !== latest || controller.signal.aborted) return;
    const writing = write(iso);
    paintSignalPlates(part("plate"), [
      plateOf({ date: iso, calendar, writing }, { values: [], call: "" }),
    ]);
    paintCodeFrame(part("calls"), writing.call);
    relabel(
      previous,
      goLabel("Previous", stepCalendar(offered, calendar.id, -1)),
    );
    relabel(next, goLabel("Next", stepCalendar(offered, calendar.id, 1)));
  };
  const redraw = () => {
    draw().catch((error: unknown) => showUnavailable(el, error));
  };
  const step = (steps: number) => {
    picker.value = stepCalendar(offered, picker.value, steps).id;
    redraw();
  };
  const listening = { signal: controller.signal };
  date.addEventListener("input", redraw, listening);
  picker.addEventListener("change", redraw, listening);
  previous.addEventListener("click", () => step(-1), listening);
  next.addEventListener("click", () => step(1), listening);
  defineElements();
  await draw();
  return handle;
};
