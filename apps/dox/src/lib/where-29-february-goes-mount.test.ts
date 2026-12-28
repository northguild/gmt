/**
 * @vitest-environment jsdom
 */
import { screen, waitFor } from "@testing-library/dom";
import type { LoadedWidget } from "~/components/ask/widget-registry";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  createWhere29FebruaryGoesMount,
  renderWhere29FebruaryGoesTemplate,
  type Where29FebruaryGoesArgs,
} from "./where-29-february-goes-mount";

installJsdomShims();

const fixed: LoadedWidget<Where29FebruaryGoesArgs> = {
  renderTemplate: renderWhere29FebruaryGoesTemplate,
  mount: createWhere29FebruaryGoesMount(() => 2026),
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mounted(args: Where29FebruaryGoesArgs = {}) {
  live = await renderWidget(fixed as LoadedWidget<never>, { args });
  return live;
}

const year = () => screen.getByRole("textbox", { name: "Year" });
const answer = (words: string) => screen.getAllByText(words).length;

describe("Where 29 February Goes mount", () => {
  it("opens on the last leap year up to the reader's", async () => {
    await mounted();
    expect(year()).toHaveValue("2024");
    expect(answer("2024 has a 29 February.")).toBeGreaterThan(0);
  });

  it("answers a common year and keeps the kept window's words", async () => {
    await mounted({ preset: "year-2100" });
    expect(answer("2100 has no 29 February.")).toBeGreaterThan(0);
    expect(screen.getAllByText(/2096-02-20 to 2096-04-20/).length).toBe(1);
  });

  it("says text that is no year cannot be read", async () => {
    const { user } = await mounted();
    await user.clear(year());
    await user.type(year(), "14x");
    expect(screen.getByRole("status")).toHaveTextContent(
      "The library cannot read this year.",
    );
  });

  it("shows the calls of the calendar whose page is opened", async () => {
    const { user } = await mounted();
    // Revised Julian is the sixth calendar in alphabetical order.
    for (let step = 0; step < 5; step += 1) {
      await user.click(screen.getByRole("button", { name: /next/i }));
    }
    await user.click(screen.getByText("Every call behind the open page"));
    expect(screen.getByText(/revisedJulian/i)).toHaveTextContent("2024-02-29");
  });

  it("follows the slider a step at a time", async () => {
    await mounted();
    const slider = screen.getByRole("slider", { name: "Year slider" });
    setRange(slider, 2028);
    await waitFor(() => expect(year()).toHaveValue("2028"));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "2028 has a 29 February.",
      ),
    );
  });

  it("has no accessibility violations", async () => {
    const { root } = await mounted();
    await expectNoAxeViolations(root);
  });
});
