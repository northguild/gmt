# CORE-118 — Core: Calendars Temporal has no id for: a shared base, with Julian first

**Scope:** One shared shape for calendars that Temporal and CLDR have no id for, with its oracle
harness and weekly canary, proved end to end on the Julian calendar. CORE-119 to CORE-125 each
add one calendar or family on it.

## Gap

Temporal accepts only CLDR calendar ids. Native Temporal throws a `RangeError` for any other id;
on Node 26.12.1, `julian` and `vietnamese` both throw. So a date in such a calendar cannot be a
Temporal date or carry an RFC 9557 `[u-ca=…]` annotation, and neither the polyfill nor the
host's `Intl` can supply it. GMT has to compute these calendars itself.

## Scope

- **Owner-approved exception** to the no-own-CLDR/ICU-tables rule, for the calendars in
  CORE-118 to CORE-125, as CORE-117 is for `chinese` and `dangi`.
- One shared shape for these calendars: how a caller names one, turns an ISO date into its
  fields and back, adds and diffs in its units, and prints it. Each calendar gets its own narrow
  types, with no shared bag of optional fields.
- Decide the string form, if any. RFC 9557's `u-ca` key takes only CLDR calendar types.
- Decide where printed month and day names come from, since CLDR has none for these calendars.
- Where a calendar has variants (regional rules, an epoch correlation), the caller names the
  variant. GMT picks no national default.
- Julian is the first calendar on the base. It is fixed arithmetic with no tables, so it tests
  the shape end to end.
- **Oracle:** the harness the later stories reuse. Test rows come from published sources and
  are checked date by date, with a note wherever sources disagree. Reingold and Dershowitz's
  _Calendrical Calculations_ is used to check rows, never copied into GMT.
- **Canary:** a weekly canary that checks whether native Temporal, CLDR or ICU4X starts to
  accept an id for any calendar on this base. When one does, the canary issue opens, so GMT can
  move to the standard id.
- **Upstream:** search CLDR and ICU4X for a request to add a Julian calendar id. If there is
  none, draft one for approval and record it with our other upstream filings.

## What gmt provides (do not re-implement)

- The calendar field functions (`parse*FromCalendarDate`, `buildCalendarDateFrom*`) (`CORE-116`)

## Verification

- Julian dates match the oracle rows in both directions.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
