// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { expectNoAxeViolations } from "~/test/render-widget";

const cue = vi.hoisted(() => vi.fn());
vi.mock("~/lib/sound/cue", () => ({ cue: (name: string) => cue(name) }));
import { raw } from "../../builders";
import { renderHtml } from "../../test-fixture";
import { LINK_COPIED_TEXT, SHARE_TAG } from "./share";

const URL_TEXT = "https://x.test/a";

/** The element around the button and status region the page renders for it. */
const markup = raw(
  `<${SHARE_TAG} share-title="NorthGuild" text="${URL_TEXT}"><button type="button">Share NorthGuild</button><span role="status"></span></${SHARE_TAG}>`,
);

const share = vi.fn<(data: ShareData) => Promise<void>>();
const writeText = vi.fn<(text: string) => Promise<void>>();

/** A rendered element and a user whose clicks run on the fake clock. */
function setup({ sheet }: { sheet: boolean }) {
  // setup() installs its own clipboard, so the fake one goes in after it.
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
  if (sheet)
    Object.defineProperty(navigator, "share", {
      value: share,
      configurable: true,
    });
  const fixture = renderHtml(markup);
  const press = async () => {
    await user.click(screen.getByRole("button", { name: "Share NorthGuild" }));
    await vi.advanceTimersByTimeAsync(0);
  };
  return { fixture, press, status: screen.getByRole("status") };
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  cue.mockClear();
  share.mockReset().mockResolvedValue(undefined);
  writeText.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, "share");
});

const named = (name: string) => Object.assign(new Error(name), { name });

describe("the share element", () => {
  it("opens the device's share sheet with the title and address", async () => {
    const { press, status } = setup({ sheet: true });
    await press();
    expect(share).toHaveBeenCalledExactlyOnceWith({
      title: "NorthGuild",
      url: URL_TEXT,
    });
    expect(writeText).not.toHaveBeenCalled();
    expect(status).toBeEmptyDOMElement();
  });

  it("says nothing when the reader closes the sheet", async () => {
    share.mockRejectedValue(named("AbortError"));
    const { press, status } = setup({ sheet: true });
    await press();
    expect(writeText).not.toHaveBeenCalled();
    expect(status).toBeEmptyDOMElement();
    expect(cue).not.toHaveBeenCalled();
  });

  it.each`
    case                   | sheet    | refusal
    ${"the sheet refuses"} | ${true}  | ${"NotAllowedError"}
    ${"there is no sheet"} | ${false} | ${"NotAllowedError"}
  `(
    "copies the address when $case, then clears the status",
    async ({ sheet, refusal }) => {
      share.mockRejectedValue(named(refusal));
      const { press, status } = setup({ sheet });
      await press();
      expect(writeText).toHaveBeenCalledExactlyOnceWith(URL_TEXT);
      expect(status).toHaveTextContent(LINK_COPIED_TEXT);
      expect(cue.mock.calls).toEqual([["copy"]]);
      await vi.advanceTimersByTimeAsync(1600);
      expect(status).toBeEmptyDOMElement();
    },
  );

  it("shows the address, and keeps it, when it cannot be copied", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    const { press, status } = setup({ sheet: false });
    await press();
    expect(status).toHaveTextContent(URL_TEXT);
    expect(cue.mock.calls).toEqual([["error"]]);
    await vi.advanceTimersByTimeAsync(1600);
    expect(status).toHaveTextContent(URL_TEXT);
  });

  it("leaves no timer behind when it is removed", async () => {
    const { press, fixture } = setup({ sheet: false });
    await press();
    const pending = vi.getTimerCount();
    fixture.first().remove();
    expect(vi.getTimerCount()).toBe(pending - 1);
  });

  it("has no accessibility violations", async () => {
    const { press, fixture } = setup({ sheet: false });
    await press();
    vi.useRealTimers();
    await expectNoAxeViolations(fixture.host);
  });
});
