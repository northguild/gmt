# Polyfill and engine defects — AK

Part of [js-temporal-polyfill-bugs.md](../js-temporal-polyfill-bugs.md), which explains the
format and indexes every section.

## AK. `PlainDate.from` matches an era after changing its case and stripping it (polyfill)

**Defect.** The Intl Era and Month Code proposal matches the `era` field exactly against the calendar's era codes and
aliases (CanonicalizeEraInCalendar, §4.1.2). Every code and alias in its Table 2 is lower case and at least two letters.
`temporal-polyfill` 1.0.9 first runs `normalizeEraName`: it decomposes the string (NFD), lower-cases it, deletes every
character outside `a`–`z` and `0`–`9`, then maps `bc` and `b` to `bce`, and `ad` and `a` to `ce`. It does this for every
calendar, so `REIWA`, ` reiwa`, `AD`, `a` and `b` all build a date. Node 26's built-in Temporal throws a `RangeError` for
each.

```js
Temporal.PlainDate.from({ calendar: "japanese", era: "REIWA", eraYear: 6, monthCode: "M03", day: 20 });
// temporal-polyfill 1.0.9: 2024-03-20[u-ca=japanese]; expected (Node 26): RangeError
Temporal.PlainDate.from({ calendar: "gregory", era: "a", eraYear: 5, monthCode: "M01", day: 1 });
// temporal-polyfill 1.0.9: 0005-01-01[u-ca=gregory]; expected (Node 26): RangeError
```

**GMT.** Workaround `D36`, probe-gated. Where the probe finds the defect, `buildCalendarDateFromEra` checks the era
against `^[a-z0-9]{2,}$` before it calls the polyfill, and returns `""` for any other string, as it does on native
Temporal. Inside that pattern the polyfill changes only `bc` and `ad`, which are Table 2 aliases, so the check never
refuses an era the standard accepts.

**Upstream.** [fullcalendar/temporal-polyfill#139](https://github.com/fullcalendar/temporal-polyfill/issues/139)
reports the letter case, the spaces and `AD`, and a follow-up comment the one-letter `a` and `b`. A release that matches the era exactly makes every `D36` probe pass;
the removal steps are in the temporalCompat README.
