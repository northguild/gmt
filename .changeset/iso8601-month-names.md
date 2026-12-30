---
"@northguild/gmt": patch
---

Print month names for the ISO 8601 calendar on Node 22.

Node 22.22.1 to 22.24.0 leave out every month name when the locale asks for the ISO 8601 calendar. `formatDate("2024-02-24", "en-u-ca-iso8601", { dateStyle: "long" })` printed `2024  24`; it now prints `2024 February 24`. This covers single dates, ranges, parts and parsing by pattern. A month that prints as a number is unchanged, as are other runtimes. On the affected runtimes, some date ranges are longer than on other runtimes: where the shortened form cannot be taken from the runtime, both dates are printed in full and joined, for example `2024 February 3 - 2024 March 4`.
