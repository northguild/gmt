/**
 * Read every entry of a list the caller passed, stopping at the first one `parse` refuses.
 *
 * A hole is read as `undefined`, exactly like an explicit one. `every`, `map` and `forEach` skip
 * holes, so a validation built on them accepts a list with an entry missing; on a list that is
 * mostly holes they also walk the whole length before answering.
 *
 * `E` is the type the list is declared with, not a promise: `parse` must still refuse `undefined`
 * and every other value of the wrong kind.
 *
 * @returns the parsed entries, or `null` at the first entry `parse` answers `null` to
 */
export function parseEvery<E, T>(
  list: readonly E[],
  parse: (entry: E) => T | null,
): T[] | null {
  const parsed: T[] = [];

  for (const entry of list) {
    const value = parse(entry);

    if (value === null) return null;

    parsed.push(value);
  }

  return parsed;
}
