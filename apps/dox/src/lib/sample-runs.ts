/**
 * Joins neighbouring samples that share a key into runs: the Converter's days of the ISO year by
 * month code, the Lag Ruler's years by lag, the Finder's years by landing. Pure; it never sorts
 * and never fills a gap, so a caller decides what a missing sample means.
 */

/** `at` is a year or an epoch day; `key` names what the sample is, and `""` is a key of its own. */
export interface RunSample {
  at: number;
  key: string;
  text: string;
}
export interface Run {
  from: number;
  to: number;
  key: string;
  text: string;
}

/** The runs of `samples`, in input order. A run keeps the text of its first sample. */
export function sampleRuns(samples: readonly RunSample[]): Run[] {
  const runs: Run[] = [];
  for (const sample of samples) {
    const last = runs.at(-1);
    if (last !== undefined && last.key === sample.key) last.to = sample.at;
    else {
      runs.push({
        from: sample.at,
        to: sample.at,
        key: sample.key,
        text: sample.text,
      });
    }
  }
  return runs;
}
