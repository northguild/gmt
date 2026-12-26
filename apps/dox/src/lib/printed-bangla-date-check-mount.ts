/**
 * The Printed Bangla Date Check: the printed date check's markup and mount, bound to the Bangla
 * calendar.
 */
import { MONTH_CHOICES } from "~/data/bangla-calendar";
import {
  CUSTOM_PRESET_ID,
  PRINTED_PRESETS,
} from "~/data/printed-bangla-date-check-presets";
import { isoPlates } from "~/widgets/families/bangla/rule-plates";
import { loadBanglaLib } from "./bangla-lib";
import { RULES } from "./bangla-reader";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  printedFacts,
  readArgs,
} from "./printed-bangla-date-check";
import { linksOf, view } from "./printed-bangla-date-check-view";
import { printedDateMount } from "./printed-date-check-mount";
import { printedDateTemplate } from "./printed-date-check-template";

export type { PrintedBanglaDateCheckArgs } from "./printed-bangla-date-check";

const markup = {
  widget: "printed-bangla-date-check",
  months: MONTH_CHOICES,
  plates: isoPlates,
  view,
  linksOf,
  callLines: 2 * RULES.length,
};

export const renderPrintedBanglaDateCheckTemplate = printedDateTemplate({
  ...markup,
  label: "Printed Bangla Date Check",
  yearLabel: "Bangla year",
  readingHeading: "2. The three rules",
  customId: CUSTOM_PRESET_ID,
  presets: PRINTED_PRESETS,
  readArgs,
  matchPreset,
});

export const mountPrintedBanglaDateCheck = printedDateMount({
  ...markup,
  load: loadBanglaLib,
  tool: {
    isSeeded,
    readArgs,
    permalinkOf,
    presetState,
    matchPreset,
    facts: printedFacts,
  },
});
