---
"@northguild/gmt": patch
---

Formatted dates in Persian (`fa`), Malayalam, Telugu, Syriac, Meitei, Uzbek in Arabic script and Sinhala now spell weekday and month names the way CLDR writes them. GMT's formatters used to strip the zero-width non-joiner (U+200C) and the zero-width joiner (U+200D) from their output, so `سه‌شنبه` came out without its joiner. They now keep U+200C, U+200D, the Syriac abbreviation mark (U+070F), the soft hyphen (U+00AD) and the word joiner (U+2060), as Unicode 16.0 (section 23.2) requires. They still remove bidi control characters, the zero-width space (U+200B) and the byte order mark (U+FEFF).

`parseDateWithPattern`, `parseDateTimeWithPattern`, `parseTimeWithPattern`, `parseYearMonthWithPattern` and `parseMonthDayWithPattern` now read digits written in the locale's own numbering system as well as ASCII `0` to `9`, so a Persian date such as `۱۴۰۳/۰۱/۰۱` parses in `fa-IR-u-ca-persian`. The locale's `-u-nu-` extension is honoured. A string uses one system only: a string that mixes ASCII and native digits returns `""` (UTS #39, section 5.3). A system whose digits take two UTF-16 units, such as `adlm`, reads ASCII digits only. The fixed-format parsers (`parseRfc3339`, `parseRfc2822`, `parseHttpDate` and the like) still read ASCII only.

The locale test matrix grows from 17 to 22 locales: `fa-IR`, `th-TH`, `ar-EG`, `fi-FI` and `pt-BR` join it, so every locale-aware function is now tested in them as well. No function signature changes.
