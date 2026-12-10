import { calendarZonedFixtures } from "../../test";
import { Temporal } from "../../internal/temporal";
import { battleTestTimeZones, localNoonBattleCases } from "../../test";
import { mockTemporalZonedDateTimeFromThrow } from "../../test/mocks";
import { intervalFromDurationZoned } from "./intervalFromDurationZoned";

// Local Jan 31 noon in each battle-test timeZone — used for overflow (month-end) tests.
const localJan31NoonBattleCases = battleTestTimeZones.map((timeZone) => ({
  timeZone,
  value: Temporal.ZonedDateTime.from({
    year: 2024,
    month: 1,
    day: 31,
    hour: 12,
    timeZone,
  }).toString(),
}));

describe("intervalFromDurationZoned", () => {
  it.each`
    value                               | duration   | anchor     | expected
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"P1D"}   | ${"start"} | ${{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-02T00:00:00+00:00[UTC]" }}
    ${"2024-01-02T00:00:00+00:00[UTC]"} | ${"P1D"}   | ${"end"}   | ${{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-02T00:00:00+00:00[UTC]" }}
    ${"2024-01-01T12:00:00+00:00[UTC]"} | ${"PT30M"} | ${"start"} | ${{ start: "2024-01-01T12:00:00+00:00[UTC]", end: "2024-01-01T12:30:00+00:00[UTC]" }}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"P0D"}   | ${"start"} | ${{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-01T00:00:00+00:00[UTC]" }}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"PT0S"}  | ${"end"}   | ${{ start: "2024-01-01T00:00:00+00:00[UTC]", end: "2024-01-01T00:00:00+00:00[UTC]" }}
  `(
    "returns $expected for $value with duration $duration anchored at $anchor",
    ({ value, duration, anchor, expected }) => {
      expect(intervalFromDurationZoned(value, duration, anchor)).toEqual(
        expected,
      );
    },
  );

  for (const { timeZone, value } of localNoonBattleCases) {
    it(`preserves battle-test timeZone ${timeZone} for both endpoints`, () => {
      const result = intervalFromDurationZoned(value, "PT1H", "start");
      expect(result).not.toBeNull();
      expect(result?.start.endsWith(`[${timeZone}]`)).toBe(true);
      expect(result?.end.endsWith(`[${timeZone}]`)).toBe(true);
    });
  }

  for (const { timeZone, value } of localJan31NoonBattleCases) {
    it(`clamps out-of-range results with the default overflow (constrain) across battle-test timeZone ${timeZone}`, () => {
      const result = intervalFromDurationZoned(value, "P1M", "start");
      expect(result).not.toBeNull();
      expect(result?.end.startsWith("2024-02-29T12:00:00")).toBe(true);
      expect(result?.end.endsWith(`[${timeZone}]`)).toBe(true);
    });

    it(`returns null when overflow is reject and the result is out of range across battle-test timeZone ${timeZone}`, () => {
      expect(
        intervalFromDurationZoned(value, "P1M", "start", {
          overflow: "reject",
        }),
      ).toBeNull();
    });
  }

  // disambiguation: fall-back overlap (span end lands on an ambiguous local time)
  it.each`
    value                                               | disambiguation  | expectedEnd
    ${"2024-11-02T01:30:00-04:00[America/New_York]"}    | ${undefined}    | ${"2024-11-03T01:30:00-04:00[America/New_York]"}
    ${"2024-11-02T01:30:00-04:00[America/New_York]"}    | ${"compatible"} | ${"2024-11-03T01:30:00-04:00[America/New_York]"}
    ${"2024-11-02T01:30:00-04:00[America/New_York]"}    | ${"earlier"}    | ${"2024-11-03T01:30:00-04:00[America/New_York]"}
    ${"2024-11-02T01:30:00-04:00[America/New_York]"}    | ${"later"}      | ${"2024-11-03T01:30:00-05:00[America/New_York]"}
    ${"2024-11-02T01:30:00-04:00[America/New_York]"}    | ${"reject"}     | ${null}
    ${"2024-04-06T01:45:00+11:00[Australia/Lord_Howe]"} | ${"earlier"}    | ${"2024-04-07T01:45:00+11:00[Australia/Lord_Howe]"}
    ${"2024-04-06T01:45:00+11:00[Australia/Lord_Howe]"} | ${"later"}      | ${"2024-04-07T01:45:00+10:30[Australia/Lord_Howe]"}
  `(
    "resolves fall-back overlap for $value + P1D with disambiguation $disambiguation to $expectedEnd",
    ({ value, disambiguation, expectedEnd }) => {
      const options =
        disambiguation === undefined ? undefined : { disambiguation };
      const result = intervalFromDurationZoned(value, "P1D", "start", options);

      if (expectedEnd === null) {
        expect(result).toBeNull();
      } else {
        expect(result).toEqual({ start: value, end: expectedEnd });
      }
    },
  );

  // Temporal §6.5.5 AddZonedDateTime: a time-only duration is exact time, so disambiguation never
  // re-resolves the computed endpoint.
  it.each`
    value                                            | duration   | anchor     | disambiguation | expected
    ${"2024-11-03T00:30:00-04:00[America/New_York]"} | ${"PT1H"}  | ${"start"} | ${"later"}     | ${{ start: "2024-11-03T00:30:00-04:00[America/New_York]", end: "2024-11-03T01:30:00-04:00[America/New_York]" }}
    ${"2024-11-03T00:30:00-04:00[America/New_York]"} | ${"PT1H"}  | ${"start"} | ${"reject"}    | ${{ start: "2024-11-03T00:30:00-04:00[America/New_York]", end: "2024-11-03T01:30:00-04:00[America/New_York]" }}
    ${"2024-11-03T01:30:00-05:00[America/New_York]"} | ${"PT10M"} | ${"start"} | ${"earlier"}   | ${{ start: "2024-11-03T01:30:00-05:00[America/New_York]", end: "2024-11-03T01:40:00-05:00[America/New_York]" }}
    ${"2024-11-03T01:40:00-05:00[America/New_York]"} | ${"PT10M"} | ${"end"}   | ${"earlier"}   | ${{ start: "2024-11-03T01:30:00-05:00[America/New_York]", end: "2024-11-03T01:40:00-05:00[America/New_York]" }}
  `(
    "builds $expected from $value, $duration anchored at $anchor with disambiguation $disambiguation in exact time",
    ({ value, duration, anchor, disambiguation, expected }) => {
      expect(
        intervalFromDurationZoned(value, duration, anchor, { disambiguation }),
      ).toEqual(expected);
    },
  );

  // spring-forward gap: Temporal §6.5.5 AddZonedDateTime resolves the computed endpoint's
  // intermediate wall clock (date moved, time kept) with the caller's disambiguation — "earlier"
  // shifts back by the gap length, "compatible"/"later" forward, "reject" gives null. Anchor "end"
  // subtracts the duration. Apia's 2011-12-30 was skipped whole (a 24-hour gap), so "compatible"
  // from the end anchor lands on the anchor itself: an empty interval.
  it.each`
    value                                               | anchor     | disambiguation  | expected
    ${"2024-03-09T02:30:00-05:00[America/New_York]"}    | ${"start"} | ${undefined}    | ${{ start: "2024-03-09T02:30:00-05:00[America/New_York]", end: "2024-03-10T03:30:00-04:00[America/New_York]" }}
    ${"2024-03-09T02:30:00-05:00[America/New_York]"}    | ${"start"} | ${"compatible"} | ${{ start: "2024-03-09T02:30:00-05:00[America/New_York]", end: "2024-03-10T03:30:00-04:00[America/New_York]" }}
    ${"2024-03-09T02:30:00-05:00[America/New_York]"}    | ${"start"} | ${"earlier"}    | ${{ start: "2024-03-09T02:30:00-05:00[America/New_York]", end: "2024-03-10T01:30:00-05:00[America/New_York]" }}
    ${"2024-03-09T02:30:00-05:00[America/New_York]"}    | ${"start"} | ${"later"}      | ${{ start: "2024-03-09T02:30:00-05:00[America/New_York]", end: "2024-03-10T03:30:00-04:00[America/New_York]" }}
    ${"2024-03-09T02:30:00-05:00[America/New_York]"}    | ${"start"} | ${"reject"}     | ${null}
    ${"2024-03-11T02:30:00-04:00[America/New_York]"}    | ${"end"}   | ${"compatible"} | ${{ start: "2024-03-10T03:30:00-04:00[America/New_York]", end: "2024-03-11T02:30:00-04:00[America/New_York]" }}
    ${"2024-03-11T02:30:00-04:00[America/New_York]"}    | ${"end"}   | ${"earlier"}    | ${{ start: "2024-03-10T01:30:00-05:00[America/New_York]", end: "2024-03-11T02:30:00-04:00[America/New_York]" }}
    ${"2024-03-11T02:30:00-04:00[America/New_York]"}    | ${"end"}   | ${"later"}      | ${{ start: "2024-03-10T03:30:00-04:00[America/New_York]", end: "2024-03-11T02:30:00-04:00[America/New_York]" }}
    ${"2024-03-11T02:30:00-04:00[America/New_York]"}    | ${"end"}   | ${"reject"}     | ${null}
    ${"2024-10-05T02:15:00+10:30[Australia/Lord_Howe]"} | ${"start"} | ${"earlier"}    | ${{ start: "2024-10-05T02:15:00+10:30[Australia/Lord_Howe]", end: "2024-10-06T01:45:00+10:30[Australia/Lord_Howe]" }}
    ${"2024-10-05T02:15:00+10:30[Australia/Lord_Howe]"} | ${"start"} | ${"later"}      | ${{ start: "2024-10-05T02:15:00+10:30[Australia/Lord_Howe]", end: "2024-10-06T02:45:00+11:00[Australia/Lord_Howe]" }}
    ${"2024-10-05T02:15:00+10:30[Australia/Lord_Howe]"} | ${"start"} | ${"reject"}     | ${null}
    ${"2011-12-29T12:00:00-10:00[Pacific/Apia]"}        | ${"start"} | ${"earlier"}    | ${{ start: "2011-12-29T12:00:00-10:00[Pacific/Apia]", end: "2011-12-29T12:00:00-10:00[Pacific/Apia]" }}
    ${"2011-12-29T12:00:00-10:00[Pacific/Apia]"}        | ${"start"} | ${"later"}      | ${{ start: "2011-12-29T12:00:00-10:00[Pacific/Apia]", end: "2011-12-31T12:00:00+14:00[Pacific/Apia]" }}
    ${"2011-12-31T12:00:00+14:00[Pacific/Apia]"}        | ${"end"}   | ${"compatible"} | ${{ start: "2011-12-31T12:00:00+14:00[Pacific/Apia]", end: "2011-12-31T12:00:00+14:00[Pacific/Apia]" }}
    ${"2011-12-31T12:00:00+14:00[Pacific/Apia]"}        | ${"end"}   | ${"earlier"}    | ${{ start: "2011-12-29T12:00:00-10:00[Pacific/Apia]", end: "2011-12-31T12:00:00+14:00[Pacific/Apia]" }}
    ${"2011-12-31T12:00:00+14:00[Pacific/Apia]"}        | ${"end"}   | ${"reject"}     | ${null}
  `(
    "builds $expected for the spring-forward gap from $value + P1D anchored at $anchor with disambiguation $disambiguation",
    ({ value, anchor, disambiguation, expected }) => {
      const options =
        disambiguation === undefined ? undefined : { disambiguation };
      expect(intervalFromDurationZoned(value, "P1D", anchor, options)).toEqual(
        expected,
      );
    },
  );

  // `offset` was removed in 1.16.0: the end's wall clock is resolved from a plain date-time, which
  // has no UTC offset for it to act on. Passing it is a type error, and a JavaScript caller's stray
  // property changes nothing.
  it("treats the removed offset option as a type error and ignores it at runtime", () => {
    expect(
      intervalFromDurationZoned(
        "2024-11-02T01:30:00-04:00[America/New_York]",
        "P1D",
        "start",
        // @ts-expect-error -- `offset` was removed in 1.16.0
        { disambiguation: "later", offset: "reject" },
      ),
    ).toEqual({
      start: "2024-11-02T01:30:00-04:00[America/New_York]",
      end: "2024-11-03T01:30:00-05:00[America/New_York]",
    });
  });

  it.each`
    value                               | duration   | anchor
    ${"2024-01-05T00:00:00+00:00[UTC]"} | ${"-P10D"} | ${"start"}
    ${"2024-01-05T00:00:00+00:00[UTC]"} | ${"-P10D"} | ${"end"}
  `(
    "returns null when $duration anchored at $anchor inverts the span from $value",
    ({ value, duration, anchor }) => {
      expect(intervalFromDurationZoned(value, duration, anchor)).toBeNull();
    },
  );

  it.each`
    value                    | duration | anchor
    ${"invalid"}             | ${"P1D"} | ${"start"}
    ${"2024-01-01T00:00:00"} | ${"P1D"} | ${"start"}
    ${123}                   | ${"P1D"} | ${"start"}
    ${null}                  | ${"P1D"} | ${"start"}
  `("returns null for invalid value $value", ({ value, duration, anchor }) => {
    expect(
      intervalFromDurationZoned(value as never, duration, anchor),
    ).toBeNull();
  });

  it.each`
    value                               | duration       | anchor     | label
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"not-a-dur"} | ${"start"} | ${"'not-a-dur'"}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${""}          | ${"start"} | ${"''"}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${123}         | ${"start"} | ${"123"}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${null}        | ${"start"} | ${"null"}
  `(
    "returns null for invalid duration $label",
    ({ value, duration, anchor }) => {
      expect(
        intervalFromDurationZoned(value, duration as never, anchor),
      ).toBeNull();
    },
  );

  it.each`
    value                               | duration | anchor       | label
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"P1D"} | ${"middle"}  | ${"'middle'"}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"P1D"} | ${""}        | ${"''"}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"P1D"} | ${null}      | ${"null"}
    ${"2024-01-01T00:00:00+00:00[UTC]"} | ${"P1D"} | ${undefined} | ${"undefined"}
  `("returns null for invalid anchor $label", ({ value, duration, anchor }) => {
    expect(
      intervalFromDurationZoned(value, duration, anchor as never),
    ).toBeNull();
  });

  it("returns null when Temporal.ZonedDateTime.from throws", () => {
    mockTemporalZonedDateTimeFromThrow();
    expect(
      intervalFromDurationZoned(
        "2024-01-01T00:00:00+00:00[UTC]",
        "P1D",
        "start",
      ),
    ).toBeNull();
  });
  // An RFC 9557 calendar-annotated value is valid, and the span is built in its calendar.
  // Native Temporal (Chromium 153): 2024-01-01T00:00Z[UTC][u-ca=hebrew] + P1M is
  // 2024-01-30T00:00Z (20 Tevet 5784 to 20 Shevat), and - P1M is 2023-12-03T00:00Z.
  it.each`
    anchor     | expected
    ${"start"} | ${{ start: "2024-01-01T00:00:00+00:00[UTC][u-ca=hebrew]", end: "2024-01-30T00:00:00+00:00[UTC][u-ca=hebrew]" }}
    ${"end"}   | ${{ start: "2023-12-03T00:00:00+00:00[UTC][u-ca=hebrew]", end: "2024-01-01T00:00:00+00:00[UTC][u-ca=hebrew]" }}
  `(
    "returns $expected for a hebrew-annotated value with P1M anchored at $anchor",
    ({ anchor, expected }) => {
      expect(
        intervalFromDurationZoned(
          "2024-01-01T00:00:00+00:00[UTC][u-ca=hebrew]",
          "P1M",
          anchor,
        ),
      ).toEqual(expected);
    },
  );
});

