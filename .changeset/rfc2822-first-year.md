---
"@northguild/gmt": patch
---

`formatRfc2822` returns `""` for a year before 1900. RFC 5322 section 3.3 allows only years from 1900 on, so the text it printed before was not a valid email date. `parseRfc2822` still reads the older four-digit years.
