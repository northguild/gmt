/**
 * The next returns of a day that comes round, for a tool of any calendar: a finder repeated from
 * the day after each date it found. No cycle length is written and nothing is added to a date
 * except the one day that leaves a hit behind. No DOM.
 */
import type { DayLib } from "./day-lib";
import { printedCall } from "./call-probes";
import type { Call } from "./calendrical-text";

interface ReturnsOf {
  lib: { calendar: Pick<DayLib["calendar"], "addDate"> };
  /** The first date on or after `iso` that is a return, `""` where the library has none. */
  find: (iso: string) => { date: string; call: string };
  /** The date the first search starts from; `""` gives no date at all. */
  start: string;
  /** How many returns to give. */
  count: number;
  /** Takes each call as it is made, so a caller's own calls fall in between in order. */
  calls: Call[];
}

/**
 * Yields `count` dates in order, `""` from the first the library cannot give. The step past a
 * date is taken when the next one is asked for, after what the caller reads for this one.
 */
export function* returnsFrom({
  lib,
  find,
  start,
  count,
  calls,
}: ReturnsOf): Generator<string, void, void> {
  let search = start;
  for (let given = 1; given <= count; given += 1) {
    let date = "";
    if (search !== "") {
      const found = find(search);
      calls.push({ call: found.call, result: found.date });
      date = found.date;
    }
    yield date;
    if (given === count || date === "") {
      search = "";
      continue;
    }
    const by = { days: 1 };
    search = lib.calendar.addDate(date, by);
    calls.push(printedCall("addDate", [date, by], search));
  }
}
