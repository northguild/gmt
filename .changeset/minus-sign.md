---
"@northguild/gmt": patch
---

Formatted text keeps a minus sign on the number it belongs to. A locale that writes negative numbers with U+2212 had the sign turned into a spaced dash, which read as a range.

| Call                                                                                              | Before                | After              |
| ------------------------------------------------------------------------------------------------- | --------------------- | ------------------ |
| `formatDate("-271821-04-20", "fi", { calendar: "buddhist", dateStyle: "short" })`                  | `20.4. - 271278 BE`   | `20.4.-271278 BE`  |
| `formatRelativeDate("2024-03-12", "sv-SE", { reference: "2024-03-15", style: "narrow" })`          | `- 3 d`               | `-3 d`             |

Zone offsets are the same: a Swedish long time style now ends `GMT-5`, where it ended `GMT - 5`.

A year before the first year of an era is counted back within the earlier era, so it has no minus sign. A few locales, such as `gd` and `ksh`, printed one where every other locale did not. In Firefox and Safari, `gl` and `te` did too in the `roc` calendar.

| Call                                                                          | Before         | After         |
| ----------------------------------------------------------------------------- | -------------- | ------------- |
| `formatDate("-000600-12-05", "ksh-u-ca-roc", { year: "numeric", month: "numeric" })` | `- 2512-12`    | `2512-12`     |
| `formatDate("-000600-12-05", "ksh", { year: "numeric", month: "numeric" })`   | `- 601-12`     | `601-12`      |
| `formatDate("-000600-12-05", "gd", { year: "numeric", month: "short" })`      | `Dùbh -601`    | `Dùbh 601`    |