// ---------------------------------------------------------------------------------------------
// E7 (issue #152). Single calendar-tagged input, so no D5 pair policy applies — but the R1
// rebuild fix does. Every expected value produced by running temporal-polyfill 1.0.8.
// ---------------------------------------------------------------------------------------------
describe("intervalFromDurationZoned with GMT calendar-annotated values", () => {
  const H = calendarZonedFixtures.hebrewLeapMonth;
  const J = calendarZonedFixtures.japaneseEraFold;

  it("anchors at the start and re-derives the end in the same calendar", () => {
    expect(intervalFromDurationZoned(H.adarI15NewYork, "P1M", "start")).toEqual(
      {
        start: H.adarI15NewYork,
        end: H.adar15NewYork,
      },
    );
  });

  it("anchors at the end and re-derives the start in the same calendar", () => {
    expect(intervalFromDurationZoned(H.adar15NewYork, "P1M", "end")).toEqual({
      start: H.adarI15NewYork,
      end: H.adar15NewYork,
    });
  });

  it("re-derives a changed era on the computed endpoint", () => {
    expect(
      intervalFromDurationZoned(J.heisei31_0405Casablanca, "P1M", "start"),
    ).toEqual({
      start: J.heisei31_0405Casablanca,
      end: J.reiwa1_0505CasablancaEarlier,
    });
  });

  // R1 regression: before E7 this function rebuilt through
  // `${zdt.toPlainDateTime()}[${tz}]`, which emits Temporal's forbidden segment ordering once the
  // value carries a calendar — every non-"compatible" disambiguation would return null.
  it.each`
    disambiguation  | expected
    ${"compatible"} | ${"2019-05-05T02:30:00+01:00[Africa/Casablanca][u-ca=japanese]"}
    ${"earlier"}    | ${"2019-05-05T02:30:00+01:00[Africa/Casablanca][u-ca=japanese]"}
    ${"later"}      | ${"2019-05-05T02:30:00+00:00[Africa/Casablanca][u-ca=japanese]"}
  `(
    "resolves the Casablanca fold to $expected with disambiguation $disambiguation",
    ({ disambiguation, expected }) => {
      expect(
        intervalFromDurationZoned(J.heisei31_0405Casablanca, "P1M", "start", {
          disambiguation,
        }),
      ).toEqual({ start: J.heisei31_0405Casablanca, end: expected });
    },
  );

  it('returns null for disambiguation "reject" on the Casablanca fold', () => {
    expect(
      intervalFromDurationZoned(J.heisei31_0405Casablanca, "P1M", "start", {
        disambiguation: "reject",
      }),
    ).toBeNull();
  });

  it.each`
    value                                                         | reason
    ${"5784-06-15T14:30:00-05:00[America/New_York][u-ca=hebrew]"} | ${"-05:00 is not New York's offset on ISO 5784-06-15"}
    ${"2024-13-15T14:30:00-05:00[America/New_York][u-ca=hebrew]"} | ${"ISO month 13 (the digits are ISO)"}
  `("returns null for $value ($reason)", ({ value }) => {
    expect(intervalFromDurationZoned(value, "P1D", "start")).toBeNull();
  });
});

