/**
 * Every source link on the Sunshine Protection Act page, by id: the one home for a source's
 * address and link text. A claim cites its source beside it; a claim that rests on law links a
 * heading of the research notes (`research`), and every other claim links its primary source. The
 * link text names the source, so it reads in a list of links.
 *
 * The text names no law, bill or legislature (`sunshine-protection-act-wording.test.ts`).
 */
import {
  NE_RELEASE_URL,
  NE_TAG,
  TBB_RELEASE_URL,
  TBB_TAG,
} from "../lib/boundary-releases";
import type { KeyPart } from "./clock-change-text";

export interface SourceLink {
  text: string;
  href: string;
}

const RESEARCH_BASE =
  "https://github.com/northguild/gmt/blob/main/context/domination/research/us-permanent-daylight-time";

/** A heading of a research file on `main`: `slug` is the heading's GitHub slug. */
const research = (
  file: "bodies" | "us-law" | "update-lag" | "update-copies",
  slug: string,
  text: string,
): SourceLink => ({ text, href: `${RESEARCH_BASE}/${file}.md#${slug}` });

const TZ = "https://data.iana.org/time-zones";

export const SOURCE = {
  tzLink: {
    text: "the IANA tz database’s tz-link notes",
    href: `${TZ}/tz-link.html`,
  },
  tzNews: {
    text: "the tz release notes for 2022f",
    href: `${TZ}/tzdb/NEWS`,
  },
  tzNorthamerica: {
    text: "the tz database’s northamerica file",
    href: `${TZ}/tzdb/northamerica`,
  },
  tzEurope: {
    text: "the tz database’s europe file",
    href: `${TZ}/tzdb/europe`,
  },
  tzNews2026b: {
    text: "the tz release notes for 2026b",
    href: `${TZ}/tzdb/NEWS`,
  },
  tzTheory: {
    text: "the tz database’s theory notes",
    href: `${TZ}/theory.html`,
  },
  tzNewsAll: {
    text: "the tz release notes",
    href: `${TZ}/tzdb/NEWS`,
  },
  tbb: {
    text: `timezone-boundary-builder ${TBB_TAG}`,
    href: TBB_RELEASE_URL,
  },
  naturalEarth: {
    text: `Natural Earth ${NE_TAG}`,
    href: NE_RELEASE_URL,
  },
  rfc5545: {
    text: "RFC 5545, 3.6.5",
    href: "https://www.rfc-editor.org/rfc/rfc5545#section-3.6.5",
  },
  cldr48: {
    text: "Unicode CLDR 48",
    href: "https://cldr.unicode.org/downloads/cldr-48",
  },
  srbr: {
    text: "the 2019 position paper in the Journal of Biological Rhythms",
    href: "https://doi.org/10.1177/0748730419854197",
  },
  review2026: {
    text: "the 2026 review in the European Journal of Epidemiology",
    href: "https://doi.org/10.1007/s10654-026-01372-8",
  },
  ecSummertime: {
    text: "the European Commission’s summertime page",
    href: "https://transport.ec.europa.eu/transport-themes/summertime_en",
  },
  esrsLetter: {
    text: "the joint letter on the European Sleep Research Society’s site",
    href: "https://esrs.eu/wp-content/uploads/2019/03/To_the_EU_Commission_on_DST.pdf",
  },
  esrsLetterArchive: {
    text: "its archive capture",
    href: "https://web.archive.org/web/20260905141144/https://esrs.eu/wp-content/uploads/2019/03/To_the_EU_Commission_on_DST.pdf",
  },
  aasm: {
    text: "the American Academy of Sleep Medicine’s position statement",
    href: "https://doi.org/10.5664/jcsm.8780",
  },
  crashStudy: {
    text: "the study of fatal crashes in Current Biology",
    href: "https://doi.org/10.1016/j.cub.2019.12.045",
  },
  euPosition: research(
    "bodies",
    "21-european-union-fact-8",
    "research notes on the EU position",
  ),
  lawNational: research(
    "us-law",
    "41-the-national-proposal-facts-15-16",
    "research notes on the national proposal",
  ),
  lawOther: research(
    "us-law",
    "411-the-other-national-proposals-of-the-119th-congress",
    "research notes on the other national proposals",
  ),
  lawStates: research(
    "us-law",
    "42-the-19-states-that-would-keep-daylight-time-if-federal-law-allowed-it-fact-14",
    "research notes on the 19 states",
  ),
  lawStandard: research(
    "us-law",
    "43-states-on-standard-time-all-year",
    "research notes on states on standard time all year",
  ),
  lawCalifornia: research(
    "us-law",
    "44-california-fact-17",
    "research notes on California",
  ),
  lagDecisions: research(
    "update-lag",
    "61-decisions-and-tz-releases",
    "research notes on decisions and tz releases",
  ),
  lagCopies: research(
    "update-copies",
    "62-the-copies-a-change-must-reach",
    "research notes on the copies a change must reach",
  ),
  icuTzData: {
    text: "the ICU guide to updating time zone data",
    href: "https://unicode-org.github.io/icu/userguide/datetime/timezone/",
  },
  javaTzUpdater: {
    text: "Oracle’s TZUpdater readme",
    href: "https://www.oracle.com/java/technologies/javase/tzupdater-readme.html",
  },
  windowsDst: {
    text: "Microsoft’s daylight saving time help and support",
    href: "https://learn.microsoft.com/en-us/troubleshoot/windows-client/system-management-components/daylight-saving-time-help-support",
  },
  debianTzdata: {
    text: "the Debian package tracker for tzdata",
    href: "https://tracker.debian.org/pkg/tzdata",
  },
} as const satisfies Record<string, SourceLink>;

/** The tz release a figure was computed from, as a source link. */
export const tzRelease = (version: string): SourceLink => ({
  text: `tz release ${version}`,
  href: `${TZ}/releases/tzdata${version}.tar.gz`,
});

/** A key of `SOURCE`: a map row names its source by it. */
export type SourceId = keyof typeof SOURCE;

/** A source as a link part of a key card or an info card. */
export const cite = (id: SourceId): KeyPart => ({
  link: SOURCE[id].text,
  href: SOURCE[id].href,
});

/**
 * The source of each Proposals class, in legend order. A map row's `source` is the entry of its
 * `position` (the proposals test holds them together).
 */
export const PROPOSAL_CLASS_SOURCE: Readonly<Record<string, SourceId>> = {
  "daylight-if-allowed": "lawStates",
  "daylight-conditional": "lawStates",
  "standard-proposed": "lawCalifornia",
  "standard-all-year": "lawStandard",
  "no-position": "lawStates",
};

/**
 * The Proposals map's sources: one link per legend class, in legend order, labelled with the
 * class's words (`words`), then the Navajo Nation's.
 */
export function proposalSources(
  words: Readonly<Record<string, string>>,
): KeyPart[] {
  const links: KeyPart[] = [
    ...Object.entries(PROPOSAL_CLASS_SOURCE).map(([kind, id]) => ({
      link: words[kind] ?? kind,
      href: SOURCE[id].href,
    })),
    { link: "Navajo Nation", href: SOURCE.tzNorthamerica.href },
  ];
  return links.flatMap((part, i) => (i > 0 ? [", ", part] : [part]));
}

/** The Today map's sources: the tz database, whose copy the Worker reads. */
export const TODAY_SOURCES: readonly KeyPart[] = [
  cite("tzLink"),
  ". The Worker computes the live state from the runtime’s copy of it.",
];
