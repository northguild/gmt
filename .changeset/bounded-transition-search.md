---
"@northguild/gmt": patch
---

A search for a time zone's next or previous clock change now stops at the end of the span you ask about. Before, GMT let Temporal search on, up to three years past today or back to 1843, and then dropped what lay outside the span. In a zone with no change near the start, that took thousands of `Intl.DateTimeFormat` reads. Answers are the same as before.

The gain is largest the first time a process asks about a zone. Over 418 zones and 263 years, the dearest first call of `getDstTransitions` now takes about 200 formatter reads, where it took about 4,300. The first call for `America/Boa_Vista` in 1843 went from about 18 ms of CPU to about 2 ms in Cloudflare's runtime.

- Faster on repeated calls too: `getDstTransitions` in a zone without summer time (`America/Fortaleza`, 0.022 ms to 0.007 ms) and `bucketRange` anchored in 1900 (365-day buckets in `Europe/London`, 10.5 ms to 4.4 ms).
- Slower on repeated calls in a zone with summer time, by hundredths of a millisecond: `getDstTransitions` for `Europe/London` goes from 0.015 ms to 0.022 ms, and `operatingTimeBetween` over ten years from 0.42 ms to 0.50 ms. `intervalCountZoned` and `intervalOverlappingDaysZoned` over several years take 1.2 to 1.6 times as long.
- A search over more than three years still goes to Temporal whole, so its cost does not change.

The full `@northguild/gmt` import grows by 1.2 kB minified and 0.4 kB gzipped (629.6 kB to 630.8 kB, and 189.2 kB to 189.6 kB). An import that never searches for a clock change does not grow.