describe("intervalFromDurationZoned at the maximum instant", () => {
  it.each`
    value                                               | duration | anchor     | expected
    ${"+275760-09-12T10:00:00+10:00[Australia/Sydney]"} | ${"P1D"} | ${"start"} | ${{ start: "+275760-09-12T10:00:00+10:00[Australia/Sydney]", end: "+275760-09-13T10:00:00+10:00[Australia/Sydney]" }}
    ${"+275760-09-13T10:00:00+10:00[Australia/Sydney]"} | ${"P1D"} | ${"end"}   | ${{ start: "+275760-09-12T10:00:00+10:00[Australia/Sydney]", end: "+275760-09-13T10:00:00+10:00[Australia/Sydney]" }}
  `(
    "builds $duration from $value anchored at $anchor",
    ({ value, duration, anchor, expected }) => {
      expect(intervalFromDurationZoned(value, duration, anchor)).toEqual(
        expected,
      );
    },
  );
});

// S5: the calendar part of the span follows NonISODateAdd. Values: Chromium 153 native
// `start.add(duration)` / `end.subtract(duration)` in the calendar.
describe("intervalFromDurationZoned in non-ISO calendars (CORE-6)", () => {
  it.each`
    value                                                      | duration | anchor     | expected                                                                                                                            | reason
    ${"1000-01-31T00:00:00+00:00[UTC][u-ca=buddhist]"}         | ${"P1M"} | ${"start"} | ${{ start: "1000-01-31T00:00:00+00:00[UTC][u-ca=buddhist]", end: "1000-02-28T00:00:00+00:00[UTC][u-ca=buddhist]" }}                 | ${"proleptic buddhist: ISO 1000 has no Feb 29"}
    ${"+275760-08-14T00:00:00-12:00[Etc/GMT+12][u-ca=hebrew]"} | ${"P1M"} | ${"start"} | ${{ start: "+275760-08-14T00:00:00-12:00[Etc/GMT+12][u-ca=hebrew]", end: "+275760-09-12T00:00:00-12:00[Etc/GMT+12][u-ca=hebrew]" }} | ${"hebrew near the maximum"}
    ${"-271820-05-23T12:00:00+00:00[UTC][u-ca=islamic-civil]"} | ${"P1Y"} | ${"end"}   | ${{ start: "-271821-06-03T12:00:00+00:00[UTC][u-ca=islamic-civil]", end: "-271820-05-23T12:00:00+00:00[UTC][u-ca=islamic-civil]" }} | ${"range limit near the minimum"}
  `(
    "builds $expected from $value, $duration and anchor $anchor ($reason)",
    ({ value, duration, anchor, expected }) => {
      expect(intervalFromDurationZoned(value, duration, anchor)).toEqual(
        expected,
      );
    },
  );
});

