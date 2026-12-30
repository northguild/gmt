/**
 * The control blocks every calendar tool opens with: a preset in a full-width cell and a locale
 * select. The tool's own module gives the cell class, so the grid stays the tool's.
 */
import { ORDER_HINT } from "~/lib/calendar-systems";
import {
  field,
  hint,
  html,
  select,
  selectOptions,
  setHtml,
  type SafeHtml,
  type SelectOption,
} from "~/widgets/builders";
import { preset } from "~/widgets/primitives/preset/preset";
import { yearControl } from "./year-control";

interface PresetLike {
  id: string;
  label: string;
  description: string;
}

/** The month codes a select offers: the year's own, with the chosen code kept so the select shows it. */
export function monthCodeOptions(
  codes: readonly string[],
  chosen: string,
): SelectOption[] {
  const all =
    codes.includes(chosen) || chosen === "" ? codes : [...codes, chosen];
  return all.map((code) => ({ value: code, label: code }));
}

/** The preset options: a Custom entry first, then each preset. */
export function presetChoices(
  customId: string,
  presets: readonly PresetLike[],
) {
  return [
    { value: customId, label: "Custom", description: "" },
    ...presets.map(({ id: value, label, description }) => ({
      value,
      label,
      description,
    })),
  ];
}

/** The Preset control inside the tool's own full-width cell. */
export function presetCell(opts: {
  id: (name: string) => string;
  cellClass: string;
  value: string;
  options: ReturnType<typeof presetChoices>;
  /** Why the tool opens on the preset it does. */
  note?: string;
}): SafeHtml {
  return html`<div class="${opts.cellClass}">${preset({
    id: opts.id("preset"),
    label: "Preset",
    value: opts.value,
    options: opts.options,
    ...(opts.note === undefined ? {} : { note: opts.note }),
  })}</div>`;
}

/** The Preset cell and the Year control with its slider: the two controls a one-year tool opens on. */
export function presetYearCells(opts: {
  id: (name: string) => string;
  cellClass: string;
  value: string;
  options: ReturnType<typeof presetChoices>;
  year: string;
  /** How far the slider's ends are from the reader's year. */
  span: number;
}): SafeHtml {
  return html`${presetCell(opts)}${yearControl({
    id: opts.id,
    label: "Year",
    sliderLabel: "Year slider",
    year: opts.year,
    span: opts.span,
  })}`;
}

/** The Calendar control: a select of calendars in the order of their names, which its hint says. */
export function calendarField(opts: {
  id: string;
  value: string;
  options: readonly SelectOption[];
}): SafeHtml {
  return field({
    id: opts.id,
    label: "Calendar",
    hint: hint(`${opts.id}-order`, ORDER_HINT),
    control: ({ id, describedBy }) =>
      select({ id, describedBy, value: opts.value, options: opts.options }),
  });
}

/**
 * The two controls a by-calendar tool opens on, bound once to the tool's cell class and options:
 * the Preset cell and the Calendar control.
 */
export function presetCalendarCells(
  cellClass: string,
  options: ReturnType<typeof presetChoices>,
  calendars: readonly SelectOption[],
  note: string,
) {
  return (
    id: (name: string) => string,
    value: string,
    calendar: string,
  ): SafeHtml =>
    html`${presetCell({ id, cellClass, value, options, note })}${calendarField({
      id: id("calendar"),
      value: calendar,
      options: calendars,
    })}`;
}

/** Locale ids as select options. */
export function localeChoices(
  locales: readonly string[],
): { value: string; label: string }[] {
  return locales.map((l) => ({ value: l, label: l }));
}

/** The Locale control. */
export function localeField(opts: {
  id: (name: string) => string;
  value: string;
  options: ReturnType<typeof localeChoices>;
}): SafeHtml {
  return field({
    id: opts.id("locale"),
    label: "Locale",
    control: ({ id: cid }) =>
      select({ id: cid, value: opts.value, options: opts.options }),
  });
}

/** Redraw a live locale select with the locales on offer, keeping `value` selected. */
export function syncLocale(
  el: HTMLSelectElement,
  locales: readonly string[],
  value: string,
): void {
  setHtml(el, selectOptions(localeChoices(locales), value));
  el.value = value;
}
