---
"@northguild/gmt": patch
---

A search for a time zone's next or previous clock change now stops at the end of the span you ask about. Before, GMT let Temporal search on, up to three years past today or back to 1843, and then dropped what lay outside the span. In a zone with no change near the start, that took thousands of `Intl.DateTimeFormat` reads. Answers are the same as before.

The gain is largest the first time a process asks about a zone. Over 418 zones and 263 years, the dearest first call of `getDstTransitions` now takes 195 formatter reads, where it took 4,334. The average first call takes 37, where it took 434.

- Faster on repeated calls too: `getDstTransitions` in a zone without summer time (`America/Fortaleza`, 0.013 ms to 0.004 ms) and `bucketRange` anchored in 1900 (365-day buckets in `Europe/London`, 10 ms to 3 ms).
- Slower on repeated calls in a zone with summer time, by hundredths of a millisecond: `getDstTransitions` for `Europe/London` goes from 0.010 ms to 0.014 ms, and `operatingTimeBetween` over ten years takes 1.2 to 1.3 times as long. `intervalCountZoned` and `intervalOverlappingDaysZoned` over one to ten years take 1.1 to 1.5 times as long.
- A search over more than three years still goes to Temporal whole, so its cost does not change.

The full `@northguild/gmt` import grows by 1.2 kB minified and 0.4 kB gzipped (629.6 kB to 630.8 kB, and 189.2 kB to 189.6 kB). An import that never searches for a clock change does not grow.
