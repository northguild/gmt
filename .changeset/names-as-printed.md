---
"@northguild/gmt": patch
---

The locale name lists now match the text the formatters print.

- `getLocaleMeridiems` and `getLocaleEraNames` return a plain space where the host writes a narrow or no-break one, and leave out the zero-width space in the Khmer era name. `formatTime` and `formatDate` already did. The pattern parsers read both spellings.
- `getLocaleMonthNames` uses the ISO 8601 calendar's own names when the tag asks for that calendar. For example, `getLocaleMonthNames("bg-u-ca-iso8601", "short")` returned `01` to `12` and now returns `яну` to `дек`, as a date prints them.
- A two-digit year in the `chinese` and `dangi` calendars keeps its two digits in locales that write only the cycle year. For example, 2 February 1984 in `fr-CA` with a two-digit year, month and day printed `01/01/1` and now prints `01/01/01`.
