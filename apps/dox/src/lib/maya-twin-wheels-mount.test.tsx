/**
 * @vitest-environment jsdom
 *
 * Maya Twin Wheels end to end, through roles and accessible names the way a reader meets the page.
 * The loader hands the widget the real library. The frame loop is held and stepped by hand, and
 * `renderWidget` owns the mount's abort signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import { WHEELS_PRESETS } from "~/data/maya-twin-wheels-presets";
import { heldFrames } from "~/test/held-frames";
import { installJsdomShims, stubReducedMotion } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
  type RenderedWidget,
} from "~/test/render-widget";
import {
  mountMayaTwinWheels,
  renderMayaTwinWheelsTemplate,
} from "./maya-twin-wheels-mount";

installJsdomShims();

const loaded = {
  renderTemplate: renderMayaTwinWheelsTemplate,
  mount: mountMayaTwinWheels,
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

const slider = () => screen.getByRole("slider", { name: "Day" });
const status = () => screen.getByRole("status", { name: "Status" });
const endBox = () => screen.getByRole("textbox", { name: "End date" });
const correlationBox = () =>
  screen.getByRole("textbox", { name: "Correlation" });

const THIRTEEN = { preset: "thirteen-baktun" };

describe("maya twin wheels", () => {
  it("opens a window that ends on the date and starts one round earlier", async () => {
    const { root } = await mount(THIRTEEN);
    await vi.waitFor(() =>
      expect(status()).toHaveTextContent(
        "Day 0 of 18,980. Same pair as day 18,980",
      ),
    );
    expect(root).toHaveTextContent("1961-01-03");
    expect(slider()).toHaveAttribute("max", "18980");
    await expectNoAxeViolations(root);
  });

  it("reads the same pair on the last day as on the first", async () => {
    const { root } = await mount(THIRTEEN);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0"));
    setRange(slider(), 18980);
    await vi.waitFor(() =>
      expect(status()).toHaveTextContent(
        "Day 18,980 of 18,980. Same pair as day 0",
      ),
    );
    expect(root).toHaveTextContent("2012-12-21");
    expect(root).toHaveTextContent("13.0.0.0.0");
  });

  it("marks both Play buttons unavailable at the window's end, and live again off it", async () => {
    await mount(THIRTEEN);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0"));
    const plays = [
      screen.getByRole("button", { name: "Play one Tzolkʼin round" }),
      screen.getByRole("button", { name: "Play one Haabʼ round" }),
    ];
    for (const b of plays) expect(b).toHaveAttribute("aria-disabled", "false");
    setRange(slider(), 18980);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 18,980"));
    for (const b of plays) expect(b).toHaveAttribute("aria-disabled", "true");
    setRange(slider(), 100);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 100"));
    for (const b of plays) expect(b).toHaveAttribute("aria-disabled", "false");
  });

  it("says where the pair last fell for a day inside the window", async () => {
    await mount(THIRTEEN);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0"));
    setRange(slider(), 5000);
    await vi.waitFor(() =>
      expect(status()).toHaveTextContent(
        /Day 5,000 of 18,980\. This pair last fell on \d{4}-\d{2}-\d{2}/,
      ),
    );
    expect(
      screen.getByRole("note", { name: "Places turned" }),
    ).toHaveTextContent(/Turned: Tzolkʼin \d+ of 260 · Haabʼ \d+ of 365/);
  });

  it("turns one Tzolkʼin round on the frame loop", async () => {
    const run = heldFrames();
    const { user } = await mount(THIRTEEN);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0"));
    await user.click(
      screen.getByRole("button", { name: "Play one Tzolkʼin round" }),
    );
    run(2000);
    await vi.waitFor(() =>
      expect(status()).toHaveTextContent("Day 260 of 18,980"),
    );
    expect(slider()).toHaveValue("260");
    expect(
      screen.getByRole("note", { name: "Places turned" }),
    ).toHaveTextContent("Tzolkʼin 0 of 260");
  });

  it("stops a turn the reader takes over with the slider", async () => {
    const run = heldFrames();
    const { user } = await mount(THIRTEEN);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0"));
    await user.click(
      screen.getByRole("button", { name: "Play one Haabʼ round" }),
    );
    run(300);
    setRange(slider(), 7);
    run(2000);
    expect(status()).toHaveTextContent("Day 7 of 18,980");
  });

  it("goes to the end of a turn at once for a reader who asks for less motion", async () => {
    undo = stubReducedMotion(true);
    const { user } = await mount(THIRTEEN);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0"));
    await user.click(
      screen.getByRole("button", { name: "Play one Tzolkʼin round" }),
    );
    expect(status()).toHaveTextContent("Day 260 of 18,980");
  });

  it("moves a Tzolkʼin round with Page Up and Page Down", async () => {
    const { user } = await mount(THIRTEEN);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0"));
    slider().focus();
    await user.keyboard("{PageUp}{PageUp}");
    expect(status()).toHaveTextContent("Day 520 of 18,980");
    await user.keyboard("{PageDown}");
    expect(status()).toHaveTextContent("Day 260 of 18,980");
  });

  it("reads another pair under another correlation", async () => {
    const { user } = await mount({ preset: "other-correlation" });
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0 of"));
    expect(correlationBox()).toHaveValue("584285");
    await user.clear(correlationBox());
    await user.type(correlationBox(), "584283");
    await vi.waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Preset" })).toHaveValue(
        "thirteen-baktun",
      ),
    );
  });

  it("idles, in plain words, where no earlier round is in range", async () => {
    await mount({ preset: "range-start" });
    await vi.waitFor(() =>
      expect(status()).toHaveTextContent("No earlier Calendar Round in range"),
    );
    expect(status()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
    expect(slider()).toBeDisabled();
  });

  it("reads NO SIGNAL for an end date the library refuses, and for nothing else", async () => {
    const { user } = await mount(THIRTEEN);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0"));
    await user.clear(endBox());
    await user.type(endBox(), "not a date");
    await vi.waitFor(() =>
      expect(status()).toHaveTextContent("⟨ NO SIGNAL — invalid input ⟩"),
    );
    expect(endBox()).toBeInvalid();
    await user.clear(endBox());
    await vi.waitFor(() =>
      expect(status()).not.toHaveTextContent(/NO SIGNAL|cannot read/),
    );
  });

  it("says a correlation that is not a number is not a number", async () => {
    const { user, root } = await mount(THIRTEEN);
    await vi.waitFor(() => expect(status()).toHaveTextContent("Day 0"));
    await user.clear(correlationBox());
    await user.type(correlationBox(), "abc");
    await vi.waitFor(() => expect(correlationBox()).toBeInvalid());
    expect(root).toHaveTextContent("Not a number");
    await expectNoAxeViolations(root);
  });

  it("opens every preset without a lost signal", async () => {
    for (const p of WHEELS_PRESETS) {
      const { destroy } = await mount({ preset: p.id });
      await vi.waitFor(() =>
        expect(status()).toHaveTextContent(/Day 0 of|No earlier/),
      );
      expect(status()).not.toHaveTextContent(/NO SIGNAL|cannot read/);
      destroy();
    }
  });
});
