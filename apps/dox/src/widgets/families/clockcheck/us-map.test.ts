// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { usLegend, usView, type UsViewOptions } from "./us-map";

const VIEW: UsViewOptions = {
  scope: "t-today",
  mapTitle: "US time zones today",
  pickTitle: "Pick a time zone",
  hint: "Press a zone.",
  listLabel: "Zones, scrollable list",
  items: [],
  mapHeight: 400,
  legend: usLegend("t-today", []),
  caption: "Insets are not to scale.",
  pin: {
    nameLabel: "Place",
    placeholder: "None",
    startKind: "no-data",
    fields: [{ key: "time", label: "Local time", size: "row" }],
  },
};

describe("usView sources", () => {
  it("states each source as a link in a line of its own under the caption", () => {
    renderHtml(
      usView({
        ...VIEW,
        sources: [
          { link: "the tz notes", href: "https://example.org/tz" },
          ", ",
          { link: "the research notes", href: "https://example.org/r" },
        ],
      }),
    );
    const line = screen.getByText(/^Sources:/);
    expect(line).toHaveTextContent("Sources: the tz notes, the research notes");
    expect(screen.getByRole("link", { name: "the tz notes" })).toHaveAttribute(
      "href",
      "https://example.org/tz",
    );
    const caption = screen.getByText("Insets are not to scale.");
    expect(
      caption.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("leaves the markup as it was without sources", () => {
    const { host } = renderHtml(usView(VIEW));
    expect(host).not.toHaveTextContent("Sources:");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { host } = renderHtml(
      usView({
        ...VIEW,
        sources: [{ link: "the tz notes", href: "https://example.org/tz" }],
      }),
    );
    await expectNoAxeViolations(host);
  });
});
