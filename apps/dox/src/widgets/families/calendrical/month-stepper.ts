/**
 * monthStepper: a labelled date field with an arrow either side that moves the date by a month,
 * or by a day where the tool says so.
 * The stepper holds no calendar: the tool passes the function that steps a date, and the tool's
 * date is the one the arrows step from, whether or not the field can show it.
 */
import {
  button,
  chevron,
  dateInput,
  field,
  html,
  section,
  type SafeHtml,
} from "~/widgets/builders";
import { presetCell } from "~/widgets/families/yearly/calendar-fields";
import styles from "./month-stepper.module.css";

/**
 * The dates a date field can hold. The field blanks any other value (a year past four digits
 * with its sign, or text), and the early-input replay would then take that blank as the reader's
 * own, so a date the field cannot show is left off the server's markup and seeded by `mount`.
 */
const FIELD_DATE = /^\d{4,6}-\d{2}-\d{2}$/;

const STEPS = [
  { name: "previous", label: "Previous", months: -1 },
  { name: "next", label: "Next", months: 1 },
] as const;

/** A button that steps back or on: an arrow, named by its label. */
export function stepButton(o: {
  id: string;
  name: "previous" | "next";
  label: string;
}): SafeHtml {
  return button({
    id: o.id,
    label: o.label,
    icon: chevron(o.name),
    labelHidden: true,
  });
}

/**
 * A month's title between the two buttons that step it, each saying what it steps. The buttons
 * take the ids `back` and `forward`, the title `title`; the caller writes the title's words. A
 * tool whose buttons step something other than a month names them in `labels`.
 */
export function monthTitleRow(o: {
  id: (local: string) => string;
  title: string;
  labels?: { back: string; forward: string };
}): SafeHtml {
  return html`<div class="${styles.titleHost}"><div class="${styles.titleRow}">${button(
    {
      id: o.id("back"),
      label: o.labels?.back ?? "Previous month",
      icon: chevron("previous"),
    },
  )}<h4 class="${styles.title}" id="${o.id("title")}">${o.title}</h4>${button({
    id: o.id("forward"),
    label: o.labels?.forward ?? "Next month",
    icon: chevron("next"),
  })}</div></div>`;
}

interface MonthStepperOptions {
  /** The tool's `idScope`: the stepper takes `date`, `previous` and `next`. */
  id: (local: string) => string;
  /** The field's visible label. */
  label: string;
  date: string;
  /** What an arrow steps, named on its button. `month` by default. */
  unit?: "day" | "month";
  /** The arrows' own names, where a tool has two steppers that would else read the same. */
  names?: { previous: string; next: string };
}

export function monthStepper(o: MonthStepperOptions): SafeHtml {
  const monthButton = ({ name, label }: (typeof STEPS)[number]): SafeHtml =>
    stepButton({
      id: o.id(name),
      name,
      label: o.names?.[name] ?? `${label} ${o.unit ?? "month"}`,
    });
  return field({
    id: o.id("date"),
    label: o.label,
    control: ({ id, describedBy }) =>
      html`<div class="${styles.steps}" data-month-stepper>${monthButton(STEPS[0])}${dateInput(
        {
          id,
          value: FIELD_DATE.test(o.date) ? o.date : "",
          describedBy,
        },
      )}${monthButton(STEPS[1])}</div>`,
  });
}

/** The first section of a month tool: the preset, the stepper and the tool's own controls. */
export function monthInputs(
  o: Omit<MonthStepperOptions, "label"> & {
    /**
     * The tool's CSS module: `controls` is the row, `wide` a cell of the whole row. The preset and
     * the date take one each, so no narrow column can cut the date between its arrows.
     */
    styles: Readonly<Record<string, string>>;
    preset: string;
    options: Parameters<typeof presetCell>[0]["options"];
    /** The section's heading. */
    heading?: string;
    /** The date field's label. */
    dateLabel?: string;
    /** Controls after the date. */
    more?: SafeHtml;
  },
): SafeHtml {
  return section(
    {
      id: o.id("input"),
      heading: o.heading ?? "1. Choose a date",
      level: 3,
    },
    html`<div class="${o.styles["controls"]}">${presetCell({
      id: o.id,
      cellClass: o.styles["wide"]!,
      value: o.preset,
      options: o.options,
    })}<div class="${o.styles["wide"]}">${monthStepper({
      id: o.id,
      label: o.dateLabel ?? "Date",
      date: o.date,
      ...(o.unit === undefined ? {} : { unit: o.unit }),
    })}</div>${o.more}</div>`,
  );
}

/**
 * Wire the stepper inside `root`. `onDate` takes the date the reader typed or stepped to;
 * `step` is the date a month (or the tool's unit) away, or `""` for none, which disables that arrow. Returns the
 * paint to call with the tool's date on every draw. Every listener ends with `signal`.
 */
export function wireMonthStepper(
  root: ParentNode,
  signal: AbortSignal,
  onDate: (date: string) => void,
  step: (date: string, months: -1 | 1) => string,
): (date: string) => void {
  const stepper = root.querySelector<HTMLElement>("[data-month-stepper]")!;
  const input = stepper.querySelector("input")!;
  const buttons = [...stepper.querySelectorAll("button")];
  let current = "";

  stepper.addEventListener("input", () => onDate(input.value), { signal });
  stepper.addEventListener(
    "click",
    (e) => {
      const at = buttons.findIndex((b) => b.contains(e.target as Node));
      const chosen = STEPS[at];
      if (chosen === undefined) return;
      const to = step(current, chosen.months);
      if (to !== "") onDate(to);
    },
    { signal },
  );

  return (date) => {
    current = date;
    if (input.value !== date) input.value = date;
    STEPS.forEach((s, i) => {
      buttons[i]!.setAttribute(
        "aria-disabled",
        String(step(date, s.months) === ""),
      );
    });
  };
}
