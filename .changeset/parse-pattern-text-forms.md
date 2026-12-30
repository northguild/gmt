---
"@northguild/gmt": patch
---

`parseDateWithPattern`, `parseDateTimeWithPattern`, `parseTimeWithPattern`, `parseYearMonthWithPattern` and `parseMonthDayWithPattern` now read text whose accents or Korean letters are stored as separate characters. The same text in composed (NFC) and decomposed (NFD) form gives the same result, in `value` and in `pattern`. For example, `parseDateWithPattern("15 août 2024".normalize("NFD"), "d MMMM yyyy", "fr-FR")` returned `""` and now returns `"2024-08-15"`. A value or pattern with more than 30 combining marks in a row returns `""`.

Month, weekday, AM/PM and era names written in capitals or lower case now parse by the locale's own casing rules, such as Turkish `EKİM`. Names also read as the locale's own capitals write them, which in Greek drop the tonos (`ΜΑΪΟΣ`). Firefox has no Greek capitals of its own, and GMT reads them there too.

Month names as `Intl` writes them beside a year now parse too. For example, `parseYearMonthWithPattern` reads Greek `"Ιανουάριος 2024"` and Persian `"ژانویهٔ 2024"` (in `fa-IR-u-ca-gregory`) as `"2024-01"`, and `parseDateWithPattern` reads the Persian full date.

Weekday names as `Intl` writes them beside a date now parse too. For example, `parseDateWithPattern("tiistaina 3.1.1905", "EEEE d.M.yyyy", "fi")` returned `""` and now returns `"1905-01-03"`. Yoruba, Khmer and Malayalam also have such forms.
