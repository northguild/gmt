// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { BAHAI_PUBLISHED } from "~/data/calendar-ranges";
import { isComputed, type PublishedLimit } from "~/lib/published-limit";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { paintPublishedNote, publishedNote } from "./published-note";

const LIMIT = BAHAI_PUBLISHED;

describe("isComputed", () => {
  it("is false at the limit and before it, true one year past", () => {
    expect(isComputed(LIMIT, LIMIT.lastYear - 1)).toBe(false);
    expect(isComputed(LIMIT, LIMIT.lastYear)).toBe(false);
    expect(isComputed(LIMIT, LIMIT.lastYear + 1)).toBe(true);
  });
});

/** The link a reader can reach: none while the note is inert. */
const reachableLink = (): HTMLElement | null => {
  const note = screen.getByRole("note", { name: "Published dates" });
  return note.hasAttribute("inert")
    ? null
    : within(note).getByRole("link", { name: "Source" });
};

describe("publishedNote", () => {
  const note = (year: number | null, limit: PublishedLimit | null = LIMIT) =>
    renderHtml(publishedNote({ part: "note", limit, year }));

  it("says the year is computed and links the rule, past the limit", () => {
    const { host } = note(LIMIT.lastYear + 1);
    expect(host).toHaveTextContent("Computed by the library.");
    expect(host).toHaveTextContent(`up to ${LIMIT.yearLabel}`);
    expect(reachableLink()).toHaveAttribute("href", LIMIT.rule.href);
  });

  it("keeps the room and takes the link out of reach at the limit and with no year", () => {
    for (const year of [LIMIT.lastYear, null]) {
      const { host } = note(year);
      expect(reachableLink()).toBeNull();
      host.replaceChildren();
    }
  });

  it("moves its text and its switch together when the limit moves", () => {
    const moved: PublishedLimit = {
      ...LIMIT,
      lastYear: 300,
      yearLabel: "300 BE",
    };
    const { host } = note(LIMIT.lastYear + 1, moved);
    expect(reachableLink()).toBeNull();
    expect(host).toHaveTextContent("up to 300 BE");
    host.replaceChildren();
    note(301, moved);
    expect(reachableLink()).not.toBeNull();
  });

  it("says which years are checked where the limit has a first year, and links both sources", () => {
    const { publisher: _, ...rest } = LIMIT;
    const checked: PublishedLimit = {
      ...rest,
      rule: { title: "An almanac", href: "https://example.com/almanac" },
      table: { title: "A notice", href: "https://example.com/notice" },
      firstYear: 2080,
      lastYear: 2083,
      yearLabel: "2083 BS",
    };
    for (const year of [2079, 2084]) {
      const { host } = note(year, checked);
      expect(host).toHaveTextContent(
        "Computed by the library. Month lengths are checked against official calendars for 2080 to 2083 BS.",
      );
      for (const source of [checked.rule, checked.table]) {
        expect(
          screen.getByRole("link", { name: source.title }),
        ).toHaveAttribute("href", source.href);
      }
      host.replaceChildren();
    }
    note(2080, checked);
    expect(
      screen.getByRole("note", { name: "Published dates" }),
    ).toHaveAttribute("inert");
  });

  it("draws nothing for a calendar with no limit", () => {
    note(250, null);
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("switches in place without replacing a node", () => {
    note(LIMIT.lastYear);
    const el = screen.getByRole("note", { name: "Published dates" });
    const source = within(el).getByRole("link", { name: "Source" });
    paintPublishedNote(el, LIMIT, LIMIT.lastYear + 1);
    expect(screen.getByRole("note", { name: "Published dates" })).toBe(el);
    expect(within(el).getByRole("link", { name: "Source" })).toBe(source);
    expect(reachableLink()).toBe(source);
    paintPublishedNote(el, LIMIT, LIMIT.lastYear);
    expect(reachableLink()).toBeNull();
  });

  it("has no axe violations on or off", async () => {
    const on = note(LIMIT.lastYear + 1);
    await expectNoAxeViolations(on.host);
    on.host.replaceChildren();
    const off = note(LIMIT.lastYear);
    await expectNoAxeViolations(off.host);
  });
});
