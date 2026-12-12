---
"@northguild/gmt": minor
---

`engines` now names the first release of each Node line on which the whole test suite passes: Node 22.23.4 or a later 22.x, 24.22.1 or a later 24.x, or 26.11.0 or later (Node 27 and up included). CI now runs each of these exact releases as well as the newest of each line.

Older releases ship older time zone and locale data. On Node 22.16.0 (tz 2025b, ICU 77.1), `getTimeZoneOffset("America/Vancouver", "2026-11-01T09:00:00Z")` answers `-08:00`. British Columbia kept summer time, so the answer is `-07:00`. GMT reads zone data from the runtime and cannot correct it.

**Breaking changes**

| Before                               | After                                                   |
| ------------------------------------ | ------------------------------------------------------- |
| Node 22.16.0 to 22.23.3              | outside `engines`; upgrade to 22.23.4 or a later 22.x   |
| Node 24.0.0 to 24.22.0               | outside `engines`; upgrade to 24.22.1 or a later 24.x   |
| Node 26.0.0 to 26.10.0               | outside `engines`; upgrade to 26.11.0 or later          |
| Node 23 and 25                       | outside `engines`; upgrade to 24.22.1 or 26.11.0, or later |
