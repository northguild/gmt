# Polyfill and engine defects — § AL

Part of [js-temporal-polyfill-bugs.md](../js-temporal-polyfill-bugs.md), which explains the
format and indexes every section.

## AL. JavaScriptCore reads 1 Tevet of Hebrew year 0 as 30 Kislev (Bun, engine)

**Defect.** ICU4C before 79.1 gets the length of the months around Hebrew year 0 wrong (ICU-23007), and JavaScriptCore
works round it: `isHebrewYear0ExtraKislevDay` in `Source/JavaScriptCore/runtime/temporal/core/CalendarICUBridge.cpp`
(WebKit `main` 304ea53a3397) relabels 1 Tevet of year 0 as 30 Kislev. It does not check the ICU version. Bun 1.5.0 ships
ICU 79.1, which counts these months right, so there the workaround makes the wrong day: -003761-11-16 and
-003761-11-17 both read as 30 Kislev. The same Bun's `Intl` prints 17 November as 1 Tevet, and Node 26.15.1 and the
polyfill read it right. A scan of the first two and last two days of every Hebrew month from year -268000 to 272000, and
of every day of years -600 to 60 and 5700 to 5800, finds no other wrong day.

```js
const day = Temporal.PlainDate.from("-003761-11-17").withCalendar("hebrew");
[day.year, day.monthCode, day.day]; // Bun 1.5.0: [0, "M03", 30]; expected: [0, "M04", 1]
new Intl.DateTimeFormat("en-u-ca-hebrew", { dateStyle: "long", timeZone: "UTC" }).format(
  Date.parse("-003761-11-17T12:00:00Z"),
); // "1 Tevet 0"
```

**GMT.** No effect on the polyfill. On Bun's own `Temporal`, `formatDate` writes -003761-11-16 as "30 Kislev 0", and
`parseDateWithPattern` returns `""` for that text. It is the only date affected. The native-suite runner tags one
`hebrewDates.test.ts` row to this section on the `bun` leg.

**Upstream.** Filed as WebKit [338044](https://bugs.webkit.org/show_bug.cgi?id=338044): apply the workaround only when the ICU in use is older than 79.