// Temporal GetOption converts an option to a string once (ToString, after the one Get), so an
// option given as an object is asked for its value once, and that answer is both checked and used.
// A 1-day interval from 01:30 on 2 November 2024 in New York lands on 01:30 on 3 November, which
// the fall-back overlap has twice: "later" is the second, at -05:00, and "earlier" the first, at
// -04:00. From 31 January, 1 month under "reject" has no 31 February, and under "constrain" lands
// on 29 February.
describe("intervalFromDurationZoned with an option that is an object", () => {
  function answering(first: string, second: string) {
    const option = {
      coercions: 0,
      toString() {
        option.coercions += 1;
        return option.coercions === 1 ? first : second;
      },
    };
    return option;
  }

  it("returns the sentinel for disambiguation given as an object, and never calls its toString()", () => {
    const disambiguation = answering("later", "earlier");
    const options = { disambiguation };
    const out = intervalFromDurationZoned(
      "2024-11-02T01:30:00-04:00[America/New_York]",
      "P1D",
      "start",
      options as never,
    );
    expect({ out, coercions: disambiguation.coercions }).toEqual({
      out: null,
      coercions: 0,
    });
  });

  it("returns the sentinel for overflow given as an object, and never calls its toString()", () => {
    const overflow = answering("constrain", "reject");
    const options = { overflow, disambiguation: "later" };
    const out = intervalFromDurationZoned(
      "2024-01-31T12:00:00-05:00[America/New_York]",
      "P1M",
      "start",
      options as never,
    );
    expect({ out, coercions: overflow.coercions }).toEqual({
      out: null,
      coercions: 0,
    });
  });
});

