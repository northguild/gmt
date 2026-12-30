---
"@northguild/gmt": minor
---

**Breaking:** name the Easter reckoning. `easterSunday(year, computus)` now takes `"gregory"` or `"julian"` as a required second argument, and an `easterRelative` holiday rule needs `computus`. There is no default, because churches use both. Change `easterSunday(2024)` to `easterSunday(2024, "gregory")`, `easterSunday(2024, { computus: "julian" })` to `easterSunday(2024, "julian")`, and `"gregorian"` to `"gregory"`. A call or rule that names neither returns `""`, `[]`, `null` or `false`.

The `day` of a `fixed` or `calendarFixed` holiday rule can now count from the end of the month: `-1` is the last day, as in RFC 5545. A `calendarFixed` rule for `chinese` month `M12` day `-1` is the day before Chinese New Year, which is `2025-01-28` in 2025. A year whose month is too short for the number has no date.
