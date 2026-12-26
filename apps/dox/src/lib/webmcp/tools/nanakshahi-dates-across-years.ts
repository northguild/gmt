/**
 * WebMCP tool for `/tools/nanakshahi-dates-across-years/`: a Nanakshahi month and day in eight
 * years, read by the same `yearsFacts` the page's redraw calls.
 */
import { showNanakshahiDatesAcrossYearsInput } from "../../dox-tool-schemas";
import {
  permalinkOf,
  readArgs,
  yearsFacts,
} from "../../nanakshahi-dates-across-years";
import { loadNanakshahiLib } from "../../nanakshahi-lib";
import { anniversaryRun } from "../anniversary-dates-tool";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "nanakshahi-dates-across-years",
  name: "list_nanakshahi_dates_across_years",
  title: "Nanakshahi Dates Across Years",
  doxTool: "showNanakshahiDatesAcrossYears",
  returns:
    'years (eight Nanakshahi years from the one given), isoDates (their ISO dates in the calendar of 2003, "" where there is no such day that year) and weekdays (beside each date); null when the year or the day is not a whole number',
  calls: ["buildDateFromNanakshahiCalendarYear", "formatDate"],
  input: showNanakshahiDatesAcrossYearsInput,
  example: { year: 558, monthCode: "M01", day: 1 },
  run: anniversaryRun({
    page: "nanakshahi-dates-across-years",
    load: loadNanakshahiLib,
    readArgs,
    facts: yearsFacts,
    permalinkOf,
    result: (facts) => ({
      years: facts.years,
      isoDates: facts.isos[0]!,
      weekdays: facts.weekdays[0]!,
    }),
  }),
});

export default toModelContextTool(def);
