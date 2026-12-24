---
"@northguild/gmt": patch
---

A date or time range written in non-Latin digits is now joined the same way as one in Latin digits: a dash between two digits has no spaces around it. Before, only the digits 0 to 9 counted, and other digits got a space on each side of the dash.

For example, `formatDateRange("2024-02-03", "2024-02-05", "ar-EG", { dateStyle: "long" })` returned `"٣ - ٥ فبراير ٢٠٢٤"` and now returns `"٣-٥ فبراير ٢٠٢٤"`.

Urdu, Pashto and other locales that write `۰` to `۹` keep the spaces, because without them a right-to-left page would show the range backwards.

Chinese numerals (`一` to `九`) also keep the spaces, because weekday and lunar day names use the same characters.

Right-to-left locales that write the digits `0` to `9`, such as Hebrew, Yiddish, Pakistani Urdu and Arabic in the UAE and Morocco, now get a space on each side of the dash. Before, a right-to-left page showed the range backwards, with the end first. For example, `formatDateTimeRange("2024-02-03T14:30", "2024-02-03T16:46", "he-IL", { hour: "2-digit", minute: "2-digit" })` returned `"14:30-16:46"` and now returns `"14:30 - 16:46"`. Code that compares or splits this text exactly needs to allow for the spaces.
