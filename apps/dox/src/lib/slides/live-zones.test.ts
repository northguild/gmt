/** @vitest-environment jsdom */
import { within } from "@testing-library/dom";
import { convertUtcToUnix } from "@northguild/gmt/utc/convert";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { html, setHtml } from "~/widgets/builders";
import { loadDeckGmt } from "./gmt-loader";
import { playLiveZones, writeZoneCells, zoneCells } from "./live-zones";

const medium = (date: string): string =>
  date === "2027-03-28" ? "28 Mar 2027" : `<${date}>`;

describe("zoneCells", () => {
  it("reads the offset, the time to the second and the date from a zoned string", () => {
    expect(
      zoneCells("2027-03-28T23:30:05+13:00[Pacific/Apia]", medium),
    ).toEqual({
      offset: "UTC+13:00",
      time: "23:30:05",
      date: "28 Mar 2027",
    });
  });

  it("reads a zone behind UTC", () => {
    expect(
      zoneCells("2027-03-27T23:30:05-11:00[Pacific/Niue]", medium),
    ).toEqual({
      offset: "UTC-11:00",
      time: "23:30:05",
      date: "<2027-03-27>",
    });
  });

  it("gives null for gmt's empty-string sentinel and for a date the formatter rejects", () => {
    expect(zoneCells("", medium)).toBeNull();
    expect(
      zoneCells("2027-03-28T23:30:05+13:00[Pacific/Apia]", () => ""),
    ).toBeNull();
  });
});

const table = (): HTMLElement => {
  const el = document.createElement("div");
  setHtml(
    el,
    html`<table>
      <tr data-zone="Pacific/Apia"><th scope="row">Apia</th><td data-cell="offset">x</td><td data-cell="time">x</td><td data-cell="date">x</td></tr>
      <tr data-zone="Pacific/Niue"><th scope="row">Niue</th><td data-cell="offset">x</td><td data-cell="time">x</td><td data-cell="date">x</td></tr>
    </table>`,
  );
  return el;
};

const rowOf = (el: HTMLElement, place: string): HTMLElement =>
  within(el).getByRole("row", { name: new RegExp(`^${place}`) });

const cellsOf = (el: HTMLElement, place: string): string[] =>
  within(rowOf(el, place))
    .getAllByRole("cell")
    .map((td) => td.textContent ?? "");

describe("writeZoneCells", () => {
  it("writes each cell and leaves the row's header alone", () => {
    const el = table();
    const row = rowOf(el, "Apia");
    writeZoneCells(row, {
      offset: "UTC+13:00",
      time: "23:30:05",
      date: "28 Mar 2027",
    });
    expect(cellsOf(el, "Apia")).toEqual([
      "UTC+13:00",
      "23:30:05",
      "28 Mar 2027",
    ]);
    expect(within(row).getByRole("rowheader")).toHaveTextContent("Apia");
  });
});

describe("playLiveZones", () => {
  beforeEach(async () => {
    await loadDeckGmt();
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    const now = convertUtcToUnix("2027-03-28T10:30:05Z", {
      epochUnit: "milliseconds",
    });
    if (now === null) throw new Error("gmt cannot read the test instant");
    vi.setSystemTime(now);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("writes each zone's time now, read by gmt, and ticks every second", async () => {
    const el = table();
    const stop = playLiveZones(el);
    await vi.waitFor(() => expect(cellsOf(el, "Apia")[1]).toBe("23:30:05"));
    expect(cellsOf(el, "Apia")).toEqual([
      "UTC+13:00",
      "23:30:05",
      "28 Mar 2027",
    ]);
    expect(cellsOf(el, "Niue")).toEqual([
      "UTC-11:00",
      "23:30:05",
      "27 Mar 2027",
    ]);

    await vi.advanceTimersByTimeAsync(1000);
    expect(cellsOf(el, "Apia")[1]).toBe("23:30:06");
    expect(cellsOf(el, "Niue")[1]).toBe("23:30:06");
    stop();
  });

  it("stops ticking once stopped", async () => {
    const el = table();
    const stop = playLiveZones(el);
    await vi.waitFor(() => expect(cellsOf(el, "Apia")[1]).toBe("23:30:05"));
    stop();
    await vi.advanceTimersByTimeAsync(3000);
    expect(cellsOf(el, "Apia")[1]).toBe("23:30:05");
  });
});
