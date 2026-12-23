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

/** A run of a calendar's days: `empty` says the calendar read no key for them. */
export interface KeyedRun extends Run {
  empty: boolean;
}

/**
 * The runs of `dates` by `keyOf`, each at its index in `dates`. `textOf` is asked only for the
 * first day of a run.
 */
export function keyedRuns(
  dates: readonly string[],
  keyOf: (iso: string) => string,
  textOf: (iso: string, key: string) => string,
): KeyedRun[] {
  let last: string | null = null;
  const samples: RunSample[] = dates.map((iso, at) => {
    const key = keyOf(iso);
    const text = key === last ? "" : textOf(iso, key);
    last = key;
    return { at, key, text };
  });
  return sampleRuns(samples).map((run) => ({ ...run, empty: run.key === "" }));
}
