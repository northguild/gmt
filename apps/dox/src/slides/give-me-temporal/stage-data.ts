/**
 * Deck 0's stage data (`lib/slides/stage-data.ts`): the zones the planet camera centres on, its lapses and the wall's images the readiness check fetches.
 */
import { zoneMatrixSummary } from "~/data/zone-matrix";
import type { DeckStageData } from "~/lib/slides/stage-data";
import { LAPSES } from "./lapses";

export const STAGE: DeckStageData = {
  points: {},
  // The zones GMT's CI runs in, so the Earth the deck turns and the zones slide 5 counts in are
  // one list.
  planetZones: zoneMatrixSummary.zones,
  lapses: LAPSES,
  assetRows: [
    {
      id: "wall",
      label: "Wall images",
      selector: "[data-wall-pane] img",
      attribute: "src",
      none: "No wall images listed",
    },
  ],
};
