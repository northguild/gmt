import { Temporal } from "@northguild/gmt";
import { areZonedEqual } from "@northguild/gmt/zoned/compare";
import { getTimeZones } from "@northguild/gmt/zoned/get";
import canadaZones from "./canada-zones.json";
import {
  daylightSavingBetween,
  embeddedRuleShift,
  namesAt,
  regionName,
  regionOfZone,
  transitionsByYear,
  updateLag,
  winterSpan,
  zonesChangingWith,
} from "./clock-change-implications";
import {
  changeDays,
  epochOf,
  longName,
  offsetAt,
} from "./tz-sampling.test-helper";
import usZones from "./us-region-zones.json";

const YEAR = 2026;
const REFERENCE = "America/New_York";
const referenceDays = changeDays(REFERENCE, YEAR);

describe("zonesChangingWith", () => {
  const result = zonesChangingWith(REFERENCE, YEAR);

  it("matches the zones whose independently sampled change days equal the reference's", () => {
    const expected = getTimeZones().filter(
      (zone) => changeDays(zone, YEAR).join() === referenceDays.join(),
    );
    expect(result.matching.map((m) => m.zone).sort()).toEqual(expected.sort());
    expect(result.total).toBe(getTimeZones().length);
  });

  it("counts the US and Canadian groups as the page's zone lists do", () => {
    const sharing = (list: readonly string[]): number =>
      list.filter((zone) =>
        result.matching.some(
          (m) =>
            m.zone === zone ||
            areZonedEqual(
              `2026-07-01T12:00:00[${m.zone}]`,
              `2026-07-01T12:00:00[${zone}]`,
            ),
        ),
      ).length;
    const inRegion = (region: string): number =>
      result.matching.filter((m) => m.region === region).length;
    const usChanging = usZones.zones.filter(
      (zone) => changeDays(zone, YEAR).join() === referenceDays.join(),
    );
    const caChanging = canadaZones.zones.filter(
      (zone) => changeDays(zone, YEAR).join() === referenceDays.join(),
    );
    expect(sharing(usChanging)).toBe(usChanging.length);
    expect(sharing(caChanging)).toBe(caChanging.length);
    expect(inRegion("US")).toBeGreaterThanOrEqual(
      usChanging.length > 0 ? 1 : 0,
    );
    const regions = new Set(result.matching.map((m) => m.region));
    expect([...regions].reduce((sum, r) => sum + inRegion(r), 0)).toBe(
      result.matching.length,
    );
  });

  it("reports the reference's local change dates", () => {
    expect(result.dates).toHaveLength(referenceDays.length);
    for (const date of result.dates) expect(referenceDays).toContain(date);
  });

  it("matches no zone against a reference with no changes", () => {
    expect(zonesChangingWith("Asia/Tokyo", YEAR).matching).toEqual([]);
  });
});

describe("regionOfZone", () => {
  it("gives every zone exactly one country", () => {
    for (const zone of getTimeZones())
      expect(regionOfZone(zone)).toMatch(/^[A-Z]{2}$/);
  });

  it("names a region in English and throws for a zone with no country", () => {
    expect(regionName("CA")).toBe("Canada");
    expect(() => regionOfZone("Not/AZone")).toThrow(/no country/);
  });
});

describe("winterSpan", () => {
  it("counts the days between the last change of the year and the first of the next", () => {
    const span = winterSpan(REFERENCE, YEAR);
    const from = changeDays(REFERENCE, YEAR).at(-1) ?? "";
    const to = changeDays(REFERENCE, YEAR + 1)[0] ?? "";
    expect(span).not.toBeNull();
    expect(span?.from).toBe(from);
    expect(span?.to).toBe(to);
    expect(span?.days).toBe(Temporal.PlainDate.from(from).until(to).days);
    expect(span?.daysInYear).toBe(
      Temporal.PlainDate.from(`${YEAR}-01-01`).daysInYear,
    );
  });

  it("is null for a zone that does not change", () => {
    expect(winterSpan("Asia/Tokyo", YEAR)).toBeNull();
  });
});

describe("namesAt", () => {
  const instant = "2027-01-15T20:00:00Z";
  const epoch = epochOf(instant);

  it("names each zone as an independent Intl reading does", () => {
    const zones = ["America/Vancouver", "America/Los_Angeles"];
    namesAt(zones, instant).forEach((name, i) => {
      const zone = zones[i] ?? "";
      expect(name.zone).toBe(zone);
      expect(name.long).toBe(longName(zone, epoch));
      const minutes = offsetAt(zone, epoch);
      const sign = minutes < 0 ? "-" : "+";
      const abs = Math.abs(minutes);
      expect(name.offset).toBe(
        `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`,
      );
    });
  });
});

