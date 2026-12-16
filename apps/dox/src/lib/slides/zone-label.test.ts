/** @vitest-environment jsdom */
/**
 * The familiar "HH:MM GMT+x" label, over gmt faked by hand so the zoned string is fixed.
 */
import { pick, textOf } from "~/test/deck-events";
import { html, setHtml } from "~/widgets/builders";
import { mountZoneLabel, offsetLabel, timeLabel } from "./zone-label";

const clock = vi.hoisted(() => ({ zoned: "" }));
vi.mock("@northguild/gmt/unix/get", () => ({ getUnixNow: () => 0 }));
vi.mock("@northguild/gmt/zoned/get", () => ({
  getZonedNow: () => clock.zoned,
}));

describe("the offset after GMT", () => {
  it("writes a whole-hour offset without minutes", () => {
    expect(offsetLabel("2026-12-16T14:05:00+02:00[Europe/Helsinki]")).toBe(
      "+2",
    );
    expect(offsetLabel("2026-07-16T14:05:00+03:00[Europe/Helsinki]")).toBe(
      "+3",
    );
    expect(offsetLabel("2026-12-16T09:05:00-03:00[America/Sao_Paulo]")).toBe(
      "-3",
    );
  });

  it("writes a half-hour or quarter-hour offset with its minutes", () => {
    expect(offsetLabel("2026-12-16T17:35:00+05:30[Asia/Kolkata]")).toBe(
      "+5:30",
    );
    expect(offsetLabel("2026-12-16T18:05:00+05:45[Asia/Kathmandu]")).toBe(
      "+5:45",
    );
  });

  it("writes no offset for Greenwich, and null for a string with none", () => {
    expect(offsetLabel("2026-12-16T12:05:00+00:00[Europe/London]")).toBe("");
    expect(offsetLabel("")).toBeNull();
  });

  it("writes the time as two-digit hours and minutes", () => {
    expect(timeLabel({ hour: 9, minute: 5, second: 0, zoned: "" })).toBe(
      "09:05",
    );
  });
});

describe("the live label", () => {
  const controllers: AbortController[] = [];
  afterEach(() => {
    for (const c of controllers.splice(0)) c.abort();
    document.body.replaceChildren();
  });

  async function fill(zoned: string) {
    clock.zoned = zoned;
    setHtml(
      document.body,
      html`<p data-zone-plain></p><b data-zone-time></b><i data-zone-offset></i>`,
    );
    const abort = new AbortController();
    controllers.push(abort);
    await mountZoneLabel(document.body, "Any/Zone", abort.signal);
    return [
      textOf(pick(document.body, "[data-zone-plain]")),
      textOf(pick(document.body, "[data-zone-time]")),
      textOf(pick(document.body, "[data-zone-offset]")),
    ];
  }

  it("fills the time and a whole-hour offset", async () => {
    expect(await fill("2026-12-16T14:05:30+02:00[Europe/Helsinki]")).toEqual([
      "14:05 GMT+2",
      "14:05",
      "+2",
    ]);
  });

  it("fills a non-whole-hour offset", async () => {
    expect(await fill("2026-12-16T17:35:30+05:30[Asia/Kolkata]")).toEqual([
      "17:35 GMT+5:30",
      "17:35",
      "+5:30",
    ]);
  });

  it("leaves the elements alone for a zone gmt rejects", async () => {
    expect(await fill("")).toEqual(["", "", ""]);
  });
});
