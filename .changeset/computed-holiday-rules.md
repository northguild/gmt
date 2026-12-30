---
"@northguild/gmt": minor
---

Holiday rules can now follow any calendar in GMT, and any date that recurs on its own cycle. You give the rule the functions, so only the calendars you import are bundled.

- `computedFixed` takes `convertDate`, which reads a date's calendar year, and `buildDate`, which gives the holiday's ISO date in a year, or `""` when that year has none.
- `computedCycle` takes `nextDate`, which gives the first date on or after another.

```ts
holidayDates(
  {
    name: "Christmas",
    kind: "computedFixed",
    convertDate: convertDateToJulianCalendar,
    buildDate: (year) => buildDateFromJulianCalendarYear(year, "M12", 25),
  },
  2024,
); // ["2024-01-07"]

holidayDates(
  {
    name: "Galungan",
    kind: "computedCycle",
    nextDate: (from) =>
      buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, from),
  },
  2027,
); // ["2027-01-13", "2027-08-11"]
```

Write a Julian or Revised Julian holiday as `computedFixed`, as above, with that calendar's functions. `buildDate` must give a date of the calendar year it is asked for. When a holiday could be there unseen, the result is `[]` from `holidayDates` and `null` from `buildBusinessCalendar`. Rules with functions cannot be stored as JSON. To store them, store the dates `holidayDates` returns and use the `dates` kind.
