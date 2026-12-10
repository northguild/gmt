/**
 * The deck's lookup of one upstream filing by its key (`nodejs/node#67076`, `ICU-23609`), for
 * `FilingReceipt.astro`. An unknown key throws, so a filing renamed or removed from
 * `upstream-filings.json` fails the build instead of leaving a slide with a hole in it.
 */
import {
  filingGroup,
  filingKey,
  filingRef,
  filings,
  type UpstreamFiling,
} from "~/data/upstream-filings";
import { fixNote, stateBadge, stateNote } from "~/lib/upstream-badges";

export function findFiling(
  key: string,
  list: readonly UpstreamFiling[] = filings,
): UpstreamFiling {
  const found = list.find((f) => filingKey(f) === key);
  if (!found) {
    throw new Error(
      `Slide filing "${key}" is not in src/data/upstream-filings.json: a filing was renamed or removed`,
    );
  }
  return found;
}

/** What a card prints for a filing, every part read from the data. */
interface FilingFacts {
  key: string;
  ref: string;
  group: string;
  title: string;
  state: UpstreamFiling["state"];
  /** The state's word, the one the /upstream/ card's badge prints: `Open`, `Closed` or `Merged`. */
  stateLabel: string;
  /** What the word loses, as the /upstream/ card says it (`stateNote`): a tracker's status, or a merge not yet released. */
  stateNote: string | null;
  /** The release that shipped the fix (`fixNote`), when one has; `null` for a filing not fixed. */
  fix: string | null;
  url: string;
}

export function filingFacts(
  key: string,
  list: readonly UpstreamFiling[] = filings,
): FilingFacts {
  const f = findFiling(key, list);
  return {
    key,
    ref: filingRef(f),
    group: filingGroup(f).name,
    title: f.title,
    state: f.state,
    stateLabel: stateBadge(f).text,
    stateNote: stateNote(f),
    fix: fixNote(f),
    url: f.url,
  };
}

/**
 * The affected release of a filing a release fixed, as a report words it: `temporal-polyfill before
 * 1.0.9`, read from the filing's `fixedIn`. Throws for a filing no release has fixed, so a slide
 * cannot name a release the data does not know.
 */
export function fixedBefore(
  key: string,
  list: readonly UpstreamFiling[] = filings,
): string {
  const { fixedIn } = findFiling(key, list);
  if (!fixedIn) throw new Error(`Slide filing "${key}" has no fixedIn release`);
  return `${fixedIn.package} before ${fixedIn.version}`;
}
