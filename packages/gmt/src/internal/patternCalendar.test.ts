import { patternCalendarOf } from "./patternCalendar";
import { parseDateWithPattern } from "../plain/parse/parseDateWithPattern";

describe("patternCalendarOf", () => {
  it.each`
    tag                      | expected
    ${"en"}                  | ${"gregory"}
    ${"en-u-ca"}             | ${"gregory"}
    ${"en-u-ca-iso8601"}     | ${"gregory"}
    ${"th-TH-u-ca-gregory"}  | ${"gregory"}
    ${"ar-SA-u-ca-gregory"}  | ${"gregory"}
    ${"th-TH"}               | ${null}
    ${"fa-IR"}               | ${null}
    ${"th-TH-u-ca-buddhist"} | ${"buddhist"}
    ${"en-u-ca-islamic"}     | ${null}
  `("reads $expected from '$tag'", ({ tag, expected }) => {
    expect(patternCalendarOf(tag)).toBe(expected);
  });

  it("reads the calendar of a tag once over many parses", () => {
    const locale = "en-GB-u-ca-gregory-x-once";
    const parse = (): string =>
      parseDateWithPattern("15/03/2024", "dd/MM/yyyy", locale);
    expect(parse()).toBe("2024-03-15");
    const read = vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions");
    const spy = vi.spyOn(Intl, "Locale");
    try {
      expect(parse()).toBe("2024-03-15");
      expect(read).not.toHaveBeenCalled();
      expect(spy).not.toHaveBeenCalled();
    } finally {
      read.mockRestore();
      spy.mockRestore();
    }
  });
});
