/**
 * Recent clock-rule changes and how fast each reached a tz release: the cited dates behind the
 * "update lag" figure of a checker's page. Every date is a historical fact
 * with its source in the research notes (`research`), so none ages. No count of days is stored:
 * `updateLag` in `lib/clock-change-implications.ts` computes them from these dates.
 *
 * Shared by the checkers; nothing here names a page. A change whose government text could not be
 * opened has no row.
 */
import {
  SOURCE,
  type SourceId,
  type SourceLink,
} from "./sunshine-protection-act-sources";

export interface TzUpdateLagRow {
  /** The place, as the research row words it. */
  place: string;
  /** The zone tz changed, from the tz files. */
  zone: string;
  /** The day the government published the decision (`YYYY-MM-DD`). */
  decided: string;
  /** The tz release that models it. */
  release: string;
  /** The release's calendar day, in the NEWS header's own offset. */
  released: string;
  /** The first local day clocks differ from what the old rules predicted. */
  clocksDiffer: string;
  /** The day the change took effect, only when tz models it on another day. */
  tookEffect?: string;
  /** The zone changes its clocks again in the year after `clocksDiffer`. */
  reintroducesChanges?: true;
  research: SourceLink;
}

const RESEARCH: SourceId = "lagDecisions";
const research = SOURCE[RESEARCH];

export const TZ_UPDATE_LAG: readonly TzUpdateLagRow[] = [
  {
    place: "Mexico: Chihuahua",
    zone: "America/Chihuahua",
    decided: "2022-10-28",
    release: "2022f",
    released: "2022-10-28",
    clocksDiffer: "2022-10-30",
    research,
  },
  {
    place: "Mexico: most of the country",
    zone: "America/Mexico_City",
    decided: "2022-10-28",
    release: "2022f",
    released: "2022-10-28",
    clocksDiffer: "2023-04-02",
    research,
  },
  {
    place: "Mexico: Chihuahua border strip",
    zone: "America/Ciudad_Juarez",
    decided: "2022-11-29",
    release: "2022g",
    released: "2022-11-29",
    clocksDiffer: "2022-11-30",
    reintroducesChanges: true,
    research,
  },
  {
    place: "Kazakhstan",
    zone: "Asia/Almaty",
    decided: "2024-01-19",
    release: "2024a",
    released: "2024-02-01",
    clocksDiffer: "2024-03-01",
    research,
  },
  {
    place: "Paraguay",
    zone: "America/Asuncion",
    decided: "2024-10-14",
    release: "2025a",
    released: "2025-01-15",
    clocksDiffer: "2025-03-23",
    research,
  },
  {
    place: "Chile: Aysén Region",
    zone: "America/Coyhaique",
    decided: "2025-03-20",
    release: "2025b",
    released: "2025-03-22",
    clocksDiffer: "2025-04-06",
    research,
  },
  {
    place: "British Columbia",
    zone: "America/Vancouver",
    decided: "2026-03-02",
    release: "2026b",
    released: "2026-04-22",
    clocksDiffer: "2026-11-01",
    tookEffect: "2026-03-09",
    research,
  },
  {
    place: "Alberta",
    zone: "America/Edmonton",
    decided: "2026-06-18",
    release: "2026c",
    released: "2026-07-08",
    clocksDiffer: "2026-11-01",
    tookEffect: "2026-06-18",
    research,
  },
  {
    place: "Morocco",
    zone: "Africa/Casablanca",
    decided: "2026-06-29",
    release: "2026c",
    released: "2026-07-08",
    clocksDiffer: "2026-09-20",
    research,
  },
  {
    place: "Northwest Territories",
    zone: "America/Inuvik",
    decided: "2026-08-21",
    release: "2026d",
    released: "2026-09-11",
    clocksDiffer: "2026-11-01",
    tookEffect: "2026-08-21",
    research,
  },
  {
    place: "Manitoba",
    zone: "America/Winnipeg",
    decided: "2026-09-17",
    release: "2026e",
    released: "2026-09-29",
    clocksDiffer: "2026-11-01",
    tookEffect: "2026-10-31",
    research,
  },
];
