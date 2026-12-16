import { describe, expect, it } from "vitest";
import { HIDDEN_BUGS } from "./hidden-bugs";

describe("the hidden date bugs slide", () => {
  const row = (zone: string) => HIDDEN_BUGS.zones.find((z) => z.zone === zone)!;

  it("shows Apia and Niue at the same time on different dates", () => {
    expect(row("Pacific/Apia")).toMatchObject({
      offset: "UTC+13:00",
      time: "23:30:00",
      date: "28 Mar 2027",
    });
    expect(row("Pacific/Niue")).toMatchObject({
      offset: "UTC-11:00",
      time: "23:30:00",
      date: "27 Mar 2027",
    });
  });

  it("puts the same four zones in the pipeline as in the table", () => {
    for (const { zone } of HIDDEN_BUGS.zones)
      expect(HIDDEN_BUGS.pipeline).toContain(zone);
  });
});
