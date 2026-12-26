/**
 * What Bangla Anniversary Dates shows: the anniversary view bound to the three rules, the status
 * sentence and the links on. Kit builders only; no library call.
 */
import { RULE_LABELS } from "~/data/bangla-calendar";
import { toolLinks, type SafeHtml } from "~/widgets/builders";
import { isoPlates } from "~/widgets/families/bangla/rule-plates";
import { anniversarySummary } from "./anniversary-dates";
import { anniversaryView, sharedDate } from "./anniversary-dates-view";
import type {
  AnniversaryState,
  LaterRow,
  YearsFacts,
} from "./bangla-anniversary-dates";
import { banglaDateText, isoLine, RULES } from "./bangla-reader";
import { NO_DATE } from "./calendrical-text";
import { encodeWidgetPermalink } from "./widget-permalink";

export const view = anniversaryView({
  plates: isoPlates,
  dateText: banglaDateText,
  isoLine,
  landingLine:
    "The Bangla date it lands on, and the duration from the first year's date.",
});

export const { platesOf, laterPlatesOf, landingOf } = view;

const perRule = (isos: readonly string[]): string =>
  RULES.map((rule, i) => `${RULE_LABELS[rule]} ${isos[i] || NO_DATE}`).join(
    ", ",
  );

/** The status sentence: the first year's dates and the later ones, rule by rule. */
export const summaryOf = anniversarySummary<readonly LaterRow[]>({
  day: banglaDateText,
  first: (read) => perRule(read.isos.map((list) => list[0]!)),
  later: (read) => perRule(read.map((row) => row.end)),
});

export function linksOf(
  state: AnniversaryState,
  facts: YearsFacts | null,
): SafeHtml {
  const date = sharedDate(facts);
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
        text: "Check a printed date",
        href: encodeWidgetPermalink("printed-bangla-date-check", {
          year: state.year,
          monthCode: state.monthCode,
          day: state.day,
        }),
      },
      {
        text: "A lunar day in other years",
        href: encodeWidgetPermalink("lunar-anniversary-dates", {}),
      },
    ],
  });
}
