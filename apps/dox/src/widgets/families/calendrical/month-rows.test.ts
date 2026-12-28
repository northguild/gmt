// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "../../../test/render-widget";
import { renderHtml } from "../../test-fixture";
import { laneChart } from "./lanes-pager";
import { monthRow, monthRows, monthRowsKey, type MonthRow } from "./month-rows";
import { groupDays, type SourceDay } from "./month-day-groups";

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

describe("monthRow", () => {
  const month = (...sources: SourceDay[]) => ({
    sources,
    groups: groupDays(
      sources,
      (from, to) => Number(to.slice(-2)) - Number(from.slice(-2)),
    ),
  });
  const note = (...sources: SourceDay[]) =>
    monthRow("M09", "Pasa", month(...sources)).note;
  const a = { letter: "A", start: "2026-02-19" };
  const none = { letter: "B", start: "" };

  it("letters the sources on each date, earliest first", () => {
    const row = monthRow(
      "M09",
      "Pasa",
      month(a, { letter: "B", start: "2026-02-18" }, { ...a, letter: "C" }),
    );
    expect(row.starts).toEqual([
      { iso: "2026-02-18", at: 0, letters: "B" },
      { iso: "2026-02-19", at: 1, letters: "A C" },
    ]);
    expect(row.note).toBeUndefined();
  });

  it("says one date is not an agreement where a source has none", () => {
    expect(note(a)).toBe("one source");
    expect(note(a, none)).toBe("no date from B");
  });

  it("says why a month has no date", () => {
    expect(note()).toBe("no source on");
    expect(note(none)).toBe("no date");
    expect(note({ ...none, status: "refused" })).toBe("NO SIGNAL");
  });

  it("says a month is being read, and takes the caller's note", () => {
    expect(monthRow("M09", "Pasa", undefined).note).toBe("reading");
    expect(monthRow("M09", "Pasa", month(a), "typed").note).toBe("typed");
  });
});
