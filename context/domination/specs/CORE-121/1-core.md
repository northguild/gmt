# Slice 1 — Shared day hook and the calendar core

Paths are under `packages/gmt/src/`. Sources are named in full in the [index](index.md#authority--what-each-rule-rests-on).

## 1a. A day hook in the shared contract

`computedDateAdd` and `computedDateUntil` clamp with `Math.min(day, daysInMonth)`. That is wrong
for a calendar whose months skip and repeat day numbers. Add one required member to
`ComputedCalendar` in `internal/computedCalendar/contract.ts`:

```ts
/**
 * The day (year, ordinal month) has for `day`: `day` itself when the month has it, else the day it
 * moves to. Throws RangeError on "reject" when it would move.
 */
regulateDay(year: number, month: number, day: number, overflow: "constrain" | "reject"): number;
```

- `arithmetic.ts`: `computedDateAdd` passes `regulateDay(..., overflow)` to `epochDayOf`;
  `computedDateUntil` passes `regulateDay(..., "constrain")`. No other change there.
- Export one helper, `clampDay(daysInMonth)`, that returns today's rule as a `regulateDay`. Use it
  in `julianFamily.ts`, `armenian.ts`, `bahai.ts` and the factory in `internal/lunisolar/arithmetic.ts`
  (Vietnamese, Burmese), and in the fixtures of `arithmetic.test.ts`. Their results must not change: existing tests pass
  unedited, apart from a fixture that builds a `ComputedCalendar` by hand.
- `daysInMonth` stays: `holidayRules.ts` and `julianFamily.ts` read it.
- `monthCodeKey`'s comment says a leap month sorts after its namesake. Reword it: the calendar
  decides; here it sorts before. `surpassesLexicographic` has the same sentence.

## 1b. `internal/computedCalendar/kalacakra.ts`

One builder, `kalacakraCalendar(constants)`, returning the contract object and a full field reader.
`tibetan.ts` and `mongolian.ts` hold only their constants, range and header comment, and build with
`/* @__PURE__ */`. Header: the rule, the sources, and the sentence the Burmese file has on why GMT
computes it. No import from `internal/astronomy/` or `internal/lunisolar/`.

| Constant | Phugpa | Mongolian | From |
| --- | --- | --- | --- |
| Epoch year `Y0` | 1927 | 1747 | Janson §A.1, §A.3 |
| `beta` | 129 | 172 | Janson §A.1, §A.3 |
| `m0`, whole Julian day | 2424972 | 2359237 | Henning epochs page |
| `m0`, 1/11312 day | 10914 | 10412 | Henning 6;57,53,2,20 and 1;55,13,3,333 (707) |
| `A0`, moon index, 1/126 | 1741 | 3046 | Henning 13;103 and 24;22 (28,126) |
| `S0`, sun index, 1/402 | 3288 | 3558 | Henning 25;9,10,4,32 and 26;39,51,0,18 (67), less a quarter turn |
| First year | 1447 | 1747 | index |
| First date | `1447-01-26` | `1747-02-10` | New Year of that year, from the rule |

The last date is `+275760-09-13` for both.

### The rule, in safe integers

`n` counts lunar months from the epoch; `d` is the lunar day 1–30. `/` is exact, `div` floors.

```text
W      = 334050·n + 11135·d + m0frac           mean date, 1/11312 day
moon   = tab7((253·n + 126·d + A0) mod 3528)   index in 1/126; half turn 14·126
sun    = tab3((390·n +  13·d + S0) mod 4824)   index in 1/402; half turn 6·402
end(n, d) = m0int + W div 11312 + (9045·(W mod 11312) + 13534·moon − 4242·sun) div 102317040
```

`end(n, d)` is the Julian day in which lunar day `d` ends. Epoch day = Julian day − 2440588.

- Tables (Janson §7): moon `0,5,10,15,19,22,24,25` for 0–7; sun `0,6,10,11` for 0–3. Both rise to a
  quarter turn, mirror back to 0 at the half turn, then repeat with a minus sign. Between two
  entries, interpolate: `den·tab[i] + (tab[i+1] − tab[i])·r`, `den` 126 or 402, `r` the remainder.
- Split whole days off first, as above. One number over 102317040 for the whole date passes 2^53
  before the end of the range. With the split, no intermediate passes 1.2 × 10^12.
- This form was compared with Janson's fractions for both calendars, about 5,100 months each
  including the last 300 before +275760: every lunar day equal.

### Months and years

```text
x = ceil((65·n + beta) / 67);  M = ((x − 1) mod 12) + 1;  Y = (x − M) / 12 + Y0
leap month  iff  (65·n + beta) mod 67 is 1 or 2
n of common month (Y, M) = floor((67·(12·(Y − Y0) + M) − beta) / 65);  its leap month is n − 1
```

- A leap month has the same `x` as the month after it, so it is the first of the two.
- 65-year cycle: 804 months, 24 of them leap. Any month can be leap, `M01` too: 2000 (Phugpa) and
  2006 (Mongolian) start with `M01L`.
- Month start = `end(n − 1, 30) + 1`. Length 29 or 30. Year start = start of its first month.

### Days in a month

Consecutive `end` values differ by 0, 1 or 2.

| Step | Meaning |
| --- | --- |
| 1 | An ordinary day |
| 0 | Two lunar days end on one civil day. It takes the lower number; the higher is skipped |
| 2 | No lunar day ends on the first of the two civil days. Both print the same number: first, second |

So the civil day `J` prints the smallest `d` with `end(n, d) >= J`. It is `"first"` when
`end(n, d) > J`, `"second"` when `end(n, d) = J` and `J − 1` is in the month and after `end(n, d − 1)`.

A month has up to two skipped and two repeated numbers. It can start with 2 (1 skipped), or with 2
twice (Phugpa `M01` 1977). It can end on a printed 29 (30 skipped).

### The contract's `day` is a sort key

Inside the contract, `day` is `2·printed + (second ? 1 : 0)`, never shown to callers. It orders
days as they fall, so the lexicographic comparisons in `arithmetic.ts` hold unchanged.
`epochDayOf`, `fieldsAt` and `regulateDay` all speak this key. `regulateDay`:

1. The month has the key: return it.
2. `"reject"`: throw RangeError.
3. Otherwise return the largest key in the month below it; if there is none, the month's first key.

Case 3 gives: skipped number → the last civil day of the number before; second of an unrepeated
number → that number; skipped day 1 → the month's first day.

`monthCodeKey`: `2·number − (leap ? 1 : 0)`. `ordinalOfMonthCode`: a leap month the year lacks is the
common month under `constrain`, RangeError under `reject`; numbers over 12 throw.
`balanceMonth` and `monthsBetween` go through `n`, so they are O(1).

## Cost

O(1). `n` is read from `(J − m0int)·11312 / 334050` and corrected by at most one step. The day is
read from the offset in the month and corrected by at most two. `regulateDay` looks at three
lunar days at most. No loop depends on the span. Memo: none needed.

Bench rows in `bench/computedCalendar.bench.ts`, for one of the two calendars: fields at one date
near today and at the last date, add 1 month, add 10 years, until by year over 1 day, 1 year, 10
years and the full range. All flat.

## Tests (`kalacakra.test.ts`)

- `end` against the whole-month tables in [slice 4](4-oracle.md) (2012, both calendars).
- Every month of a 65-year cycle: 804 months, 24 leap, lengths 29 or 30, days contiguous.
- Year lengths over 1447–2100 are only 354, 355, 383, 384 or 385.
- The older Phugpa epochs on Henning's page equal ours at `d = 0`. 1681: `n = −3042`, Julian day
  2335140, remainder 10398, moon index 1219, sun index 3612. 1687: `n = −2968`, 2337326, 2066, 2301,
  3528.
- First and last date; one day past each throws RangeError.
- `clampDay` keeps the old behaviour: day 31 into a 30-day month, `constrain` and `reject`.
