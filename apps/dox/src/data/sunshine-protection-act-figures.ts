/**
 * The Sunshine Protection Act page's figures, in the two sections of the page. The general section
 * (`generalFigures`) holds the research table, the state-by-state split and the tz lag, which
 * live beside their own data. The software section (`softwareFigures`) holds six: zones, winter, names, daylight-saving
 * check, past dates and invitations; the three with calls are in
 * `sunshine-protection-act-call-figures.ts`. Every number, date and name comes from the facts;
 * the wording is dated and tense-free, and it names no law.
 */
import { formatDate } from "@northguild/gmt/plain/format";
import { regionName } from "../lib/clock-change-implications";
import type { BarRow, ImplicationFigure } from "./clock-change-figure";
import { plural } from "~/lib/plural";
import {
  captionParts,
  dataSource,
  joinWords,
  tzData,
} from "./clock-change-implication-text";
import type { ImplicationFacts } from "./sunshine-protection-act-implications";
import {
  dstCheckFigure,
  inviteFigure,
  namesFigure,
} from "./sunshine-protection-act-call-figures";
import { lagFigure } from "./sunshine-protection-act-lag";
import { longDate } from "./sunshine-protection-act-proposals";
import { tzRelease } from "./sunshine-protection-act-sources";
import { splitFigure } from "./sunshine-protection-act-split";
import { researchFigure } from "./sunshine-protection-act-studies";

/** How many countries get their own bar before the rest fold into one. */
const NAMED_COUNTRIES = 3;

const shortDate = (date: string): string =>
  formatDate(date, "en-GB", { day: "numeric", month: "short" });

const tzSource = (facts: ImplicationFacts) => dataSource(tzRelease(facts.tz));

function zonesFigure(facts: ImplicationFacts): ImplicationFigure {
  const { config, zones, year } = facts;
  const groups = new Map<string, number>();
  for (const { region } of zones.matching)
    groups.set(region, (groups.get(region) ?? 0) + 1);
  const ordered = [...groups.entries()].sort(
    ([a, na], [b, nb]) =>
      Number(b === config.homeRegion) - Number(a === config.homeRegion) ||
      nb - na ||
      regionName(a).localeCompare(regionName(b)),
  );
  const named: BarRow[] = ordered
    .slice(0, NAMED_COUNTRIES)
    .map(([region, value]) => ({ label: regionName(region), value }));
  const rest = ordered.slice(NAMED_COUNTRIES);
  const rows: BarRow[] =
    rest.length === 0
      ? named
      : [
          ...named,
          {
            label: `${plural(rest.length, "other country", "other countries")}`,
            value: rest.reduce((sum, [, n]) => sum + n, 0),
          },
        ];
  return {
    id: "sunshine-impl-zones",
    heading: "Zones that change on both dates",
    takeaway: [
      {
        strong: `${zones.matching.length} of ${zones.total} zones change on both ${config.datesLabel} dates in ${year}.`,
      },
      ` The dates are ${joinWords(zones.dates.map(longDate))}.`,
    ],
    visuals: [{ kind: "bars", label: "Zones by country", unit: "zones", rows }],
    details: [
      {
        kind: "p",
        parts: [
          "A zone outside the region keeps changing on these dates unless its own rules change. For the Canadian zones that stopped changing, see the ",
          { link: config.neighbour.text, href: config.neighbour.href },
          ".",
        ],
      },
    ],
    sources: tzSource(facts),
    caption: captionParts(tzData(facts), [
      "getTimeZones",
      "getDstTransitions",
      "convertUtcToZoned",
    ]),
  };
}

