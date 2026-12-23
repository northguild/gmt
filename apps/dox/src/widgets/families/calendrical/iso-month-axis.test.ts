// @vitest-environment jsdom
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { isoMonthAxis } from "./iso-month-axis";

describe("isoMonthAxis", () => {
  it("writes one tick at each month start, with the caller's text", async () => {
    const { host } = renderHtml(
      isoMonthAxis(
        {
          dates: ["2026-01-31", "2026-02-01", "2026-03-01"],
          monthStarts: ["2026-02-01", "2026-03-01"],
        },
        (iso) => `starts ${iso}`,
      ),
    );
    expect(host).toHaveTextContent("starts 2026-02-01starts 2026-03-01");
    await expectNoAxeViolations(host);
  });
});
