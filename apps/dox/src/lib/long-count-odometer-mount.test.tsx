/**
 * @vitest-environment jsdom
 *
 * The Long Count Odometer end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library. The frame loop is held and stepped by
 * hand, and `renderWidget` owns the mount's abort signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import { heldFrames } from "~/test/held-frames";
import { installJsdomShims, stubReducedMotion } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  type RenderedWidget,
} from "~/test/render-widget";
import {
  mountLongCountOdometer,
  renderLongCountOdometerTemplate,
} from "./long-count-odometer-mount";

installJsdomShims();

const loaded = {
  renderTemplate: renderLongCountOdometerTemplate,
  mount: mountLongCountOdometer,
};

let view: RenderedWidget | null = null;
let undo: (() => void) | null = null;
afterEach(() => {
  view?.destroy();
  view = null;
  undo?.();
  undo = null;
});

const mount = async (args: Record<string, unknown> = {}) => {
  view = await renderWidget(loaded, { args });
  return view;
};

const status = () => screen.getByRole("status", { name: "Status" });
const step = (name: string) => screen.getByRole("button", { name });
const longCountBox = () => screen.getByRole("textbox", { name: "Long Count" });
const correlationBox = () =>
  screen.getByRole("textbox", { name: "Correlation" });

const ready = () =>
  vi.waitFor(() => expect(status()).toHaveTextContent("Long Count"));

describe("long count odometer", () => {
  it("opens on 13.0.0.0.0 with the day each place is worth", async () => {
    const { root } = await mount({ preset: "thirteen-baktun" });
    await ready();
    expect(status()).toHaveTextContent("Long Count 13.0.0.0.0.");
    expect(root).toHaveTextContent("144,000 days");
    expect(root).toHaveTextContent("2012-12-21");
    await expectNoAxeViolations(root);
  });

  it("steps a katun up and writes the count in the status line", async () => {
    undo = stubReducedMotion(true);
    const { user } = await mount({ preset: "thirteen-baktun" });
    await ready();
    await user.click(step("+1 katun"));
    expect(status()).toHaveTextContent("Long Count 13.1.0.0.0.");
    expect(longCountBox()).toHaveValue("13.1.0.0.0");
  });

  it("names the places a step carried into", async () => {
    undo = stubReducedMotion(true);
    const { user } = await mount({
      longCount: "0.0.0.0.19",
      correlation: "584283",
    });
    await ready();
    await user.click(step("+1 kin"));
    expect(status()).toHaveTextContent(
      "Long Count 0.0.0.1.0, carried into winal.",
    );
  });

  it("rolls the drums over the held frames and ends on the new count", async () => {
    const run = heldFrames();
    const { user, root } = await mount({ preset: "thirteen-baktun" });
    await ready();
    await user.click(step("+1 tun"));
    expect(status()).toHaveTextContent("Long Count 13.0.1.0.0.");
    const requested = vi.mocked(window.requestAnimationFrame);
    run(500);
    // The roll asked for frames while it played, and none once it ended.
    expect(requested.mock.calls.length).toBeGreaterThan(1);
    const settled = requested.mock.calls.length;
    run(500);
    expect(requested.mock.calls.length).toBe(settled);
    await expectNoAxeViolations(root);
  });

  it("ends on the right count after ten quick presses with no frame between them", async () => {
    heldFrames();
    const { user } = await mount({ preset: "zero" });
    await ready();
    for (let i = 0; i < 10; i += 1) await user.click(step("+1 kin"));
    expect(status()).toHaveTextContent("Long Count 0.0.0.0.10.");
    expect(longCountBox()).toHaveValue("0.0.0.0.10");
  });

  it("steps down past the start into a negative baktun", async () => {
    undo = stubReducedMotion(true);
    const { user } = await mount({ preset: "zero" });
    await ready();
    await user.click(step("\u22121 kin"));
    expect(status()).toHaveTextContent("Long Count -1.19.19.17.19");
  });

  it("says there is no day past the range and keeps the count", async () => {
    undo = stubReducedMotion(true);
    const { user, root } = await mount({ preset: "range-end" });
    await ready();
    await user.click(step("+1 kin"));
    expect(status()).toHaveTextContent("No day past the range.");
    expect(longCountBox()).toHaveValue("707.6.14.3.5");
    await expectNoAxeViolations(root);
  });

  it("shows a refused Long Count as NO SIGNAL and turns the steps off", async () => {
    const { user, root } = await mount({ preset: "thirteen-baktun" });
    await ready();
    await user.clear(longCountBox());
    await user.type(longCountBox(), "9.12.11.18.0");
    await vi.waitFor(() => expect(root).toHaveTextContent("⟨ NO SIGNAL ⟩"));
    expect(longCountBox()).toBeInvalid();
    expect(step("+1 katun")).toBeDisabled();
  });

  it("names a correlation that is not a number", async () => {
    const { user, root } = await mount({ preset: "thirteen-baktun" });
    await ready();
    await user.clear(correlationBox());
    await user.type(correlationBox(), "abc");
    await vi.waitFor(() => expect(root).toHaveTextContent("Not a number"));
    expect(step("+1 katun")).toBeDisabled();
  });
});
