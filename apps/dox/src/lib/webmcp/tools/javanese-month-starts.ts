/**
 * WebMCP tool for `/tools/javanese-month-starts/`: the twelve first days of a Javanese year and
 * what a typed start moves, read by the same `javaneseMonthStarts` the page draws from. Its
 * `calls` are the lines the page's calls frame prints for the month shown.
 */
import { printCalls } from "../../calendrical-text";
import { taken } from "../../crescent-announced-start";
import { loadCrescentLib } from "../../crescent-lib";
import { showJavaneseMonthStartsInput } from "../../dox-tool-schemas";
import { loadJavaneseLib } from "../../javanese-lib";
import { javaneseMonthStarts } from "../../javanese-month-starts";
import {
  filled,
  inputOf,
  permalinkOf,
  readArgs,
} from "../../javanese-month-starts-state";
import {
  agreementText,
  monthCalls,
  movesText,
  ruleLabel,
} from "../../javanese-month-starts-text";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { createSlicer } from "../../yield-to-main";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

const loadLibs = async () => ({
  ...(await loadJavaneseLib()),
  ...(await loadCrescentLib()),
});

export const def = definePageTool({
  page: "javanese-month-starts",
  name: "read_javanese_month_starts",
  title: "Javanese Month Starts",
  doxTool: "showJavaneseMonthStarts",
  returns:
    "rule (name of the Islamic rule), months (month code, asapon, aboge and islamic first days, empty where none, and why), agreement (words), typed (null, or month, announced day as typed, computed first day, accepted and reason), answer (what the typed start moves), moved (month code, year, new start or null, new length or null) and calls (behind the month picked)",
  calls: [
    "buildDateFromJavaneseCalendarYear",
    "convertDateToJavaneseCalendar",
    "convertDateToJavaneseWeton",
    "buildDateFromIslamicCrescentCalendarYear",
    "convertDateToIslamicCrescentCalendar",
    "diffDate",
    "addDate",
    "getToday",
    "isValidDate",
  ],
  input: showJavaneseMonthStartsInput,
  example: { preset: "typed-start" },
  async run(args, signal) {
    const lib = await loadLibFor(loadLibs, signal);
    const state = filled(lib, readArgs(args));
    const facts = await javaneseMonthStarts(
      lib,
      inputOf(state),
      signal,
      createSlicer(),
    );
    signal.throwIfAborted();
    /* `null` is an aborted reading, which the line above has thrown for. */
    const read = facts!;
    const verdict = read.typed?.verdict;
    const reason = verdict?.status === "refused" ? verdict.reason : "";
    const notes = [
      ...new Set(
        read.months.flatMap((m) =>
          m.sources.flatMap((s) => (s.reason ? [`No date: ${s.reason}.`] : [])),
        ),
      ),
      ...(reason ? [`The typed start is not accepted. ${reason}`] : []),
    ];
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        rule: ruleLabel(state.criterion),
        months: read.months.map((m) => ({
          month: m.code,
          asapon: m.sources[0]!.start,
          aboge: m.sources[1]!.start,
          islamic: m.sources[2]!.start,
          why: m.sources.map((s) => s.reason).filter(Boolean),
        })),
        agreement: agreementText(read),
        typed:
          read.typed === null
            ? null
            : {
                month: read.typed.month,
                announced: read.typed.date,
                computed:
                  read.months.find((m) => m.code === read.typed!.month)
                    ?.computed ?? "",
                accepted: taken(read.typed.verdict),
                reason,
              },
        answer: movesText(read),
        moved: read.moves,
        calls: printCalls(monthCalls(read, state.month)).split("\n"),
      }),
      notes,
      link: encodeWidgetPermalink("javanese-month-starts", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
