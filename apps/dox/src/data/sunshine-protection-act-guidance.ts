/**
 * The Sunshine Protection Act page's guidance: how disruptive it would be if clocks stopped
 * changing, from the evidence in `context/domination/research/us-permanent-daylight-time.md`.
 * Two sets of cards for two readers. `US_GENERAL` is for anyone, in plain words with no code.
 * `US_SOFTWARE` is for people who write software that stores or shows times. The shapes are in
 * `clock-change-text.ts`; `keyPoints` renders each set under its heading.
 *
 * The text is dated and tense-free about the national proposal ("As of 13 November 2026") and
 * names no law, bill or legislature. Scientific societies are named: they are sources, not
 * lawmaking bodies. Every claim is worded as its source found or recorded it, and links that
 * source beside it (`cite`, from `sunshine-protection-act-sources.ts`). The card about neighbouring states counts the rows in `STATES` that carry
 * `waitsOn` field.
 */
import { withBase } from "../lib/site";
import stateNames from "../lib/us-state-names.json";
import type { KeyCard } from "./clock-change-text";
import { STATES } from "./sunshine-protection-act-proposals";
import { cite } from "./sunshine-protection-act-sources";
import { healthStances } from "./sunshine-protection-act-studies";
import { triedBeforeBlocks } from "./sunshine-protection-act-tried";

export const GENERAL_HEADING = "If the clocks stop changing";
export const SOFTWARE_HEADING = "What it changes for software";

const NUMBER_WORDS = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
];

/** The names of the states whose law waits on other states, in `STATES` order. */
const tiedNames = (): string[] =>
  STATES.flatMap((row) =>
    row.kind === "adopted" &&
    row.position === "daylight-if-allowed" &&
    row.waitsOn !== null
      ? [(stateNames as Record<string, string>)[row.postal] ?? row.postal]
      : [],
  );

/** "Delaware, Oregon and Idaho". */
const joinNames = (names: readonly string[]): string =>
  names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

const tied = tiedNames();
const TIED_SENTENCE = `${NUMBER_WORDS[tied.length] ?? String(tied.length)} ${tied.length === 1 ? "state ties its switch" : "states tie their switch"} to other states: ${joinNames(tied)}.`;

// `/check/` has no page of its own, so a bare string under it reads as a public file in the bundle
// scan: these two are put under the base here. `withBase` leaves a based path as it is.
const CANADA_HREF = withBase("/check/canada-2026-clock-change/");
const MOROCCO_HREF = withBase("/check/morocco-2026-clock-change/");
const AUDIT_HREF = "/tools/stored-time-audit/";
const CLASSIFY_HREF = "/reference/zoned/classify/classifyStoredZoned/";
const MINIMUMS_HREF = "/check/canada-2026-clock-change/#canada-minimums-title";
const CONVERT_HREF = "/reference/zoned/convert/convertPlainDateTimeToZoned/";

/** The cards for everyone: neighbours, the research and the history. No code. */
export const US_GENERAL: readonly KeyCard[] = [
  {
    id: "sunshine-neighbours",
    heading: "Neighbours follow, or do not",
    blocks: [
      {
        kind: "p",
        parts: [
          "According to ",
          cite("tzNews"),
          ", Mexican areas near the border continue to follow US daylight time rules. A US change would leave them changing alone unless they follow.",
        ],
      },
      {
        kind: "p",
        parts: [TIED_SENTENCE, " See ", cite("lawStates"), "."],
      },
      {
        kind: "p",
        parts: [
          "A state that was already on standard time all year before the day the proposal becomes law could keep its time (see ",
          cite("lawStandard"),
          "). Arizona’s offset from its neighbours would then stay the same all year, as ",
          cite("tzNorthamerica"),
          " records it.",
        ],
      },
    ],
  },
  {
    id: "sunshine-health",
    heading: "What sleep and safety research says",
    blocks: [{ kind: "visual", visual: healthStances() }],
  },
  {
    id: "sunshine-history",
    heading: "It has been tried before",
    blocks: triedBeforeBlocks(),
  },
];

/** The cards for people who write software that stores or shows times. */
export const US_SOFTWARE: readonly KeyCard[] = [
  {
    id: "sunshine-notice",
    heading: "Devices learn about a change from a tz release",
    blocks: [
      {
        kind: "p",
        parts: [
          "Phones, servers and browsers read their clock rules from the IANA tz database. According to ",
          cite("tzLink"),
          ", a change reaches a device only after a new release ships and the device installs it.",
        ],
      },
      {
        kind: "p",
        parts: [
          "See what a runtime with old tz data gets wrong: ",
          { link: "Canada", href: CANADA_HREF },
          " and ",
          { link: "Morocco", href: MOROCCO_HREF },
          ". For which runtime versions carry each Canadian change, see the ",
          {
            link: "runtime-minimums card on the Canada 2026 clock-change checker",
            href: MINIMUMS_HREF,
          },
          ".",
        ],
      },
    ],
  },
  {
    id: "sunshine-saved",
    heading: "Saved future times can shift",
    blocks: [
      {
        kind: "p",
        parts: [
          "A meeting saved as a local time keeps its local time. A meeting saved as an instant keeps its instant, so its local time moves by an hour when the rules change.",
        ],
      },
    ],
  },
  {
    id: "sunshine-find-and-fix",
    heading: "Find and fix saved times",
    blocks: [
      {
        kind: "p",
        parts: [
          "Find your saved times with ",
          { link: "Stored Time Audit", href: AUDIT_HREF },
          " or ",
          { fn: "classifyStoredZoned", href: CLASSIFY_HREF },
          ". To fix one, keep its local time and place and convert them again with ",
          { fn: "convertPlainDateTimeToZoned", href: CONVERT_HREF },
          ".",
        ],
      },
    ],
  },
];
