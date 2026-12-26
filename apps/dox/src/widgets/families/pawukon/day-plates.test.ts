// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { convertDateToBalinesePawukon } from "@northguild/gmt/calendrical/balinese-pawukon";
import { plateTexts } from "~/test/plate-texts";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { SIGNAL_TEXT } from "../holiday/signal-plates";
import { dayPlates, paintDayPlates } from "./day-plates";

const GALUNGAN = convertDateToBalinesePawukon("2026-06-17");

describe("Pawukon day plates", () => {
  it("shows the day of the week, the wuku and the day of the cycle", async () => {
    const { host } = renderHtml(dayPlates(GALUNGAN));
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "Day of the week",
      "Wuku",
      "Day of the cycle",
    ]);
    expect(screen.getByText("74", { ignore: "[aria-hidden]" })).toBeVisible();
    expect(
      screen.getByText("3 Buda", { ignore: "[aria-hidden]" }),
    ).toBeVisible();
    expect(
      screen.getByText("11 Dungulan", { ignore: "[aria-hidden]" }),
    ).toBeVisible();
    await expectNoAxeViolations(host);
  });

  it("reads NO SIGNAL in all three for a refused date, and paints in place", async () => {
    const { host } = renderHtml(dayPlates(GALUNGAN));
    const [first] = screen.getAllByRole("term");
    paintDayPlates(host, null);
    expect(
      screen.getAllByText(SIGNAL_TEXT, { ignore: "[aria-hidden]" }),
    ).toHaveLength(3);
    expect(screen.getAllByRole("term")[0]).toBe(first);
    paintDayPlates(host, GALUNGAN);
    expect(plateTexts()[1]).toContain("11 Dungulan");
    expect(
      screen.queryByText(SIGNAL_TEXT, { ignore: "[aria-hidden]" }),
    ).not.toBeInTheDocument();
    await expectNoAxeViolations(host);
  });
});
