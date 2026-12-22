/** Each preset's description holds only numbers the library gives. */
import { WHEELS_PRESETS } from "./maya-twin-wheels-presets";
import { loadMayaLib } from "~/lib/maya-lib";
import { wheelsFacts } from "~/lib/maya-twin-wheels";

describe("the twin wheels presets", () => {
  it("has unique ids and a correlation each", () => {
    expect(new Set(WHEELS_PRESETS.map((p) => p.id)).size).toBe(
      WHEELS_PRESETS.length,
    );
    for (const p of WHEELS_PRESETS) expect(p.correlation).not.toBe("");
  });

  it("states the span, the long count and the idle window as the library reads them", async () => {
    const lib = await loadMayaLib();
    const w = (end: string, correlation: string) =>
      wheelsFacts(lib, { end, correlation });
    const thirteen = WHEELS_PRESETS.find((p) => p.id === "thirteen-baktun")!;
    const ready = w(thirteen.end!, thirteen.correlation);
    expect(ready).toMatchObject({ kind: "ready", span: 18980 });
    expect(thirteen.description).toContain("18,980 days");
    expect(lib.maya.convertDateToMayaLongCount(thirteen.end!, 584283)).toBe(
      "13.0.0.0.0",
    );
    const start = WHEELS_PRESETS.find((p) => p.id === "range-start")!;
    expect(w(start.end!, start.correlation).kind).toBe("idle");
    const other = WHEELS_PRESETS.find((p) => p.id === "other-correlation")!;
    expect(w(other.end!, other.correlation).kind).toBe("ready");
  });
});
