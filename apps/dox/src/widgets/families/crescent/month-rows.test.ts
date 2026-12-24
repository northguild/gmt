// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "../../../test/render-widget";
import { renderHtml } from "../../test-fixture";
import { laneChart } from "../calendrical/lanes-pager";
import { monthRows, monthRowsKey, type MonthRow } from "./month-rows";

const start = (day: number, letters: string) => ({
  iso: `2026-02-${18 + day}`,
  at: day,
  letters,
});

const draw = (row: Omit<MonthRow, "row" | "label">) =>
  renderHtml(
    laneChart({
      id: "t",
      ...monthRows({
        rows: [{ row: "M09", label: "M09 Ramadan", ...row }],
        days: 4,
      }),
    }),
  );

const marks = () =>
  screen.getAllByRole("img").map((el) => el.getAttribute("aria-label"));

describe("monthRows", () => {
  it("draws one mark for a month every source starts together", async () => {
    const { host } = draw({ starts: [start(0, "A"), start(0, "C")] });
    screen.getByRole("group", { name: "M09 Ramadan, all agree" });
    expect(marks()).toEqual(["2026-02-18: A, C, all agree"]);
    await expectNoAxeViolations(host);
  });

  it("says how much later the second of two dates is", () => {
    draw({ starts: [start(1, "A"), start(0, "C"), start(1, "B")] });
    screen.getByRole("group", { name: "M09 Ramadan, 1 day later" });
    expect(marks()).toEqual(["2026-02-18: C", "2026-02-19: A, B, 1 day later"]);
  });

  it("names the widest gap of three dates, and writes each date's letters", () => {
    draw({ starts: [start(0, "A"), start(1, "B"), start(2, "C")] });
    const lane = screen.getByRole("group", {
      name: "M09 Ramadan, 2 days later",
    });
    expect(marks()).toHaveLength(3);
    for (const letter of ["A", "B", "C"]) {
      expect(within(lane).getByText(letter)).toBeInTheDocument();
    }
  });

  it("says a start past the last column is that far or more", () => {
    draw({ starts: [start(0, "A"), start(6, "B")] });
    screen.getByRole("group", { name: "M09 Ramadan, 4 or more days later" });
    expect(marks()[1]).toBe("2026-02-24: B, 4 or more days later");
  });

  it("says a row with no start has no date, or what the caller says", () => {
    draw({ starts: [] });
    screen.getByRole("group", { name: "M09 Ramadan, no date" });
    draw({ starts: [], note: "no table after 1600" });
    screen.getByRole("group", { name: "M09 Ramadan, no table after 1600" });
  });

  it("counts its columns from the earliest start", () => {
    draw({ starts: [start(0, "A")] });
    for (const text of ["earliest", "+1 day", "+2 days", "+3 days"]) {
      screen.getByText(text);
    }
  });
});

describe("monthRowsKey", () => {
  it("says once what each letter stands for, then what the two swatches mean", async () => {
    const { host } = renderHtml(
      monthRowsKey([
        { letter: "C", label: "computed" },
        { letter: "A", label: "announced" },
      ]),
    );
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(
      ["C: computed", "A: announced", "Earliest start", "Later start"],
    );
    await expectNoAxeViolations(host);
  });
});
