/**
 * The Holiday Rule Builder's row fields that name a day: the month day with its "last day of the
 * month" choice, a fixed day in a computed calendar and a day of a repeating cycle. Markup only.
 */
import {
  COMPUTED_CALENDARS,
  COMPUTED_CYCLES,
  computedCalendar,
  type Choice,
} from "~/data/computed-rule-calendars";
import { PASARAN } from "~/data/javanese-names";
import { WEEKDAYS as PAWUKON_WEEKDAYS, WUKU } from "~/data/pawukon-names";
import {
  field,
  html,
  select,
  textInput,
  type SafeHtml,
} from "~/widgets/builders";
import { chips } from "~/widgets/primitives/chips/chips";
import { LAST_DAY, type RowState } from "./holiday-rule-builder";
import { weekdayShort } from "./holiday-widgets";

const WEEKDAY_CODES = ["1", "2", "3", "4", "5", "6", "7"] as const;

export const weekdayChoices = (): Choice[] =>
  WEEKDAY_CODES.map((d) => ({ value: d, label: weekdayShort(Number(d)) }));

/** A list of values as select options, with the selected one added when it is not listed. */
export function optionsOf(
  values: readonly string[],
  label: (v: string) => string,
  selected: string,
): Choice[] {
  const list = values.includes(selected) ? values : [...values, selected];
  return list.map((value) => ({ value, label: label(value) }));
}

/** The same for choices that already carry their labels. */
const listed = (choices: readonly Choice[], selected: string): Choice[] =>
  optionsOf(
    choices.map((c) => c.value),
    (v) => choices.find((c) => c.value === v)?.label ?? v,
    selected,
  );

/** A choice the reader has to make: it opens with nothing chosen. */
const unchosen = (choices: readonly Choice[], selected: string): Choice[] =>
  listed([{ value: "", label: "Choose one" }, ...choices], selected);

function selectField(
  id: string,
  label: string,
  value: string,
  options: readonly Choice[],
): SafeHtml {
  return field({
    id,
    label,
    control: ({ id: cid }) => select({ id: cid, value, options }),
  });
}

export function numberField(
  id: string,
  label: string,
  value: string,
): SafeHtml {
  return field({
    id,
    label,
    control: ({ id: cid }) =>
      textInput({
        id: cid,
        value,
        inputMode: "numeric",
        autocomplete: "off",
        spellcheck: false,
      }),
  });
}

/** The day of the month, typed, or the month's last day. Typing a day unticks the choice. */
export function dayFields(row: RowState, rowId: string): SafeHtml {
  const last = row.day === LAST_DAY;
  return html`${numberField(`${rowId}-day`, "Day", last ? "" : row.day)}<span
      id="${`${rowId}-last`}"
      >${chips({
        legend: "Month end",
        kind: "checkbox",
        name: `${rowId}-last-chip`,
        items: [
          { value: "last", label: "Last day of the month", checked: last },
        ],
      })}</span
    >`;
}

export function monthCodeField(row: RowState, rowId: string): SafeHtml {
  return field({
    id: `${rowId}-monthCode`,
    label: "Month code",
    control: ({ id }) =>
      textInput({
        id,
        value: row.monthCode,
        autocomplete: "off",
        spellcheck: false,
        placeholder: "M01",
      }),
  });
}

export function computedFixedFields(row: RowState, rowId: string): SafeHtml {
  const calendar = computedCalendar(row.calendar);
  const version = calendar?.version;
  return html`${selectField(
    `${rowId}-calendar`,
    "Calendar",
    row.calendar,
    listed(
      COMPUTED_CALENDARS.map((c) => ({ value: c.id, label: c.label })),
      row.calendar,
    ),
  )}${
    version === undefined
      ? ""
      : selectField(
          `${rowId}-version`,
          version.label,
          row.version,
          unchosen(version.choices, row.version),
        )
  }${monthCodeField(row, rowId)}${
    calendar?.fortnights === undefined
      ? ""
      : selectField(
          `${rowId}-fortnight`,
          "Half of the month",
          row.fortnight,
          unchosen(calendar.fortnights, row.fortnight),
        )
  }${dayFields(row, rowId)}`;
}

export function computedCycleFields(row: RowState, rowId: string): SafeHtml {
  const named = (names: typeof WUKU): Choice[] =>
    names.entries.map((e) => ({
      value: String(e.code),
      label: names.textOf(e.code),
    }));
  const pawukon = row.cycle === "balinese-pawukon";
  const weekdays = pawukon
    ? PAWUKON_WEEKDAYS.entries.map((e) => ({
        value: String(e.code),
        label: e.name,
      }))
    : weekdayChoices();
  return html`${selectField(
    `${rowId}-cycle`,
    "Cycle",
    row.cycle,
    Object.entries(COMPUTED_CYCLES).map(([value, c]) => ({
      value,
      label: c.label,
    })),
  )}${
    pawukon
      ? selectField(
          `${rowId}-wuku`,
          "Week (wuku)",
          row.wuku,
          listed(named(WUKU), row.wuku),
        )
      : ""
  }${selectField(
    `${rowId}-weekday`,
    "Weekday",
    row.weekday,
    listed(weekdays, row.weekday),
  )}${
    pawukon
      ? ""
      : selectField(
          `${rowId}-pasaran`,
          "Market day (pasaran)",
          row.pasaran,
          listed(named(PASARAN), row.pasaran),
        )
  }`;
}
