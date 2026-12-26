/**
 * calendarDateFields: the three controls a date of a calendar is entered with. The year control is
 * the caller's slot; the month is a select of the caller's months and the day is typed text, passed
 * as typed so the library judges it. A month code the list lacks, from a link, is kept as an
 * extra option so the select shows what the reader gave.
 */
import {
  field,
  html,
  select,
  selectOptions,
  setHtml,
  textInput,
  type HtmlValue,
  type SafeHtml,
  type SelectOption,
} from "~/widgets/builders";
import {
  presetCell,
  type presetChoices,
} from "~/widgets/families/yearly/calendar-fields";

interface CalendarDateFields {
  year: string;
  monthCode: string;
  day: string;
}

/** A month a select offers: the library's code and the text the reader sees. */
interface MonthChoice {
  readonly code: string;
  readonly text: string;
}

function monthOptions(
  months: readonly MonthChoice[],
  chosen: string,
): SelectOption[] {
  const options = months.map(({ code, text }) => ({
    value: code,
    label: text,
  }));
  return options.some((o) => o.value === chosen)
    ? options
    : [...options, { value: chosen, label: chosen }];
}

export function calendarDateFields(o: {
  id: (name: string) => string;
  /** The year control, whose input's id is `id("year")`. */
  year: HtmlValue;
  months: readonly MonthChoice[];
  monthCode: string;
  day: string;
}): SafeHtml {
  return html`${o.year}${field({
    id: o.id("month"),
    label: "Month",
    control: ({ id }) =>
      select({
        id,
        value: o.monthCode,
        options: monthOptions(o.months, o.monthCode),
      }),
  })}${field({
    id: o.id("day"),
    label: "Day",
    control: ({ id }) =>
      textInput({
        id,
        value: o.day,
        inputMode: "numeric",
        autocomplete: "off",
        spellcheck: false,
        maxLength: 2,
      }),
  })}`;
}

/** The Preset cell and then the three controls: how a date tool's inputs open. */
export function presetDateFields(
  o: Parameters<typeof calendarDateFields>[0] & {
    cellClass: string;
    preset: string;
    presets: ReturnType<typeof presetChoices>;
  },
): SafeHtml {
  return html`${presetCell({
    id: o.id,
    cellClass: o.cellClass,
    value: o.preset,
    options: o.presets,
  })}${calendarDateFields(o)}`;
}

type Part = <E extends Element = HTMLElement>(name: string) => E;

/** The three controls as typed, read by their ids' names. */
export function readCalendarFields(el: Part): CalendarDateFields {
  return {
    year: el<HTMLInputElement>("year").value,
    monthCode: el<HTMLSelectElement>("month").value,
    day: el<HTMLInputElement>("day").value,
  };
}

/** Writes the three values into the controls, without moving a cursor that already agrees. */
export function paintCalendarFields(
  el: Part,
  v: CalendarDateFields,
  months: readonly MonthChoice[],
): void {
  const year = el<HTMLInputElement>("year");
  const month = el<HTMLSelectElement>("month");
  const day = el<HTMLInputElement>("day");
  if (year.value !== v.year) year.value = v.year;
  if (month.value !== v.monthCode) {
    setHtml(
      month,
      selectOptions(monthOptions(months, v.monthCode), v.monthCode),
    );
    month.value = v.monthCode;
  }
  if (day.value !== v.day) day.value = v.day;
}
