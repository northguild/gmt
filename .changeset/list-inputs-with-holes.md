---
"@northguild/gmt": patch
---

A list with a hole in it, such as `[6, , 7]`, is now read as the same list with `undefined` in that place, so it is invalid input. Before, the hole was skipped. This affects:

- the `weekend` of a business calendar: `buildBusinessCalendar` returns `null` and `isValidBusinessCalendar` returns `false`, and so does every function that takes the calendar
- the unit list of `diffDate`, `diffDateTime`, `diffTime`, `diffZoned`, `diffUtc`, `diffUnix` and the `getLargest*DurationUnit` functions
- the point list of the `intervalSplitAt*` functions and the interval list of the `intervalXorAll*` functions

A huge sparse `weekend` list, or cron field list, is now refused at once. Before, the first could hang and the second could end the process.