function winterFigure(facts: ImplicationFacts): ImplicationFigure {
  const { winter, year, config } = facts;
  const base = {
    id: "sunshine-impl-winter",
    heading: "Days an old-rule instant shows wrong",
    sources: tzSource(facts),
    caption: captionParts(tzData(facts), [
      "getDstTransitions",
      "diffDate",
      "getDaysInYear",
    ]),
  };
  if (winter === null)
    return {
      ...base,
      takeaway: [
        `tz lists no clock change for `,
        { code: config.referenceZone },
        ` in both ${year} and ${year + 1}, so there is no winter stretch to measure.`,
      ],
      visuals: [],
      details: [],
    };
  const share = winter.days / winter.yearDays;
  return {
    ...base,
    takeaway: [
      {
        strong: `${plural(winter.days, "day")} on standard time, ${Math.round((winter.days / winter.daysInYear) * 100)}% of ${year}.`,
      },
      ` A zone that kept its summer offset through that stretch would read an hour wrong in any software that still follows the old rules.`,
    ],
    visuals: [
      {
        kind: "lanes",
        label: "From the last change of the year to a year later",
        rows: [
          {
            label: config.referenceZone,
            marks: [
              {
                at: 0,
                span: share,
                series: 1,
                pattern: "hatch",
                label: `Standard time from ${longDate(winter.from)} to ${longDate(winter.to)}: ${plural(winter.days, "day")}`,
              },
              {
                at: share,
                span: 1 - share,
                series: 2,
                pattern: "outline",
                label: `Summer time from ${longDate(winter.to)} to ${longDate(winter.yearEnd)}`,
              },
            ],
          },
        ],
        key: [
          { series: 1, pattern: "hatch", words: "Standard time" },
          { series: 2, pattern: "outline", words: "Summer time" },
        ],
        ticks: [
          { at: 0, label: shortDate(winter.from) },
          { at: share, label: shortDate(winter.to) },
          { at: 1, label: shortDate(winter.yearEnd) },
        ],
      },
    ],
    details: [
      {
        kind: "p",
        parts: [
          `Standard time runs from ${longDate(winter.from)} to ${longDate(winter.to)}, in tz ${facts.tz}.`,
        ],
      },
    ],
  };
}

const MONTHS = [0, 3, 6, 9].map((month) => month);

function pastFigure(facts: ImplicationFacts): ImplicationFigure {
  const { config, past } = facts;
  const first = past[0];
  const reference = first?.daysInYear ?? 365;
  return {
    id: "sunshine-impl-past",
    heading: "Past dates keep the old rules",
    takeaway: [
      {
        strong: "tz keeps the rules of every past year.",
      },
      ` Parsing dates from before the change still has to resolve the skipped and repeated hours.`,
    ],
    visuals: [
      {
        kind: "lanes",
        label: `Clock changes of ${config.pair[0]}`,
        rows: past.map(({ year, daysInYear, transitions }) => ({
          label: String(year),
          marks:
            transitions.length === 0
              ? [
                  {
                    at: 0,
                    span: 1,
                    series: 2,
                    pattern: "dotted",
                    label: `${year}: no changes`,
                  },
                ]
              : transitions.map((t) => ({
                  at: t.day / daysInYear,
                  series: 1,
                  label: `${year}: ${longDate(t.date)}, ${t.offsetBefore} to ${t.offsetAfter}`,
                })),
        })),
        key: [
          { series: 1, words: "A clock change" },
          { series: 2, pattern: "dotted", words: "No clock change that year" },
        ],
        ticks: MONTHS.map((month) => ({
          at: (month * (reference / 12)) / reference,
          label: formatDate(
            `2001-${String(month + 1).padStart(2, "0")}-01`,
            "en-GB",
            {
              month: "short",
            },
          ),
        })),
      },
    ],
    details: [],
    sources: tzSource(facts),
    caption: captionParts(tzData(facts), ["getDstTransitions"]),
  };
}

/** The general section's figures: who the proposals split, and how fast a change reaches tz. */
export function generalFigures(facts: ImplicationFacts): ImplicationFigure[] {
  return [
    researchFigure(),
    splitFigure(facts.split),
    lagFigure(facts.lag, facts),
  ];
}

/** The software section's figures, in the order of its outline. */
export function softwareFigures(facts: ImplicationFacts): ImplicationFigure[] {
  return [
    zonesFigure(facts),
    winterFigure(facts),
    namesFigure(facts),
    dstCheckFigure(facts),
    pastFigure(facts),
    inviteFigure(facts),
  ];
}
