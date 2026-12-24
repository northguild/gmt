// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { expectNoAxeViolations } from "~/test/render-widget";
import { plane } from "../../builders/plane";
import { renderHtml } from "../../test-fixture";
import type { PlanePoint } from "./plane";

const axis = { min: 0, max: 10, step: 1, unit: "°" };

// oxlint-disable-next-line dox-test/no-house-class -- the element's own event names
const EVENTS = ["gmt-plane-input", "gmt-plane-change"];

function setup() {
  const { host } = renderHtml(
    plane({
      id: "p",
      x: { ...axis, label: "Across" },
      y: { ...axis, max: 5, label: "Up" },
      label: "A drawing",
      regions: [],
      point: null,
      lost: null,
    }),
  );
  const heard: [string, PlanePoint][] = [];
  for (const type of EVENTS) {
    host.addEventListener(type, (e) =>
      heard.push([e.type.slice(10), (e as CustomEvent<PlanePoint>).detail]),
    );
  }
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    width: 200,
    height: 100,
  } as DOMRect);
  const area = screen.getByRole("img", { name: "A drawing" });
  return { area, heard, host, user: userEvent.setup() };
}

afterEach(() => vi.restoreAllMocks());

const at = (clientX: number, clientY: number) => ({
  coords: { clientX, clientY },
});

describe("the plane element", () => {
  it("is a picture with no axe finding", async () => {
    const { host } = setup();
    await expectNoAxeViolations(host);
  });

  it("follows a mouse drag, snapped and kept inside, with y rising", async () => {
    const { area: target, heard, user } = setup();
    await user.pointer([
      { keys: "[MouseLeft>]", target, ...at(58, 100) },
      { target, ...at(59, 100) },
      { target, ...at(900, -40) },
      { keys: "[/MouseLeft]", target, ...at(900, -40) },
    ]);
    expect(heard).toEqual([
      ["input", { x: 3, y: 0 }],
      ["input", { x: 10, y: 5 }],
      ["change", { x: 10, y: 5 }],
    ]);
  });

  it("moves the point where a finger taps", async () => {
    const { area: target, heard, user } = setup();
    await user.pointer({ keys: "[TouchA>]", target, ...at(100, 40) });
    expect(heard).toEqual([]);
    await user.pointer({ keys: "[/TouchA]", target, ...at(100, 40) });
    expect(heard).toEqual([
      ["input", { x: 5, y: 3 }],
      ["change", { x: 5, y: 3 }],
    ]);
  });

  it("does not follow a finger that started off the point", async () => {
    const { area: target, heard, user } = setup();
    await user.pointer([
      { keys: "[TouchA>]", target, ...at(100, 40) },
      { pointerName: "TouchA", target, ...at(100, 10) },
    ]);
    expect(heard).toEqual([]);
  });
});
