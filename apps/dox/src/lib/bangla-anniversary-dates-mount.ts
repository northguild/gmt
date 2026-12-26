/**
 * Bangla Anniversary Dates: the anniversary family's markup and mount, bound to the Bangla
 * calendar. `-lanes.ts` writes its chart.
 */
import { MONTH_CHOICES } from "~/data/bangla-calendar";
import {
  ANNIVERSARY_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/bangla-anniversary-dates-presets";
import { html } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { banglaPlates, isoPlates } from "~/widgets/families/bangla/rule-plates";
import {
  lanesPager,
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { anniversaryMount } from "./anniversary-dates-mount";
import {
  anniversaryTemplate,
  yearBoundsAround,
} from "./anniversary-dates-template";
import {
  isSeeded,
  laterFacts,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  yearsFacts,
} from "./bangla-anniversary-dates";
import { KEY_ITEMS, lanesContent } from "./bangla-anniversary-dates-lanes";
import { linksOf, summaryOf, view } from "./bangla-anniversary-dates-view";
import { loadBanglaLib } from "./bangla-lib";
import { RULES } from "./bangla-reader";

export type { BanglaAnniversaryDatesArgs } from "./bangla-anniversary-dates";

const markup = {
  widget: "bangla-anniversary-dates",
  months: MONTH_CHOICES,
  plates: isoPlates,
  datePlates: banglaPlates,
  /* Bangla 1430 began in 2023. */
  yearBounds: yearBoundsAround(1430),
  callLines: 3 * RULES.length,
};

export const renderBanglaAnniversaryDatesTemplate = anniversaryTemplate({
  ...markup,
  label: "Bangla Anniversary Dates",
  yearLabel: "First Bangla year",
  customId: CUSTOM_PRESET_ID,
  presets: ANNIVERSARY_PRESETS,
  readArgs,
  matchPreset,
  view,
  note: "A leap day moves to the last day of the month in a year without it, so less than a whole year has passed.",
  chart: {
    html: (id) =>
      lanesPager({ id: id("lanes"), label: "Rule", ...lanesContent(null) }),
    key: html`${chartKey(KEY_ITEMS)}`,
  },
  linksOf,
});

export const mountBanglaAnniversaryDates = anniversaryMount({
  ...markup,
  load: loadBanglaLib,
  tool: {
    isSeeded,
    readArgs,
    permalinkOf,
    presetState,
    matchPreset,
    yearsFacts,
    laterFacts,
  },
  view,
  summaryOf,
  linksOf,
  chart: {
    paint: (el, facts) => paintLanesPager(el, lanesContent(facts)),
    wire: wireLanesPager,
  },
});
