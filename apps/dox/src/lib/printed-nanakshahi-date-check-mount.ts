/**
 * The Printed Nanakshahi Date Check: the printed date check's markup and mount, bound to the
 * Nanakshahi calendar of 2003.
 */
import { MONTH_CHOICES } from "~/data/nanakshahi-calendar";
import {
  CUSTOM_PRESET_ID,
  PRINTED_PRESETS,
} from "~/data/printed-nanakshahi-date-check-presets";
import { toolLinks, type SafeHtml } from "~/widgets/builders";
import {
  datePlates,
  WIDEST_NANAKSHAHI_DATE,
} from "~/widgets/families/nanakshahi/date-plates";
import { loadNanakshahiLib } from "./nanakshahi-lib";
import {
  nanakshahiDateText,
  VARIANT_LABELS,
  variantRow,
  VARIANTS,
} from "./nanakshahi-reader";
import { printedDateMount } from "./printed-date-check-mount";
import { printedDateTemplate } from "./printed-date-check-template";
import { dayOf, printedDateView } from "./printed-date-check-view";
import { encodeWidgetPermalink } from "./widget-permalink";
import {
  isSeeded,
  LINE_SAMPLES,
  lineOf,
  matchPreset,
  permalinkOf,
  presetState,
  printedFacts,
  readArgs,
  type PrintedFacts,
} from "./printed-nanakshahi-date-check";

export type { PrintedNanakshahiDateCheckArgs } from "./printed-nanakshahi-date-check";

function linksOf(facts: PrintedFacts | null): SafeHtml {
  const date = dayOf(facts);
  const state =
    facts === null || facts.answer.kind === "refused-text"
      ? undefined
      : facts.state;
  return toolLinks({
    label: "Open this day in another tool",
    links: [
      {
        text: "This day in every calendar",
        href:
          date === undefined
            ? undefined
            : encodeWidgetPermalink("calendrical-converter", { date }),
      },
      {
        text: "This day in other years",
        href:
          state &&
          encodeWidgetPermalink("nanakshahi-dates-across-years", {
            year: state.year,
            monthCode: state.monthCode,
            day: state.day,
          }),
      },
      // Its own tool, opened on its own first pair: these values are not a Bangla date.
      {
        text: "Check a Bangla printed date",
        href: encodeWidgetPermalink("printed-bangla-date-check", {}),
      },
    ],
  });
}

const markup = {
  widget: "printed-nanakshahi-date-check",
  months: MONTH_CHOICES,
  plates: datePlates,
  view: printedDateView({
    variants: VARIANTS,
    labelOf: VARIANT_LABELS,
    rowOf: variantRow,
    dateText: nanakshahiDateText,
    widestDate: WIDEST_NANAKSHAHI_DATE,
    lineOf,
    lineSamples: LINE_SAMPLES,
    noun: "Calendar",
    plates: datePlates,
  }),
  linksOf,
  callLines: 2,
};

export const renderPrintedNanakshahiDateCheckTemplate = printedDateTemplate({
  ...markup,
  label: "Printed Nanakshahi Date Check",
  yearLabel: "Nanakshahi year",
  readingHeading: "2. What the calendar gives",
  customId: CUSTOM_PRESET_ID,
  presets: PRINTED_PRESETS,
  readArgs,
  matchPreset,
});

export const mountPrintedNanakshahiDateCheck = printedDateMount({
  ...markup,
  load: loadNanakshahiLib,
  tool: {
    isSeeded,
    readArgs,
    permalinkOf,
    presetState,
    matchPreset,
    facts: printedFacts,
  },
});
