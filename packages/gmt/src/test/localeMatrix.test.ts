import { Temporal } from "../internal/temporal";
import {
  localeZonedDateTimeInputByLocale,
  localeZonedRangeInputByLocale,
  MustTestLocales,
  MustTestLocaleTimezones,
} from "./localeMatrix";

describe("locale matrix zoned inputs", () => {
  it.each(Object.values(MustTestLocales).map((locale) => ({ locale })))(
    "zoned input for $locale parses with offset reject and sits in its zone",
    ({ locale }) => {
      const zone = MustTestLocaleTimezones[locale];
      const value = localeZonedDateTimeInputByLocale[locale];
      const parsed = Temporal.ZonedDateTime.from(value, { offset: "reject" });
      expect(parsed.timeZoneId).toBe(zone);
      expect(parsed.toPlainDateTime().toString()).toBe("2024-02-03T14:30:45");
    },
  );

  it.each(Object.values(MustTestLocales).map((locale) => ({ locale })))(
    "zoned range for $locale parses with offset reject and ends at 16:46:15",
    ({ locale }) => {
      const range = localeZonedRangeInputByLocale[locale];
      const start = Temporal.ZonedDateTime.from(range.start, {
        offset: "reject",
      });
      const end = Temporal.ZonedDateTime.from(range.end, { offset: "reject" });
      expect(start.toPlainDateTime().toString()).toBe("2024-02-03T14:30:45");
      expect(end.toPlainDateTime().toString()).toBe("2024-02-03T16:46:15");
      expect(end.offset).toBe(start.offset);
    },
  );
});
