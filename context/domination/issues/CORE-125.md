# CORE-125 — Core: Maya calendar dates

**Scope:** The Maya Long Count, Tzolkʼin and Haabʼ on the CORE-118 base.

## Gap

The Maya calendar has three counts: the Long Count, the Tzolkʼin and the Haabʼ. Converting them
to ISO dates needs a correlation constant, and scholars disagree on it; 584283 and 584285 are
the most cited. Temporal and CLDR have no id for it.

## Scope

- The three counts on the CORE-118 base. The caller names the correlation; GMT picks no
  default.
- **Oracle:** rows checked against _Calendrical Calculations_, for each correlation.
- **Canary:** add this calendar to the CORE-118 weekly canary. It checks whether native
  Temporal, CLDR or ICU4X starts to accept an id for this calendar. When one does, the canary
  issue opens, so GMT can move to the standard id and compare with native Temporal, as CORE-117
  does for `chinese`.
- **Upstream:** search CLDR and ICU4X for a request to add this calendar. If there is none, draft
  one for approval and record it with our other upstream filings.

## What gmt provides (do not re-implement)

- The shared base for calendars Temporal has no id for, its oracle harness and canary (`CORE-118`)

## Verification

- Dates match the oracle rows in both directions.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
