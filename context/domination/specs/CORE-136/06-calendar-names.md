# Slice 6: month and era names of the calendar the locale names

Finding B-F8, and the shared name readers slice 7 needs. Paths are under `packages/gmt/src/`. **Before** 7 (same files);
may run beside 1 to 5. Test first.

## Behaviour (breaking)

`getLocaleMonthNames(locale, style?)` and `getLocaleEraNames(locale, style?)` keep their signatures. A `-u-ca-` subtag is **read**, not
overridden. Without one they give Gregorian names, as today.

| Rule | Source |
| --- | --- |
| `-u-ca-` in the tag names the calendar | [ECMA-402 CreateDateTimeFormat](https://tc39.es/ecma402/#sec-createdatetimeformat) and [ResolveLocale](https://tc39.es/ecma402/#sec-resolvelocale); [UTS #35 `ca` key](https://unicode.org/reports/tr35/#UnicodeCalendarIdentifier) |
| No subtag: Gregorian, whatever the locale's default calendar | GMT rule. CLDR 46 changed Saudi Arabia's first calendar, so a result that followed the default would change with the host. The doc says so and shows the subtag |
| Names come from the host, never a GMT table | [runtime-workarounds.md](../../../coding-standards/runtime-workarounds.md) |
| Month names are those of a common year, in month-code order | Codes: [Intl Era and Month Code, Table 3 and §4.1.14](https://tc39.es/proposal-intl-era-monthcode/#sup-temporal-calendar-date-records). GMT rule for leaving leap months out: `閏` months change from year to year, so no fixed list can hold them |
| Eras are the calendar's own, oldest first | Table 2 of the proposal, read through Temporal |

Result lengths: 12, or 13 for `coptic`, `ethiopic`, `ethioaa`. Unsupported calendar (`islamic`, `islamic-rgsa`, `foo`): `[]`. An id with an alias is
canonicalized first (`canonicalCalendarSystem`). `chinese` and `dangi` have no eras (Table 1), so `getLocaleEraNames` gives `[]`; the doc says so.
`-u-ca-iso8601` gives the Gregorian names.

## Shared readers (new, `internal/calendarNames.ts`)

```ts
/** The calendar a tag names, canonical; null when it names none; undefined when it names one GMT or the host cannot read. */
namedCalendarOf(resolvedLocale: string): string | null | undefined;
/** Month code to name, for one year of one calendar, as the host prints it beside `fields`. */
monthNamesOfYear(locale, calendar, year, width, fields?): ReadonlyMap<string, string>;
/** Era code to the name GMT prints for it, oldest first; an era the host cannot name is left out. */
eraNamesOf(locale, calendar, width): ReadonlyMap<string, string>;
```

- `namedCalendarOf`: `new Intl.Locale(tag).calendar`. `undefined` there means unnamed. `en-u-ca` with no value reads `"true"` on
  some hosts and `undefined` on others: treat both as unnamed. Then canonicalize, then check that a cached formatter's `resolvedOptions().calendar` agrees;
  a host that does not is `undefined` (unsupported).
- `monthNamesOfYear`: walk the year's months (at most 13, a `for` with that bound) with `calendarFieldsOf`, format day 15 (day 3 of a
  `M13`) with `formatToParts`, take the `month` part when `fields` names other fields, and the whole text when the month stands alone (`ja` puts `月` in a literal part). Formatters only through `internal/formatterCache.ts`. Chinese and Dangi days come from GMT's own engine; mid-month days keep clear of
  the engines' disputes about month starts.
- Common year for `getLocaleMonthNames`: from a fixed modern year, the first without a leap code, at most 3 steps. The name does not depend on which.
- `eraNamesOf`: no list of eras is typed in. Start at a far date (ISO `9999-12-31`) and read its era. The day before the first day of that era's
  calendar year 1 is in the era before; repeat until the era repeats or counts backwards. Bound `MAX_ERAS = 12`; Japanese has 7. A new era in
  Temporal then appears by itself.
- Sample each era once, at its last day, through `cachedFormatter`, the formatter `formatDate` uses, so that a listed era is always the era GMT
  prints. An era with an empty name is left out. "Keiō 3" is refused because GMT never prints Keiō.

The Gregorian path of `internal/localeNames.ts` and `localeMonthNames.ts` stays as it is, code and results.

## Expected values (Node 26 with full ICU; tests compare with the host's own formatter where CLDR may differ)

| Call | Result |
| --- | --- |
| `getLocaleMonthNames("en-u-ca-hebrew")` | Tishri, Heshvan, Kislev, Tevet, Shevat, Adar, Nisan, Iyar, Sivan, Tamuz, Av, Elul |
| `getLocaleMonthNames("fa-IR-u-ca-persian")` | فروردین to اسفند |
| `getLocaleMonthNames("en-u-ca-coptic")` | 13 names, Tout to Nasie |
| `getLocaleMonthNames("en-u-ca-chinese")` | First Month to Twelfth Month |
| `getLocaleMonthNames("hi-IN-u-ca-indian")` | चैत्र to फाल्गुन (was January to December) |
| `getLocaleMonthNames("fa-IR")`, `("hi-IN")` | Gregorian, unchanged |
| `getLocaleEraNames("th-TH-u-ca-buddhist")` | `["พุทธศักราช"]` |
| `getLocaleEraNames("th-TH")` | the two Gregorian names, unchanged |
| `getLocaleEraNames("en-u-ca-japanese")` | 7 names: the two before Meiji as `formatDate` prints them (Before Christ, Anno Domini), then Meiji, Taishō, Shōwa, Heisei, Reiwa |
| `getLocaleEraNames("zh-TW-u-ca-roc")` | `["民國前", "民國"]` |
| `getLocaleEraNames("en-u-ca-islamic-umalqura")` | The names `formatDate` prints: `["Anno Hegirae"]` where the host has no name for the era before the Hijra (Node, Chromium), two names where it has (WebKit) |
| `getLocaleMonthNames("ja-JP-u-ca-japanese")` | `1月` to `12月` |
| `getLocaleEraNames("en-u-ca-chinese")`, `("en-u-ca-foo")`, `("en-u-ca-islamic")` | `[]` |

In tests write the non-Latin values as host reads plus one literal each, following `test/localeMatrix.ts` conventions, and give calendar-dependent rows to every
`CalendarSystem` through `test/calendarMatrix.ts`: length, no empty string, no duplicate month name in `"long"`.

A preference list (`["fa-IR-u-ca-persian", "en"]`) uses the tag that resolves. `[]`, a malformed tag and an unknown style stay `[]`.

## Docs

Both JSDoc blocks: replace the "subtag is ignored" bullets and their examples; `getLocaleMonthNames` opens with "Return a locale's month names in calendar order. Gregorian unless the tag names another calendar
with `-u-ca-`." and says a leap month's name is read by formatting a date in it. A new changeset. Cost: fixed, at most 13 months or 12 eras per call; no bench row.
