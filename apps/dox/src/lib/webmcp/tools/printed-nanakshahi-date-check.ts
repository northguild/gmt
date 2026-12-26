/**
 * WebMCP tool for `/tools/printed-nanakshahi-date-check/`: a printed Nanakshahi date read by the
 * same `printedFacts` the page's redraw calls.
 */
import { showPrintedNanakshahiDateCheckInput } from "../../dox-tool-schemas";
import { loadNanakshahiLib } from "../../nanakshahi-lib";
import {
  permalinkOf,
  printedFacts,
  readArgs,
} from "../../printed-nanakshahi-date-check";
import { definePageTool, toModelContextTool } from "../page-tool";
import { printedDateRun } from "../printed-date-tool";

export const def = definePageTool({
  page: "printed-nanakshahi-date-check",
  name: "check_printed_nanakshahi_date",
  title: "Printed Nanakshahi Date Check",
  doxTool: "showPrintedNanakshahiDateCheck",
  returns:
    'isoDate (the ISO date the Nanakshahi calendar of 2003 gives the date, "" where it has no such day) and matching (whether that is the ISO date printed beside it; null when none was given or nothing could be compared)',
  calls: [
    "buildDateFromNanakshahiCalendarYear",
    "convertDateToNanakshahiCalendar",
    "addDate",
    "diffDate",
    "formatDate",
    "isBeforeDate",
  ],
  input: showPrintedNanakshahiDateCheckInput,
  example: { year: 555, monthCode: "M12", day: 31, date: "2024-03-13" },
  run: printedDateRun({
    page: "printed-nanakshahi-date-check",
    load: loadNanakshahiLib,
    readArgs,
    facts: printedFacts,
    permalinkOf,
    result: ({ isos, answer }) => ({
      isoDate: isos[0]!,
      matching: answer.kind === "pair" ? answer.rules.length > 0 : null,
    }),
    noDay: "The Nanakshahi calendar of 2003 has no such day.",
    refusedDate: "The library gives no Nanakshahi date for the ISO text.",
  }),
});

export default toModelContextTool(def);
