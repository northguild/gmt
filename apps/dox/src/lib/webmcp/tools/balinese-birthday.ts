/**
 * WebMCP tool for `/tools/balinese-birthday/`: the Pawukon day of a birth, its next returns and the
 * calendar birthdays in the same stretch, read by the same `balineseBirthday` the page's redraw
 * calls. Its `calls` are the lines the page's calls frame prints for the dates it was given.
 */
import { WEEKDAYS, WUKU } from "~/data/pawukon-names";
import {
  balineseBirthday,
  callText,
  permalinkOf,
  readArgs,
} from "../../balinese-birthday";
import { showBalineseBirthdayInput } from "../../dox-tool-schemas";
import { loadPawukonLib } from "../../pawukon-lib";
import { dayText } from "../../pawukon-reader";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "balinese-birthday",
  name: "find_balinese_birthday",
  title: "Balinese Birthday",
  doxTool: "showBalineseBirthday",
  returns:
    "dateRead (the date whose Pawukon day is the birthday), day (wuku, weekday and day of the cycle), returns (the next four dates of that day each with the days after the day read, null for a 'from' date the library refuses), calendarBirthdays (each with its own Pawukon day) and calls",
  calls: [
    "isValidDate",
    "subtractDate",
    "convertDateToBalinesePawukon",
    "addDate",
    "isAfterDate",
    "isBeforeDate",
    "buildDateFromBalinesePawukonOnOrAfter",
    "diffDate",
    "parseMonthDayFromDate",
    "monthDayToDate",
    "formatDate",
    "getToday",
  ],
  input: showBalineseBirthdayInput,
  example: { preset: "galungan-2026" },
  async run(args, signal) {
    const lib = await loadLibFor(loadPawukonLib, signal);
    const today = readersDate();
    const state = readArgs(args, today);
    const facts = balineseBirthday(lib, state, today);
    const { day } = facts;
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        dateRead: facts.dateRead,
        day:
          day === null
            ? null
            : {
                text: dayText(day),
                wuku: WUKU.nameOf(day.wuku),
                weekday: WEEKDAYS.nameOf(day.dayOfWeek),
                dayOfCycle: day.day,
              },
        returns: facts.returns,
        calendarBirthdays: facts.birthdays.map((b) => ({
          date: b.date,
          weekday: b.weekday,
          pawukonDay: b.day === null ? "" : dayText(b.day),
        })),
        calls: callText(facts).split("\n"),
      }),
      notes: [
        "Sunrise is not worked out: set beforeSunrise for a birth before it.",
        ...(facts.status === "refused"
          ? ["The birth date is not one the library reads."]
          : []),
      ],
      link: encodeWidgetPermalink("balinese-birthday", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