// Expected values: instants fixed by the offsets; the strings keep the calendar annotation. The
// four chinese or dangi month rows come from native Temporal (V8, ICU4X), Node v26.12.1 with
// --harmony-temporal.
describe("intervalFromDurationZoned in the chinese and dangi calendars", () => {
  it("ends a chinese month after its start over the leap month", () => {
    expect(
      intervalFromDurationZoned(
        "1917-03-23T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
        "P1M",
        "start",
      ),
    ).toEqual({
      start: "1917-03-23T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
      end: "1917-04-21T00:00:00+08:00[Asia/Shanghai][u-ca=chinese]",
    });
  });

  it("ends a dangi month after its start", () => {
    expect(
      intervalFromDurationZoned(
        "2017-05-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
        "P1M",
        "start",
      ),
    ).toEqual({
      start: "2017-05-01T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
      end: "2017-05-31T00:00:00+09:00[Asia/Seoul][u-ca=dangi]",
    });
  });

  it("ends a dangi year after its start", () => {
    expect(
      intervalFromDurationZoned(
        "2017-01-28T12:00:00+09:00[Asia/Seoul][u-ca=dangi]",
        "P1Y",
        "start",
      ),
    ).toEqual({
      start: "2017-01-28T12:00:00+09:00[Asia/Seoul][u-ca=dangi]",
      end: "2018-02-16T12:00:00+09:00[Asia/Seoul][u-ca=dangi]",
    });
  });
});
