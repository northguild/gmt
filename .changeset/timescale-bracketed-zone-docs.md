---
---

No release. The JSDoc of eight timescale functions (`toTAI`, `toTai64n`, `toTT`, `toTCG`, `toJ2000Seconds`, `toJulianDate`, `toJulianDateParts` and `toModifiedJulianDate`) said a bracketed zone is accepted. It now says what the functions do: an offset is required, and a string with a time zone or any other annotation returns the failure value. Behaviour is unchanged.
