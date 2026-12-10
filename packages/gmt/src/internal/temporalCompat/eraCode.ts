/*
 * D36: `temporal-polyfill` 1.0.9 `normalizeEraName` folds case and strips every character outside
 * `[a-z0-9]` from an `era` before matching it, so `"REIWA"`, `" reiwa"` and `"AD"` build a date. It
 * also maps the one-letter `"a"` and `"b"` to `"ce"` and `"bce"`, so `era: "a"` builds a date too.
 * Intl era/monthCode §4.1.2 `CanonicalizeEraInCalendar` matches a code or alias by exact equality,
 * and V8 throws RangeError for each of them.
 *
 * Gated by `isEraCodeCompatNeeded()` (`capabilities.ts`, the `D36` repros in `probeRepros.ts`):
 * on a runtime that throws for those eras the check never runs. Where it runs it fires only where
 * the specification throws: every Table 2 code and alias is at least two lowercase letters, so a
 * string outside `[a-z0-9]{2,}` is never an era. Inside it the normalisation is the identity except
 * `"bc"` to `"bce"` and `"ad"` to `"ce"`, which are the Table 2 aliases `bc` and `ad` doing their job.
 * Removal trigger: a `temporal-polyfill` release throws RangeError for `era: "REIWA"`,
 * `era: " reiwa"` and `era: "a"`. See README.md (D36 rows and removal step 36).
 */
const ERA_CODE = /^[a-z0-9]{2,}$/;

/** Throws RangeError where `era` cannot equal any Table 2 code or alias. */
export function assertEraCode(era: string): void {
  if (!ERA_CODE.test(era)) {
    throw new RangeError(`Invalid era: ${era}`);
  }
}
