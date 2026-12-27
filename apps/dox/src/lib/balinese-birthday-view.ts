/**
 * What Balinese Birthday writes on screen: the line for the date read, the returns of the Pawukon
 * day, the calendar birthdays beside them and the sentence a screen reader hears.
 * `balinese-birthday-mount.ts` places it.
 *
 * The two kinds of birthday are told apart by their headings, by the shape of their marks and by
 * the rule under each row, not by colour alone. Every row is written whether or not it holds a
 * date, so nothing moves when the inputs change.
 */
import { html, type SafeHtml } from "~/widgets/builders";
import { unbrokenDates } from "~/widgets/builders/nobreak";
import { swatch, type SwatchOptions } from "~/widgets/builders/swatch";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/balinese-birthday.module.css";
import {
  BIRTHDAY_ROWS,
  RETURN_COUNT,
  type BirthdayFacts,
  type BirthdayState,
} from "./balinese-birthday";
import { NO_DATE } from "./calendrical-text";
import { dayText } from "./pawukon-reader";

const RETURNS_HEADING = "Your Pawukon day";
const BIRTHDAYS_HEADING = "Your calendar birthday";

/** What an unused calendar row says, so the room it holds is not a blank. */
const NO_FURTHER_BIRTHDAY =
  "No further calendar birthday before the last return";

/** A held line's space when it has no words. */
const BLANK = "\u00a0";

/** The line that says which date the day was read from. */
function readLine(facts: BirthdayFacts | null, state: BirthdayState): string {
  if (facts === null || facts.status === "refused") return BLANK;
  if (facts.status === "outside") {
    return `Read as ${NO_DATE}: the day before is outside the range`;
  }
  return `Read as ${facts.dateRead}${state.beforeSunrise ? ", the day before" : ""}`;
}

interface Row {
  weekday: string;
  date: string;
  note: string;
  state: "date" | "absent" | "signal" | "blank" | "unused";
}

const BLANK_ROW: Row = {
  weekday: BLANK,
  date: BLANK,
  note: BLANK,
  state: "blank",
};

function returnRows(facts: BirthdayFacts | null): Row[] {
  const rows = (row: Row): Row[] =>
    Array.from({ length: RETURN_COUNT }, () => row);
  if (facts === null || facts.status === "refused") return rows(BLANK_ROW);
  const absent: Row = { ...BLANK_ROW, date: NO_DATE, state: "absent" };
  if (facts.status === "outside") return rows(absent);
  if (facts.returns === null) {
    return rows({ ...BLANK_ROW, date: SIGNAL_TEXT, state: "signal" });
  }
  return facts.returns.map((r) =>
    r.date === ""
      ? absent
      : {
          weekday: r.weekday,
          date: r.date,
          note: r.since === null ? BLANK : `${r.since} days after your day`,
          state: "date",
        },
  );
}

function birthdayRows(facts: BirthdayFacts | null): Row[] {
  const held = facts?.birthdays ?? [];
  const read = held.length > 0;
  return Array.from({ length: BIRTHDAY_ROWS }, (_, i): Row => {
    const found = held[i];
    if (found === undefined) {
      return read
        ? { ...BLANK_ROW, note: NO_FURTHER_BIRTHDAY, state: "unused" }
        : BLANK_ROW;
    }
    return {
      weekday: found.weekday,
      date: found.date,
      note: found.day === null ? BLANK : `Pawukon day ${dayText(found.day)}`,
      state: "date",
    };
  });
}

function group(o: {
  id: string;
  kind: "pawukon" | "calendar";
  heading: string;
  mark: SwatchOptions;
  rows: readonly Row[];
}): SafeHtml {
  return html`<div class="${styles.group}" data-kind="${o.kind}">
    <h4 class="${styles.heading}" id="${o.id}">${swatch(o.mark)}<span>${o.heading}</span></h4>
    <ol class="${styles.list}" aria-labelledby="${o.id}">${o.rows.map(
      (row) =>
        html`<li class="${styles.item}" data-state="${row.state}">
          <span class="${styles.weekday}">${row.weekday}</span>
          <span class="${styles.date}">${row.date}</span>
          <span class="${styles.note}">${row.note}</span>
        </li>`,
    )}</ol>
  </div>`;
}

/** The two lists, for `facts` or blank before the library has read. */
export function birthdayLists(
  id: (name: string) => string,
  facts: BirthdayFacts | null,
): SafeHtml {
  return html`${group({
    id: id("pawukon-list"),
    kind: "pawukon",
    heading: RETURNS_HEADING,
    mark: { series: 1, shape: "disc" },
    rows: returnRows(facts),
  })}${group({
    id: id("calendar-list"),
    kind: "calendar",
    heading: BIRTHDAYS_HEADING,
    mark: { series: 2, shape: "frame" },
    rows: birthdayRows(facts),
  })}`;
}

/** The read line with its date unbroken. */
export const readLineHtml = (
  facts: BirthdayFacts | null,
  state: BirthdayState,
): SafeHtml => unbrokenDates(readLine(facts, state));

/** The sentence a screen reader hears for the day and the two kinds of birthday. */
export function sentenceOf(facts: BirthdayFacts, state: BirthdayState): string {
  if (facts.status === "refused") {
    return "NO SIGNAL, the library did not accept the birth date.";
  }
  if (facts.status === "outside" || facts.day === null) {
    return `${readLine(facts, state)}.`;
  }
  const returns =
    facts.returns === null
      ? "NO SIGNAL, the library did not accept the date to show returns from"
      : facts.returns.map((r) => r.date || NO_DATE).join(", ");
  const birthdays = facts.birthdays.map((b) => b.date).join(", ");
  return `${readLine(facts, state)}. ${dayText(facts.day)}. Next returns: ${returns}.${birthdays === "" ? "" : ` Calendar birthdays: ${birthdays}.`}`;
}
