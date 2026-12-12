/**
 * The Sunshine Protection Act page's figures that show calls: one name with two offsets, the
 * daylight-saving check and the calendar invitation. Each shows real gmt calls beside plates, so
 * they sit apart from the dated figures in `sunshine-protection-act-figures.ts`. Every number,
 * date and name comes from the facts; the wording is dated and tense-free, and it names no law.
 */
import type { ImplicationFigure } from "./clock-change-figure";
import {
  captionParts,
  dataSource,
  hoursWord,
  tzData,
} from "./clock-change-implication-text";
import type { ImplicationFacts } from "./sunshine-protection-act-implications";
import { longDate } from "./sunshine-protection-act-proposals";
import { cite, tzRelease } from "./sunshine-protection-act-sources";

const dateAndTime = (instant: string): string =>
  `${longDate(instant.slice(0, 10))} at ${instant.slice(11, 16)} UTC`;

const tzSource = (facts: ImplicationFacts) => dataSource(tzRelease(facts.tz));

export function namesFigure(facts: ImplicationFacts): ImplicationFigure {
  const { config, names } = facts;
  return {
    id: "sunshine-impl-names",
    heading: "One name, two offsets",
    takeaway: [
      { strong: "Read the offset, not the name." },
      ` At ${dateAndTime(config.pairInstant)}, two zones can share a region name and differ in offset.`,
    ],
    visuals: [
      {
        kind: "plates",
        label: "Name and offset of each zone",
        plates: names.map((name) => ({
          caption: name.zone,
          value: name.offset,
          lines: [name.long],
          series: 1,
        })),
      },
      {
        kind: "calls",
        label: "The calls behind the plates",
        calls: names.flatMap((name) => name.calls),
      },
    ],
    details: [
      {
        kind: "p",
        parts: [
          `tz models ${config.modelledChange.place}’s change as taking effect on ${longDate(config.modelledChange.date)}, a workaround for a limit in `,
          cite("cldr48"),
          " and the ICU release built on it (see ",
          cite("tzNews2026b"),
          ").",
        ],
      },
    ],
    sources: tzSource(facts),
    caption: captionParts(tzData(facts), [
      "convertUtcToZoned",
      "formatZonedToParts",
      "getTimeZoneOffset",
    ]),
  };
}

export function dstCheckFigure(facts: ImplicationFacts): ImplicationFigure {
  const { config, dst } = facts;
  const [before, between, after] = dst;
  if (!before || !between || !after)
    throw new Error("the daylight-saving check needs three years");
  const keepsSummerOffset =
    after.januaryOffset === after.julyOffset &&
    after.julyOffset === before.julyOffset;
  return {
    id: "sunshine-impl-dst-check",
    heading: "Daylight-saving checks",
    takeaway: [
      {
        strong: `hasDaylightSaving reads ${before.hasDaylightSaving} for ${before.year} and ${after.hasDaylightSaving} for ${after.year}.`,
      },
      ` The check compares a zone’s offset in January with its offset in July.`,
    ],
    visuals: [
      {
        kind: "calls",
        label: `${config.pair[0]}, ${before.year} and ${after.year}`,
        calls: [
          before.calls[0],
          after.calls[0],
          after.calls[1],
          after.calls[2],
        ].flatMap((call) => (call ? [call] : [])),
      },
    ],
    details: [
      {
        kind: "p",
        parts: [
          keepsSummerOffset
            ? `So the zone keeps its ${before.year} summer offset, ${before.julyOffset}, all year in ${after.year}. Code that asks only whether a zone changes its clocks gets a different answer than it did in ${before.year}.`
            : `In ${after.year} the zone’s offsets are not a single copy of its ${before.year} summer offset, so this check has no all-year summer offset to show.`,
          ...(between.hasDaylightSaving
            ? []
            : [
                ` The comparison skips ${between.year}: tz already reads ${between.year} as ${between.hasDaylightSaving}, because that year’s change went forward and was never undone.`,
              ]),
        ],
      },
    ],
    sources: tzSource(facts),
    caption: captionParts(tzData(facts), [
      "hasDaylightSaving",
      "isInDaylightSaving",
      "getTimeZoneOffset",
    ]),
  };
}

export function inviteFigure(facts: ImplicationFacts): ImplicationFigure {
  const { config, invite } = facts;
  const time = (local: string): string => local.slice(11, 16);
  return {
    id: "sunshine-impl-invite",
    heading: "Calendar invitations",
    takeaway: [
      {
        strong:
          invite.shiftMinutes === 0
            ? "The embedded offset and the runtime agree."
            : `The embedded offset and the runtime differ by ${hoursWord(invite.shiftMinutes)}.`,
      },
      ` A meeting at ${dateAndTime(config.invite.utc)} reads ${time(invite.embeddedLocal)} by its own offset and ${time(invite.runtimeLocal)} in ${config.invite.zone}.`,
    ],
    visuals: [
      {
        kind: "plates",
        label: "The same meeting, read two ways",
        plates: [
          {
            caption: "Sent with",
            value: time(invite.embeddedLocal),
            lines: [config.invite.offset],
            series: 1,
          },
          {
            caption: "Shown in",
            value: time(invite.runtimeLocal),
            lines: [config.invite.zone],
            series: 1,
          },
        ],
      },
      {
        kind: "calls",
        label: "The calls behind the plates",
        calls: invite.calls,
      },
    ],
    details: [
      {
        kind: "p",
        parts: [
          "A calendar invitation can carry its own offset rules (see ",
          cite("rfc5545"),
          "). The two readings differ when the invitation’s rules and the runtime’s rules no longer agree.",
        ],
      },
    ],
    sources: tzSource(facts),
    caption: captionParts(tzData(facts), [
      "convertUtcToZoned",
      "getTimeZoneOffset",
    ]),
  };
}
