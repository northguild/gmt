// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { correlationEnds, dateEnds, readDay } from "~/lib/maya-calls";
import { loadMayaLib, type MayaLib } from "~/lib/maya-lib";
import { renderHtml } from "../../test-fixture";
import { mayaGhosts, mayaPlates, paintMayaPlates } from "./maya-plates";

let lib: MayaLib;
beforeAll(async () => {
  lib = await loadMayaLib();
});

const read = (iso: string, c: number) => ({ ...readDay(lib, iso, c), iso });

describe("mayaPlates", () => {
  it("prints the library's fields, with the date plate when asked", () => {
    const ghosts = mayaGhosts(lib);
    renderHtml(
      mayaPlates({
        id: "p",
        withDate: true,
        reading: read("2012-12-21", 584283),
        ghosts,
      }),
    );
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "ISO date",
      "Long Count",
      "Tzolkʼin (number · name)",
      "Haabʼ (month · day)",
    ]);
    expect(screen.getByText("2012-12-21")).toBeVisible();
    expect(screen.getByText("13.0.0.0.0")).toBeVisible();
    expect(screen.getByText("4 · 20")).toBeVisible();
    expect(screen.getByText("14 · 3")).toBeVisible();
  });

  it("keeps every plate when blank or refused, and says so in words", () => {
    const ghosts = mayaGhosts(lib);
    const { host } = renderHtml(
      mayaPlates({
        id: "p",
        withDate: false,
        reading: { kind: "blank" },
        ghosts,
      }),
    );
    expect(screen.getAllByRole("term")).toHaveLength(3);
    expect(screen.getAllByText("no result")).toHaveLength(3);
    paintMayaPlates(host, readDay(lib, "2012-12-21", 0.5), {
      withDate: false,
      ghosts,
    });
    expect(
      screen.getAllByText("⟨ NO SIGNAL ⟩", { ignore: "[aria-hidden]" }),
    ).toHaveLength(3);
  });

  it("paints in place, keeping the nodes", () => {
    const ghosts = mayaGhosts(lib);
    const { host } = renderHtml(
      mayaPlates({
        id: "p",
        withDate: true,
        reading: { kind: "blank" },
        ghosts,
      }),
    );
    const [value] = screen.getAllByText("no result", {
      ignore: "[aria-hidden]",
    });
    paintMayaPlates(host, read("2012-12-21", 584283), {
      withDate: true,
      ghosts,
    });
    expect(value).toHaveTextContent("2012-12-21");
    expect(within(host).getByText("13.0.0.0.0")).toBeVisible();
  });

  it("has no axe violations", async () => {
    const { host } = renderHtml(
      mayaPlates({
        id: "p",
        withDate: true,
        reading: read("2012-12-21", 584283),
        ghosts: mayaGhosts(lib),
      }),
    );
    await expectNoAxeViolations(host);
  });
});

describe("mayaGhosts", () => {
  it("reserves the widest Long Count the library can print, from its own ends", () => {
    const g = mayaGhosts(lib);
    expect(g.longCount).toBe(
      "-678.00.00.00.00".replace("-678", g.longCount.split(".")[0]!),
    );
    expect(g.longCount.split(".")).toHaveLength(5);
    expect(g.date).toHaveLength(dateEnds(lib).least.length);
  });

  it("is never narrower than a reading: 10,000 seeded draws through the library", () => {
    const g = mayaGhosts(lib);
    const dates = dateEnds(lib);
    const c = correlationEnds(lib);
    const span = 200_000_000;
    let seed = 20_121_221;
    const next = () => {
      seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
      return seed / 4_294_967_296;
    };
    for (let i = 0; i < 10_000; i++) {
      // Corners too: the first draws sit on the ends.
      const days =
        i === 0 ? -span : i === 1 ? span : Math.round((next() * 2 - 1) * span);
      const iso =
        days <= -span
          ? dates.least
          : days >= span
            ? dates.greatest
            : lib.plain.addDate("1970-01-01", { days });
      if (iso === "") continue;
      const corr = Math.round(c.least + next() * (c.greatest - c.least));
      const r = readDay(lib, iso, corr);
      if (r.kind !== "read") continue;
      expect(r.longCount.length).toBeLessThanOrEqual(g.longCount.length);
      expect(
        `${r.tzolkin.number} · ${r.tzolkin.name}`.length,
      ).toBeLessThanOrEqual(g.tzolkin.length);
      expect(`${r.haab.month} · ${r.haab.day}`.length).toBeLessThanOrEqual(
        g.haab.length,
      );
      expect(iso.length).toBeLessThanOrEqual(g.date.length);
    }
  });
});
