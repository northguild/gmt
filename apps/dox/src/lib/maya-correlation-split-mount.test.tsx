/**
 * @vitest-environment jsdom
 *
 * The Correlation Split end to end, through roles and names the way a reader meets the page.
 * The widget is built from its own template and mount, with the real library; each test's
 * render is torn down after it.
 */
import { screen } from "@testing-library/dom";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  type RenderedWidget,
} from "~/test/render-widget";
import {
  mountMayaCorrelationSplit,
  renderMayaCorrelationSplitTemplate,
} from "./maya-correlation-split-mount";

installJsdomShims();

let view: RenderedWidget | null = null;
afterEach(() => {
  view?.destroy();
  view = null;
});

async function mount(
  args: Record<string, string> = {},
): Promise<RenderedWidget> {
  view = await renderWidget(
    {
      renderTemplate: renderMayaCorrelationSplitTemplate,
      mount: mountMayaCorrelationSplit,
    } as never,
    { args },
  );
  return view;
}

/** What a reader sees: the reserved ghosts that hold a text's width are hidden from them. */
const seen = (text: string | RegExp) =>
  screen.queryAllByText(text, { ignore: "[aria-hidden=true], script, style" });

const valueBox = () =>
  screen.getByRole("textbox", { name: /ISO date|Long Count/ });
const boxA = () => screen.getByRole("textbox", { name: "Correlation A" });
const boxB = () => screen.getByRole("textbox", { name: "Correlation B" });

describe("the correlation split", () => {
  it("reads the end of the 13th baktun under two correlations and the two-day shift", async () => {
    await mount({ preset: "end-of-13th-baktun" });
    await vi.waitFor(() =>
      expect(screen.getByText("B is 2 days later than A")).toBeVisible(),
    );
    expect(screen.getByText("2 days")).toBeVisible();
    expect(screen.getByText("2012-12-21")).toBeVisible();
    expect(screen.getByText("2012-12-23")).toBeVisible();
    await expectNoAxeViolations(view!.root);
  });

  it("asks for a correlation when one is cleared, and never reads NO SIGNAL for it", async () => {
    const v = await mount({ preset: "end-of-13th-baktun" });
    await vi.waitFor(() =>
      expect(screen.getByText("2012-12-23")).toBeVisible(),
    );
    await v.user.clear(boxB());
    await vi.waitFor(() => expect(seen("Name a correlation")).toHaveLength(1));
    expect(seen(/NO SIGNAL/)).toHaveLength(0);
  });

  it("reads NO SIGNAL once, on the field, for a Long Count the library refuses", async () => {
    await mount({ preset: "end-of-13th-baktun", value: "13.0.0" });
    await vi.waitFor(() =>
      expect(seen(/NO SIGNAL — invalid input/)).toHaveLength(1),
    );
    expect(valueBox()).toHaveAttribute("aria-invalid", "true");
  });

  it("flags a correlation that is not a number without calling the library", async () => {
    const v = await mount({ preset: "end-of-13th-baktun" });
    await v.user.clear(boxA());
    await v.user.type(boxA(), "abc");
    await vi.waitFor(() =>
      expect(seen("Not a number: no call was made")).toHaveLength(1),
    );
  });

  it("switches the starting kind and relabels the value", async () => {
    const v = await mount({ preset: "end-of-13th-baktun" });
    await v.user.selectOptions(
      screen.getByRole("combobox", { name: "Start from" }),
      "date",
    );
    await vi.waitFor(() => expect(valueBox()).toHaveAccessibleName("ISO date"));
  });

  it("keeps focus on the same box through twenty keystrokes", async () => {
    const v = await mount({ preset: "end-of-13th-baktun" });
    await vi.waitFor(() =>
      expect(screen.getByText("2012-12-23")).toBeVisible(),
    );
    const box = boxB();
    await v.user.clear(box);
    await v.user.type(box, "58428558428558428558");
    expect(boxB()).toBe(box);
    expect(box).toHaveFocus();
  });

  it("lists the calls it made", async () => {
    await mount({ preset: "end-of-13th-baktun" });
    await vi.waitFor(() =>
      expect(
        screen.getAllByText(/buildDateFromMayaLongCount/).length,
      ).toBeGreaterThan(0),
    );
  });
});
