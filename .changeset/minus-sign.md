---
"@northguild/gmt": patch
---

Formatted text keeps a minus sign on the number it belongs to. A locale that writes negative numbers with U+2212 had the sign turned into a spaced dash, which read as a range.

| Call                                                                                              | Before                | After              |
| ------------------------------------------------------------------------------------------------- | --------------------- | ------------------ |
| `formatDate("-271821-04-20", "fi", { calendar: "buddhist", dateStyle: "short" })`                  | `20.4. - 271278 BE`   | `20.4.-271278 BE`  |
| `formatRelativeDate("2024-03-12", "sv-SE", { reference: "2024-03-15", style: "narrow" })`          | `- 3 d`               | `-3 d`             |

Zone offsets are the same: a Swedish long time style now ends `GMT-5`, where it ended `GMT - 5`.
