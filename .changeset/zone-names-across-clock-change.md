---
"@northguild/gmt": patch
---

`formatZonedRange` names both time zones when the clocks change inside a same-day range.

A range from 1:30 AM summer time to 3:00 AM winter time in London used to print `1:30 - 3:00 AM GMT`, which gives the start a zone name it does not have. It now prints `1:30 AM GMT+1 - 3:00 AM GMT`. The two passes of a repeated hour, which used to print as one time, now print as `1:30 AM GMT+1 - 1:30 AM GMT`.

Ranges whose two ends have the same zone name, and ranges without a `timeZoneName`, print as before.
