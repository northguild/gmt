---
"@northguild/gmt": patch
---

`intervalLengthDate`, `intervalLengthDateTime`, `formatRelativeDate` and `formatRelativeDateTime` now return a value at the first and last date of the range, `-271821-04-19` to `+275760-09-13`. Before, they returned `null` (the length functions) or `""` (the formatters) whenever the interval touched either end. For example, `intervalLengthDate("+275760-09-12", "+275760-09-13", "month")` now returns `0.03333333333333333`, one day of September's 30.

Day, week and time units work at both ends in every calendar. Month and year units work at both ends in `iso8601`, `gregory`, `buddhist`, `roc` and `japanese`. In any other calendar (`hebrew`, `chinese`, `islamic` and the rest), a month or year length is still `null` when one more whole month or year counted from the start falls after `+275760-09-13` and the interval is not an exact number of those units, because GMT cannot build that boundary.

`intervalLengthDate` in a non-ISO calendar now divides once instead of rounding twice, so a result can differ from before in its last digit. A few `chinese` and `dangi` year lengths are corrected to what the TC39 Temporal specification gives: from `2427-08-30` to `2428-08-25`, the year length was `1.01977` and is now `1.01972`.

The zoned, UTC and Unix length functions and `totalDuration` are unchanged. They follow Temporal, which throws at the last valid date, so they keep returning `null` there.
