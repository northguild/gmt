---
"@northguild/gmt": patch
---

Print month names for the ISO 8601 calendar on Node 22.

Node 22.22.1 to 22.24.0 leave out every month name when the locale asks for the ISO 8601 calendar. `formatDate("2024-02-24", "en-u-ca-iso8601", { dateStyle: "long" })` printed `2024  24`; it now prints `2024 February 24`. This covers single dates, ranges, parts and parsing by pattern. A month that prints as a number is unchanged, as are other runtimes. On the affected runtimes, a year and month range within one year in Simplified Chinese prints as its two dates joined, not in the compact form.
