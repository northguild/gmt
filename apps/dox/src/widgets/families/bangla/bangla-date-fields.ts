/**
 * banglaDateFields: the three controls a Bangla date is entered with. The year control is the
 * caller's slot; the month is a select of the twelve month rows and the day is typed text, passed
 * as typed so the library judges it. A month code the list lacks, from a link, is kept as an
 * extra option so the select shows what the reader gave.
 */
import { MONTHS, monthText } from "~/data/bangla-calendar";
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

interface BanglaDateFields {
  year: string;
  monthCode: string;
  day: string;
}

function monthOptions(chosen: string): SelectOption[] {
  const options = MONTHS.map(({ code }) => ({
    value: code,
    label: monthText(code),
  }));
  return options.some((o) => o.value === chosen)
    ? options
    : [...options, { value: chosen, label: chosen }];
}

export function banglaDateFields(o: {
  id: (name: string) => string;
  /** The year control, whose input's id is `id("year")`. */
  year: HtmlValue;
  monthCode: string;
  day: string;
}): SafeHtml {
  return html`${o.year}${field({
    id: o.id("month"),
    label: "Month",
    control: ({ id }) =>
      select({ id, value: o.monthCode, options: monthOptions(o.monthCode) }),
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

type Part = <E extends Element = HTMLElement>(name: string) => E;

/** The three controls as typed, read by their ids' names. */
export function readBanglaFields(el: Part): BanglaDateFields {
  return {
    year: el<HTMLInputElement>("year").value,
    monthCode: el<HTMLSelectElement>("month").value,
    day: el<HTMLInputElement>("day").value,
  };
}

/** Writes the three values into the controls, without moving a cursor that already agrees. */
export function paintBanglaFields(el: Part, v: BanglaDateFields): void {
  const year = el<HTMLInputElement>("year");
  const month = el<HTMLSelectElement>("month");
  const day = el<HTMLInputElement>("day");
  if (year.value !== v.year) year.value = v.year;
  if (month.value !== v.monthCode) {
    setHtml(month, selectOptions(monthOptions(v.monthCode), v.monthCode));
    month.value = v.monthCode;
  }
  if (day.value !== v.day) day.value = v.day;
}
