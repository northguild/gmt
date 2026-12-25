// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import type { CrescentState } from "~/lib/crescent-fields";
import { idScope } from "../../builders";
import { expectNoAxeViolations } from "../../../test/render-widget";
import { renderHtml } from "../../test-fixture";
import {
  criterionFields,
  paintCriterionFields,
  paintCriterionProblem,
  wireCriterionFields,
} from "./criterion-fields";

const [, FROM_GROUND, , SUMATRA] = CRESCENT_EXAMPLES;

let stop: AbortController;
beforeEach(() => {
  stop = new AbortController();
});
afterEach(() => {
  stop.abort();
});

const render = (state: CrescentState = {}, parts?: "without-values") =>
  renderHtml(
    criterionFields({
      id: idScope("t"),
      legend: "Your values",
      examples: CRESCENT_EXAMPLES,
      state,
      ...(parts === undefined ? {} : { parts }),
    }),
  );

/** Wires the fields to a state that each change replaces, as a tool does. */
const wire = (root: Element) => {
  let state: CrescentState = {};
  const onChange = vi.fn((next: CrescentState) => {
    state = next;
    paintCriterionFields(root, CRESCENT_EXAMPLES, state);
  });
  wireCriterionFields(root, () => state, onChange, stop.signal);
  return onChange;
};

const box = (name: string) => screen.getByRole("textbox", { name });
const combo = (name: string) => screen.getByRole("combobox", { name });

describe("criterionFields", () => {
  it("names a group with the example's values, frames, place and zone", async () => {
    const { host } = render();
    expect(
      screen.getByRole("group", { name: "Your values" }),
    ).toBeInTheDocument();
    expect(box("Altitude at least (degrees)")).toHaveValue("3");
    expect(box("Elongation at least (degrees)")).toHaveValue("6.4");
    expect(combo("Altitude measured from")).toHaveDisplayValue("The place");
    expect(combo("Altitude measured from")).toHaveAccessibleDescription(
      /Moon's centre, without refraction/,
    );
    expect(box("Latitude (degrees north)")).toHaveValue("3.14");
    expect(box("Time zone")).toHaveValue("Asia/Kuala_Lumpur");
    await expectNoAxeViolations(host);
  });

  it("leaves out the two values where a tool sets them itself", () => {
    render({}, "without-values");
    expect(
      screen.queryByRole("textbox", { name: /at least/ }),
    ).not.toBeInTheDocument();
    expect(combo("Altitude measured from")).toBeInTheDocument();
  });

  it("offers no place, zone or elongation frame for a global rule, and says its points", async () => {
    const { host } = render({ example: FROM_GROUND!.id });
    for (const name of ["Latitude (degrees north)", "Time zone"]) {
      expect(screen.queryByRole("textbox", { name })).not.toBeInTheDocument();
    }
    expect(
      screen.queryByRole("combobox", { name: "Elongation measured from" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/and for dawn at -41.29, 174.78/)).toBeVisible();
    await expectNoAxeViolations(host);
  });

  it("reports each typed change and keeps the earlier ones", async () => {
    const onChange = wire(render().host);
    const user = userEvent.setup();
    await user.clear(box("Altitude at least (degrees)"));
    await user.type(box("Altitude at least (degrees)"), "5");
    await user.selectOptions(combo("Elongation measured from"), "geocentric");
    expect(onChange).toHaveBeenLastCalledWith({
      altitude: "5",
      elongationFrame: "geocentric",
    });
  });

  it("starts again from another example when one is chosen", async () => {
    const onChange = wire(render().host);
    const user = userEvent.setup();
    await user.type(box("Time zone"), "x");
    await user.selectOptions(combo("Example"), SUMATRA!.id);
    expect(onChange).toHaveBeenLastCalledWith({ example: SUMATRA!.id });
    expect(box("Time zone")).toHaveValue("Asia/Jakarta");
    expect(box("Latitude (degrees north)")).toHaveValue("");
    expect(screen.getByText(/^Places: 5.89, 95.32;/)).toBeVisible();
    await user.selectOptions(combo("Example"), FROM_GROUND!.id);
    expect(
      screen.queryByRole("textbox", { name: "Time zone" }),
    ).not.toBeInTheDocument();
    await user.selectOptions(combo("Example"), "kuala-lumpur");
    expect(box("Time zone")).toHaveValue("Asia/Kuala_Lumpur");
  });

  it("shows a typed frame the list does not have", () => {
    render({ altitudeFrame: "sideways" });
    expect(combo("Altitude measured from")).toHaveDisplayValue("sideways");
  });

  it("marks the one field at fault, and clears it", async () => {
    const { host } = render();
    paintCriterionProblem(host, { field: "zone", code: "refused" });
    expect(box("Time zone")).toBeInvalid();
    expect(box("Time zone")).toHaveAccessibleDescription(
      /NO SIGNAL — refused by the library/,
    );
    await expectNoAxeViolations(host);
    paintCriterionProblem(host, { field: "altitude", code: "no-date" });
    expect(box("Time zone")).toBeValid();
    expect(box("Altitude at least (degrees)")).toBeValid();
    expect(box("Altitude at least (degrees)")).toHaveAccessibleDescription(
      /no date with this value/,
    );
    paintCriterionProblem(host, { field: "zone", code: "blank" });
    expect(box("Time zone")).toBeInvalid();
    expect(box("Time zone")).toHaveAccessibleDescription(/Nothing entered/);
    paintCriterionProblem(host, null);
    expect(box("Time zone")).toBeValid();
    expect(box("Altitude at least (degrees)")).not.toHaveAccessibleDescription(
      /no date/,
    );
  });
});
