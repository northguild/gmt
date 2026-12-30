// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { filings } from "../data/upstream-filings";
import { expectNoAxeViolations } from "~/test/render-widget";
import { button } from "../widgets/builders/button";
import { html, setHtml } from "../widgets/builders/html";
import { CARD_FILTERS, cardFilter } from "./upstream-cards";
import { FIRST_CARDS, mountUpstreamFilter } from "./upstream-filter";

/** The tracker's markup, as `UpstreamTracker.astro` writes it, with one card per real filing. */
function render(): {
  root: HTMLElement;
  user: ReturnType<typeof userEvent.setup>;
} {
  const root = document.createElement("div");
  setHtml(
    root,
    html`<div data-controls hidden>
        <div data-filters role="group" aria-label="Show reports about">
          ${CARD_FILTERS.map((f) =>
            button({
              id: `upstream-filter-${f.id}`,
              label: f.label,
              pressed: false,
            }),
          )}
        </div>
        <p data-count role="status"></p>
      </div>
      <ul aria-label="Reports">
        ${filings.map(
          (f) =>
            html`<li data-filter="${cardFilter(f)}">
              <a href="${f.url}">${f.url}</a>
            </li>`,
        )}
      </ul>
      <div data-show-all>
        ${button({ id: "upstream-show-all", label: "Show all" })}
      </div>`,
  );
  document.body.append(root);
  mountUpstreamFilter(root, { signal: controller.signal });
  return { root, user: userEvent.setup() };
}

let controller: AbortController;

beforeEach(() => {
  controller = new AbortController();
});

afterEach(() => {
  controller.abort();
  document.body.replaceChildren();
});

const shownLinks = () =>
  within(screen.getByRole("list", { name: "Reports" }))
    .getAllByRole("link")
    .map((a) => a.getAttribute("href"));

const inGroup = (id: string) =>
  filings.filter((f) => cardFilter(f) === id).map((f) => f.url);

describe("the upstream card filter", () => {
  it("shows the first cards, then all of them", async () => {
    const { user } = render();
    expect(shownLinks()).toEqual(
      filings.slice(0, FIRST_CARDS).map((f) => f.url),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      `Showing ${FIRST_CARDS} of ${filings.length} reports.`,
    );

    await user.click(
      screen.getByRole("button", { name: `Show all ${filings.length}` }),
    );
    expect(shownLinks()).toEqual(filings.map((f) => f.url));
    expect(
      screen.queryByRole("button", { name: /^Show all/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: filings[FIRST_CARDS]!.url }),
    ).toHaveFocus();
  });

  it("shows each button's group, and the groups add up to every filing", async () => {
    const { user } = render();
    let total = 0;
    for (const { id, label } of CARD_FILTERS) {
      const expected = inGroup(id);
      const toggle = screen.getByRole("button", { name: label });
      await user.click(toggle);
      expect(toggle).toBePressed();
      expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(1);
      expect(screen.getByRole("status")).toHaveTextContent(
        `of ${expected.length} reports.`,
      );
      const all = screen.queryByRole("button", {
        name: `Show all ${expected.length}`,
      });
      if (all) await user.click(all);
      expect(shownLinks()).toEqual(expected);
      total += expected.length;
    }
    expect(total).toBe(filings.length);
  });

  it("shows every card again when the pressed button is pressed", async () => {
    const { user } = render();
    const toggle = screen.getByRole("button", {
      name: CARD_FILTERS[0].label,
    });
    await user.click(toggle);
    await user.click(toggle);
    expect(toggle).not.toBePressed();
    expect(screen.getByRole("status")).toHaveTextContent(
      `of ${filings.length} reports.`,
    );
  });

  it("stops listening when its signal aborts", async () => {
    const { user } = render();
    controller.abort();
    const toggle = screen.getByRole("button", { name: CARD_FILTERS[0].label });
    await user.click(toggle);
    expect(toggle).not.toBePressed();
  });

  it("has no axe violations", async () => {
    const { root } = render();
    await expectNoAxeViolations(root);
  });
});
