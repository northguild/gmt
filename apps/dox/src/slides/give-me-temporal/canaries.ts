/**
 * The `guards` slide's picture: one canary per small test, grouped by the bug the tests watch.
 * Pure, so a test can check it without a page; the groups come in as a parameter and every count
 * is the group's own. A group's short name is a topic of two to four words, written once here per
 * bug id (the snapshot's titles are whole sentences); a group with no topic throws, so a new bug
 * cannot reach the slide unnamed.
 */
import { engineLabel } from "~/data/temporal-compat";

/** What the picture needs of a workaround group: its ids, its title, its counts and its scope. */
export interface CanaryInput {
  readonly defects: readonly string[];
  readonly title: string;
  readonly probes: number;
  readonly failing: number;
  /** The engines that show the bug, when only some do. */
  readonly engines?: readonly string[];
  /** The releases that show the bug, when only some do. */
  readonly releases?: string;
}

interface CanaryGroup {
  /** The ids the group is known by, `D3 + D4`. */
  readonly label: string;
  /** The bug's topic, two to four words. */
  readonly topic: string;
  /** The whole description, for the hover text and the screen reader. */
  readonly full: string;
  /** Birds that still show the bug today. */
  readonly lit: number;
  /** Birds whose small test passes. */
  readonly quiet: number;
  /** "Firefox only", when the bug shows in some engines alone. */
  readonly scope?: string;
}

/** The topic of each bug, by the id the snapshot knows it by. */
const CANARY_TOPICS: Readonly<Record<string, string>> = {
  D9: "Huge month amounts",
  D16: "Zone-name ranges",
  D17: "AM/PM in ranges",
  D19: "Zone identifiers",
  D22: "Repeated-hour maths",
  D23: "Week-year crash",
  D24: "Week-year printing",
  D25: "Early Japanese eras",
  D26: "Negative Islamic years",
  D27: "Japanese year padding",
  D28: "Chinese year padding",
  D29: "Range field errors",
  D30: "Islamic calendar names",
  D31: "Early Coptic dates",
  D32: "Islamic era change",
  D34: "Coptic era change",
  D36: "Era name matching",
  D37: "Dates before 1582",
  D38: "Far Hebrew dates",
  D39: "ISO month names",
};

/** A title's description: the part after the `—`, without its trailing `(source)`. */
const describe = (title: string): string => {
  const dash = title.indexOf("—");
  const text = (dash === -1 ? title : title.slice(dash + 1)).trim();
  return text.replace(/\s*\([^()]*\)\s*$/, "");
};

export const canaryGroups = (groups: readonly CanaryInput[]): CanaryGroup[] =>
  groups.map((g) => {
    const label = g.defects.join(" + ");
    const topic = CANARY_TOPICS[label];
    if (topic === undefined) {
      throw new Error(
        `canaries.ts: no topic for ${label}; add it to CANARY_TOPICS`,
      );
    }
    return {
      label,
      topic,
      full: describe(g.title),
      lit: g.failing,
      quiet: g.probes - g.failing,
      scope: g.engines?.length
        ? `${g.engines.map(engineLabel).join(" and ")} only`
        : g.releases && `${g.releases} only`,
    };
  });
