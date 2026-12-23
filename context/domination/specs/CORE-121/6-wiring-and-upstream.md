# Slice 6 — Exports, size, canary, docs and upstream drafts

## Exports and size

- `src/calendrical/index.ts`, the two `index.ts` files (with the comment on why there is no format
  function), `package.json` `exports` and `typesVersions` for `./calendrical/tibetan` and
  `./calendrical/mongolian`, as Burmese.
- `scripts/bundle-size.mjs`: add `convertDateToTibetanCalendar` and `convertDateToMongolianCalendar`
  to `FUNCTIONS`. `scripts/bundle-size.budgets.json`: an entry for each at its measured size plus
  the usual margin, and the root entry raised to its measured size (today 578500) in
  the same edit.
- `absent` for both convert entries: `src/internal/lunisolar/yearTables.ts`,
  `src/internal/formatterCache.ts`, `src/internal/lunisolarText.ts`, and all five of
  `src/internal/astronomy/{vsop87Earth,newMoon,deltaT,sunLongitude,sunset}.ts`
  ([calendrical-astronomy.md](../../../coding-standards/calendrical-astronomy.md) asks for all five;
  the issue names two).
- `bench/computedCalendar.bench.ts`: rows from [slice 1](1-core.md#cost).

## Canary

`scripts/lib/calendar-id-watch.mjs`, two rows in `WATCHED` and their test:

```js
{ id: "tibetan", story: "CORE-121", candidates: ["tibetan", "tibetan-phugpa"] },
{ id: "mongolian", story: "CORE-121", candidates: ["mongol"] },
```

- Comment: CLDR-11440 and unicode-org/cldr#1280 propose `tibetan` for Phugpa and `tibetan-tsurphu` for
  Tsurphu, which GMT does not compute. `mongolian` has nine letters, so it can never be a type
  (UTS #35: 3 to 8). `mongol` is a guess until CLDR answers.
- Header comment and `waitsOn` list: add CLDR-11440, and the Mongolian ticket once filed.
- `scripts/lib/pulse.mjs` and `context/canary/overview.md`: add both names to the calendar list.

## Docs

README (both copies, kept identical), `skills/gmt-arithmetic/SKILL.md`,
`skills/_artifacts/domain_map.yaml`, generated Dox reference, a minor changeset. Close-out as in the
finalizer's checklist.

## Upstream: what exists

Searched read-only. Nothing was filed, commented on or posted.

| Tracker | Tibetan | Mongolian |
| --- | --- | --- |
| CLDR | CLDR-11440 (Accepted, 2019) asks for the type; cldr#1280 is open and waits for an ICU prototype; CLDR-13841 is about leap days in UTS #35 | none |
| ICU | ICU-20178, with prototype icu#2296 open; ICU-22275 on an API for leap days | none |
| ICU4X | none | none |

So: no new CLDR ticket for Tibetan. Two drafts for the owner to approve, below. Search again before
filing. Record each in `apps/dox/src/data/upstream-filings.json` and add its key to the canary.

### Draft 1 — ICU4X

Title: **Add the Tibetan (Phugpa) and Mongolian calendars**

> ICU4X has no Tibetan or Mongolian calendar, and CLDR has no type for either. CLDR-11440
> asks for a `tibetan` type, and unicode-org/icu#2296 has an ICU4C prototype.
>
> Both are lunisolar and use fixed arithmetic. They share one algorithm and differ only in their
> starting constants and in which months are leap. Svante Janson, "Tibetan calendar mathematics"
> (arXiv:1401.6285), gives both: sections 5 to 7 and appendix A.1 for Phugpa, A.3 for Mongolia.
>
> Three points need a decision, because ICU4X's lunisolar calendars (Chinese, Dangi,
> Hebrew) do not have them:
>
> 1. **Skipped and repeated days.** A month can go from day 4 to day 6, or print day 17 twice. A date
>    needs a way to say which of the two it means. See CLDR-13841 and ICU-22275.
> 2. **The leap month comes first.** In both calendars `M06L` comes before `M06`.
> 3. **A year can start on day 2.** By the rule, the Mongolian year that began on 1 March 2025 has no
>    day 1: its first day is day 2.
>
> For tests, Janson tabulates calculated values: the Tibetan New Year for 1927–2046, and for both
> calendars the New Years of 2000–2030, the leap months of 2000–2020 and the skipped and repeated
> days of 2012.

### Draft 2 — CLDR

Title: **Add a calendar type for the Mongolian calendar**

> CLDR has no type for the traditional calendar of Mongolia, which sets the date of Tsagaan Sar. It is
> not the Tibetan calendar of CLDR-11440: the two use the same algorithm with different constants, and
> by those constants their New Years were about a month apart in 2003, 2006, 2011, 2014 and 2022.
>
> It is the "New Genden" version of Sumpa Khenpo Yeshe Paljor, with its epoch in 1747. Svante Janson,
> "Tibetan calendar mathematics" (arXiv:1401.6285), appendix A.3, gives the constants. They
> match every Tsagaan Sar date from 1989 to 2025 in the list on Mongolian Wikipedia. For 2026 that list
> has 17 February; the constants give 18 February, the date in a Mongolian news report. I have not
> found a printed day-by-day Mongolian almanac to compare single days with.
>
> `mongolian` is nine letters, so it cannot be a type under UTS #35. `mongol` would fit. Inner Mongolia
> uses a different calendar based on the Chinese one, so the description should say "Mongolia".
>
> Like the Tibetan calendar, it skips and repeats days, so it depends on CLDR-13841.
