/**
 * What the Printed Bangla Date Check shows: the printed date view bound to the three rules, and
 * the links on. Kit builders only; no library call.
 */
import { RULE_LABELS } from "~/data/bangla-calendar";
import { toolLinks, type SafeHtml } from "~/widgets/builders";
import {
  isoPlates,
  WIDEST_BANGLA_DATE,
} from "~/widgets/families/bangla/rule-plates";
import { banglaDateText, ruleRow, RULES } from "./bangla-reader";
import {
  LINE_SAMPLES,
  lineOf,
  type PrintedFacts as BanglaFacts,
} from "./printed-bangla-date-check";
import { dayOf, printedDateView } from "./printed-date-check-view";
import { encodeWidgetPermalink } from "./widget-permalink";

export const view = printedDateView({
  variants: RULES,
  labelOf: RULE_LABELS,
  rowOf: ruleRow,
  dateText: banglaDateText,
  widestDate: WIDEST_BANGLA_DATE,
  lineOf,
  lineSamples: LINE_SAMPLES,
  noun: "Rule",
  plates: isoPlates,
});

export const { lanesContent, platesOf } = view;

export function linksOf(facts: BanglaFacts | null): SafeHtml {
  const date = dayOf(facts);
  const state =
    facts === null || facts.answer.kind === "refused-text"
      ? undefined
      : facts.state;
  return toolLinks({
    label: "Open this day in another tool",
    links: [
      {
        text: "This day under all three rules",
        href:
          date === undefined
            ? undefined
            : encodeWidgetPermalink("bangla-rule-split", { date }),
      },
      {
        text: "This day in eight years",
        href:
          state &&
          encodeWidgetPermalink("bangla-anniversary-dates", {
            year: state.year,
            monthCode: state.monthCode,
            day: state.day,
          }),
      },
    ],
  });
}
