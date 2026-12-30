---
"@northguild/gmt": minor
---

`getLocaleMonthNames` and `getLocaleEraNames` now read the calendar the locale tag names with
`-u-ca-`. Before, the subtag was ignored and the names were always Gregorian.

- `getLocaleMonthNames("en-u-ca-hebrew")` returns `Tishri` to `Elul`. `coptic`, `ethiopic` and
  `ethioaa` have 13 names. A leap month's name is left out; format a date in that month to read it.
- `getLocaleEraNames("en-u-ca-japanese")` returns the two eras before Meiji (`Before Christ`,
  `Anno Domini`), then `Meiji` to `Reiwa`. `chinese`, `dangi`
  and `iso8601` have no eras and return `[]`.
- An Islamic calendar lists the era names `formatDate` prints. Some hosts have no name for the era
  before the Hijra, and then only `Anno Hegirae` is listed.
- A tag that names `islamic`, `islamic-rgsa` or an unknown calendar now returns `[]`.
- A tag with no `-u-ca-` subtag returns the Gregorian names, as before.
- A tag in a language the runtime has no data for, such as `dz-u-ca-japanese` in Chrome, returns the
  default locale's Gregorian names, because that is what `formatDate` prints for it.

## Breaking changes

A tag with `-u-ca-` now gives that calendar's names. For the Gregorian names, remove the subtag.

| Call                                           | Before                           | After                                                                             |
| ---------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------- |
| `getLocaleMonthNames("en-u-ca-hebrew")`        | `January` to `December`          | `Tishri` to `Elul`                                                                |
| `getLocaleMonthNames("hi-IN-u-ca-indian")`     | `जनवरी` to `दिसंबर`                  | `चैत्र` to `फाल्गुन`                                                                 |
| `getLocaleMonthNames("en-u-ca-coptic")`        | `January` to `December`, 12      | `Tout` to `Nasie`, 13                                                             |
| `getLocaleMonthNames("en-u-ca-islamic")`       | `January` to `December`          | `[]`                                                                              |
| `getLocaleEraNames("th-TH-u-ca-buddhist")`     | `["ปีก่อนคริสตกาล", "คริสต์ศักราช"]` | `["พุทธศักราช"]`                                                                    |
| `getLocaleEraNames("en-u-ca-japanese")`        | `["Before Christ", "Anno Domini"]` | `["Before Christ", "Anno Domini", "Meiji", "Taishō", "Shōwa", "Heisei", "Reiwa"]` |
| `getLocaleEraNames("en-u-ca-islamic-umalqura")` | `["Before Christ", "Anno Domini"]` | `["Anno Hegirae"]`, or two names where the host has one before the Hijra |
| `getLocaleEraNames("en-u-ca-chinese")`         | `["Before Christ", "Anno Domini"]` | `[]`                                                                              |