describe("daylightSavingBetween", () => {
  it("agrees with the offsets an independent reading finds", () => {
    const zone = "America/Vancouver";
    for (const row of daylightSavingBetween(zone, [2025, 2026, 2027])) {
      const january = offsetAt(zone, epochOf(`${row.year}-01-15T12:00:00Z`));
      const july = offsetAt(zone, epochOf(`${row.year}-07-15T12:00:00Z`));
      const sign = (m: number): string => (m < 0 ? "-" : "+");
      const text = (m: number): string =>
        `${sign(m)}${String(Math.floor(Math.abs(m) / 60)).padStart(2, "0")}:${String(Math.abs(m) % 60).padStart(2, "0")}`;
      expect(row.januaryOffset).toBe(text(january));
      expect(row.julyOffset).toBe(text(july));
      // A northern zone has daylight saving in a year when its summer offset is undone by the
      // next January; a forward change that is never undone is a change of standard time.
      const nextJanuary = offsetAt(
        zone,
        epochOf(`${row.year + 1}-01-15T12:00:00Z`),
      );
      expect(row.hasDaylightSaving).toBe(july > nextJanuary);
      expect(january).toBeLessThanOrEqual(july);
    }
  });
});

describe("transitionsByYear", () => {
  it("lists as many transitions as the independent sampling finds change days", () => {
    const zone = "America/Vancouver";
    for (const { year, transitions } of transitionsByYear(
      zone,
      [2025, 2026, 2027],
    ))
      expect(transitions).toHaveLength(changeDays(zone, year).length);
  });
});

describe("embeddedRuleShift", () => {
  const utc = "2027-01-15T17:00:00Z";
  const zone = "America/Vancouver";

  it("shifts by the runtime's offset less the embedded offset", () => {
    const shift = embeddedRuleShift(zone, utc, "-08:00");
    expect(shift.shiftMinutes).toBe(offsetAt(zone, epochOf(utc)) - -480);
    expect(shift.embeddedLocal).toBe("2027-01-15T09:00");
  });

  it("shows the runtime's local time", () => {
    const shift = embeddedRuleShift(zone, utc, "-08:00");
    const minutes = offsetAt(zone, epochOf(utc));
    const local = Temporal.Instant.fromEpochMilliseconds(
      epochOf(utc) + minutes * 60_000,
    )
      .toString()
      .slice(0, 16);
    expect(shift.runtimeLocal).toBe(local);
  });

  it("is zero when the embedded offset is the runtime's own", () => {
    const own = offsetAt(zone, epochOf(utc));
    const text = `${own < 0 ? "-" : "+"}${String(Math.floor(Math.abs(own) / 60)).padStart(2, "0")}:${String(Math.abs(own) % 60).padStart(2, "0")}`;
    expect(embeddedRuleShift(zone, utc, text).shiftMinutes).toBe(0);
  });
});

describe("updateLag", () => {
  const rows = [
    {
      decided: "2026-03-02",
      released: "2026-04-22",
      clocksDiffer: "2026-11-01",
    },
    {
      decided: "2022-11-29",
      released: "2022-11-29",
      clocksDiffer: "2022-11-30",
    },
    {
      decided: "2030-05-10",
      released: "2030-05-12",
      clocksDiffer: "2030-05-07",
    },
  ];

  it("counts each span as the polyfill does, keeping the sign", () => {
    const between = (a: string, b: string): number =>
      Temporal.PlainDate.from(a).until(b).days;
    for (const lag of updateLag(rows)) {
      expect(lag.decisionToRelease).toBe(between(lag.decided, lag.released));
      expect(lag.releaseToClocks).toBe(between(lag.released, lag.clocksDiffer));
      expect(lag.decisionToClocks).toBe(between(lag.decided, lag.clocksDiffer));
    }
  });

  it("returns a zero and a negative count, and keeps the row's own fields", () => {
    const [, same, early] = updateLag(rows);
    expect(same?.decisionToRelease).toBe(0);
    expect(early?.decisionToClocks).toBe(-3);
    expect(early?.releaseToClocks).toBe(-5);
  });

  it("throws on a date it cannot read", () => {
    expect(() =>
      updateLag([
        { decided: "x", released: "2026-01-01", clocksDiffer: "2026-01-02" },
      ]),
    ).toThrow();
  });
});
