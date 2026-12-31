# Polyfill and engine defects — § AL

Part of [js-temporal-polyfill-bugs.md](../js-temporal-polyfill-bugs.md), which explains the
format and indexes every section.

## AL. JavaScriptCore reads 1 Tevet of Hebrew year 0 as 30 Kislev (WebKit and Bun, engine)

**Defect.** ICU4C before 79.1 starts Hebrew year 0 a day late (ICU-23007): it is a day behind from 1 Tishri
(-003761-08-20) to 30 Kislev (-003761-11-16) and right again from 1 Tevet (-003761-11-17). JavaScriptCore works round it:
`isHebrewYear0ExtraKislevDay` in `Source/JavaScriptCore/runtime/temporal/core/CalendarICUBridge.cpp` (WebKit `main`
304ea53a3397) relabels ICU's 1 Tevet of year 0 as 30 Kislev. ICU has that day right with and without its mistake, so the
workaround makes -003761-11-17 wrong on every ICU and corrects no day. Compared with the arithmetic Hebrew calendar, for the
118 days from 1 Tishri to 29 Tevet of year 0:

| Engine | ICU | Days `Intl` has wrong | Days `Temporal` has wrong |
| --- | --- | --- | --- |
| Bun 1.5.0, Linux | 79.1 | none | -003761-11-17 |
| Bun 1.5.0, macOS 27.0.1 | 78.1 | the 89 days to 11-16 | the same 89 and 11-17 |
| WebKit 26.6, macOS 27.0.1 | the system's | the 89 days to 11-16 | the same 89 and 11-17 |
| WebKit 26.6, Linux (Ubuntu 24.04) | not read | the 89 days to 11-16 | the same 89 and 11-17 |

A check of the ICU version cannot replace it: another Mac whose ICU also reports 78.1 counts these days right. The 89 days
are ICU's own (D4, § C). Node 26.15.1's `Temporal` and the polyfill read all of them right; its `Intl` (ICU 78.3) has the 89
days wrong. On Bun for Linux, a scan of the first two and last two days of every Hebrew month from year -268000 to 272000,
and of every day of years -600 to 60 and 5700 to 5800, finds no other wrong day.

```js
const day = Temporal.PlainDate.from("-003761-11-17").withCalendar("hebrew");
[day.year, day.monthCode, day.day]; // WebKit 26.6 and Bun 1.5.0: [0, "M03", 30]; expected: [0, "M04", 1]
new Intl.DateTimeFormat("en-u-ca-hebrew", { dateStyle: "long", timeZone: "UTC" }).format(
  Date.parse("-003761-11-17T12:00:00Z"),
); // "1 Tevet 0"
```

**GMT.** No effect on the polyfill. On Bun's own `Temporal` on Linux, `formatDate` writes -003761-11-16 as "30 Kislev 0",
and `parseDateWithPattern` returns `""` for that text. The native-suite runner tags three `hebrewDates.test.ts` rows to this
section: that one on the `bun` leg, and two for the -003761-11-17 text on `webkit` and `webkit-macos`.

**Upstream.** Filed as WebKit [338044](https://bugs.webkit.org/show_bug.cgi?id=338044). The fix is to remove the
relabelling only. The same workaround also sets Kislev of year 0 to 30 days (`isHebrewYear0Kislev`) and the year to 384. Both
are right, and all four builds above report them, but an ICU without the fix counts 29 and 383. That part can go once every
ICU in use has the fix.
