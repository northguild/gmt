---
"@northguild/gmt": patch
---

Print the right day for Hebrew dates where the runtime counts them wrongly.

Some runtimes count Hebrew dates wrongly before Hebrew year 1 (about 3761 BCE) and in the far future. ISO `-005000-06-15` printed as 14 Tamuz; it is 15 Tamuz. The format functions now print the true day, month and year on those runtimes, for single dates and ranges. Older runtimes (ICU 77, such as Node 22.22.0 and earlier) also miscounted some days in ordinary years: ISO `2045-12-04` printed as 24 Kislev; it is 25 Kislev. Those are fixed too. Runtimes without a fault are unchanged.
