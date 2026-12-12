import { Temporal } from "@northguild/gmt";
import { updateLag } from "../lib/clock-change-implications";
import { runtimeTzVersion } from "../lib/runtime-tz";
import { changeDays } from "../lib/tz-sampling.test-helper";
import { TZ_UPDATE_LAG } from "./tz-update-lag";

const days = (a: string, b: string): number =>
  Temporal.PlainDate.from(a).until(b).days;

describe("TZ_UPDATE_LAG", () => {
  it("has a row for each sourced change, and none for Cuba or the Northwest Territories", () => {
    expect(TZ_UPDATE_LAG).toHaveLength(10);
    expect(JSON.stringify(TZ_UPDATE_LAG)).not.toMatch(
      /Cuba|Havana|Northwest Territories|Inuvik/,
    );
  });

  it("holds plain dates and tz release names only", () => {
    for (const row of TZ_UPDATE_LAG) {
      for (const date of [
        row.decided,
        row.released,
        row.clocksDiffer,
        ...(row.tookEffect === undefined ? [] : [row.tookEffect]),
      ])
        expect(Temporal.PlainDate.from(date).toString()).toBe(date);
      expect(row.release).toMatch(/^\d{4}[a-z]$/);
      expect(row.research.href).toContain("/update-lag.md#");
    }
  });

  it("releases a change on or after its decision, and never stores a count", () => {
    for (const row of TZ_UPDATE_LAG) {
      expect(days(row.decided, row.released), row.place).toBeGreaterThanOrEqual(
        0,
      );
      expect(Object.keys(row).join()).not.toMatch(/days|lag/i);
    }
  });

  it("computes the counts the polyfill gives", () => {
    for (const lag of updateLag(TZ_UPDATE_LAG)) {
      expect(lag.decisionToRelease).toBe(days(lag.decided, lag.released));
      expect(lag.releaseToClocks).toBe(days(lag.released, lag.clocksDiffer));
      expect(lag.decisionToClocks).toBe(days(lag.decided, lag.clocksDiffer));
    }
  });

  it("agrees with the runtime: a release it carries leaves no change the year after", () => {
    const carried = TZ_UPDATE_LAG.filter(
      (row) => row.release <= runtimeTzVersion(),
    );
    expect(carried.length).toBeGreaterThan(0);
    for (const row of carried) {
      const year = Number(row.clocksDiffer.slice(0, 4)) + 1;
      const changes = changeDays(row.zone, year);
      if (row.reintroducesChanges) expect(changes, row.place).not.toEqual([]);
      else expect(changes, row.place).toEqual([]);
    }
  });
});
