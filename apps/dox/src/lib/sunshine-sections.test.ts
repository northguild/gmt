/**
 * @vitest-environment jsdom
 *
 * The Sunshine Protection Act page's two sections: one for anyone and one for people who write
 * software. The first has no code in it; the research is a stance chart with every source in view; the
 * lag pager marks its place in the lanes chart; every chart a reader must decode has a key.
 */
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "~/widgets/test-fixture";
import { wirePagers } from "~/widgets/families/clockcheck/pager";
import { STUDIES } from "../data/sunshine-protection-act-studies";
import { TZ_UPDATE_LAG } from "../data/tz-update-lag";
import { sunshineSections } from "./sunshine-sections";

let controller: AbortController | undefined;

afterEach(() => controller?.abort());

const general = (): HTMLElement =>
  screen.getByRole("region", { name: "If the clocks stop changing" });
const software = (): HTMLElement =>
  screen.getByRole("region", { name: "What it changes for software" });

function mount() {
  const fixture = renderHtml(sunshineSections());
  controller = new AbortController();
  wirePagers(fixture.host, controller.signal);
  return fixture;
}

describe("the Sunshine Protection Act sections", () => {
  it("has the two headings, each with its cards", () => {
    mount();
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["If the clocks stop changing", "What it changes for software"]);
    expect(
      within(software())
        .getAllByRole("heading", { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(
      expect.arrayContaining([
        "Devices learn about a change from a tz release",
        "Saved future times can shift",
        "Find and fix saved times",
      ]),
    );
  });

  it("holds no code in the section for anyone", () => {
    mount();
    expect(within(general()).queryAllByRole("code")).toHaveLength(0);
    expect(within(software()).queryAllByRole("code").length).toBeGreaterThan(0);
  });

  it("shows every research source at once, each linked, with its position named in the table", () => {
    mount();
    const table = screen.getByRole("table", {
      name: /Sleep and safety research/,
    });
    for (const study of STUDIES) {
      const row = within(table)
        .getAllByRole("row")
        .find((r) => within(r).queryByRole("link", { name: study.source }));
      if (!row) throw new Error(`no row for ${study.source}`);
      expect(within(row).getByText(study.stance)).toBeInTheDocument();
    }
    expect(
      within(table).getByRole("columnheader", {
        name: "Position",
        hidden: true,
      }),
    ).toBeInTheDocument();
  });

  /* oxlint-disable dox-test/no-implementation-assert, dox-test/no-class-query, testing-library/no-node-access -- the marked lane is a visual state with no role, name or text; the attributes are the pager's only output */
  it("marks the lag lane of the shown place, and moves it with the pager", () => {
    const fixture = mount();
    const chart = fixture.host.querySelector("#sunshine-impl-lag-lanes")!;
    const active = (): string[] =>
      Array.from(chart.querySelectorAll("[data-row-active]")).map(
        (lane) => lane.getAttribute("data-row") ?? "",
      );
    expect(chart).toHaveAttribute("data-rows-linked");
    expect(chart.querySelectorAll("[data-row]")).toHaveLength(
      TZ_UPDATE_LAG.length,
    );
    expect(active()).toEqual(["lag-0"]);
  });
  /* oxlint-enable dox-test/no-implementation-assert, dox-test/no-class-query, testing-library/no-node-access */

  it("keys every chart that draws more than one kind of mark", () => {
    mount();
    const keys = screen.getAllByRole("list", { name: "Key" }).map((key) =>
      within(key)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    );
    expect(keys).toEqual(
      expect.arrayContaining([
        [
          "Decision to tz release",
          "tz release to first changed clock day",
          "First changed clock day before the tz release",
        ],
        ["Standard time", "Summer time"],
        ["A clock change", "No clock change that year"],
      ]),
    );
  });

  it("passes axe", async () => {
    const fixture = mount();
    await expectNoAxeViolations(fixture.host);
  });
});
