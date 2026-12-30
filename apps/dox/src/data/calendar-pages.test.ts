// @vitest-environment jsdom
/**
 * Every calendar tool page says what its dates were checked against, points at the part of the
 * guide that covers its calendars, leads on to another tool and offers examples to try.
 */
import { screen, waitFor } from "@testing-library/dom";
import GithubSlugger from "github-slugger";
import { describe, expect, it } from "vitest";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { calendarGuideHref } from "~/lib/core-topics";
import { CALENDRICAL_OUTSIDE_TOOLS } from "~/lib/calendrical-calendars";
import { installJsdomShims } from "~/test/jsdom-shims";
import { renderWidget } from "~/test/render-widget";
import { ONWARD_LINKS } from "./onward-links";

installJsdomShims();

const raw = (files: Record<string, unknown>) => files as Record<string, string>;
const PAGES = raw(
  import.meta.glob("../content/docs/tools/*.mdx", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
);
const GUIDE = Object.values(
  raw(
    import.meta.glob(
      "../content/docs/guides/core-date-operations/calendar-systems.mdx",
      { eager: true, query: "?raw", import: "default" },
    ),
  ),
)[0]!;

const slugger = new GithubSlugger();
const ANCHORS = new Set(
  [...GUIDE.matchAll(/^#{2,4} (.+)$/gm)].map(([, heading]) =>
    slugger.slug(heading!.replaceAll("`", "")),
  ),
);

const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1, -4);
const topicOf = (source: string) =>
  /^topic: (calendars-\S+)$/m.exec(source)?.[1];

const CALENDAR_PAGES = Object.entries(PAGES).flatMap(([path, source]) => {
  const topic = topicOf(source);
  return topic === undefined ? [] : [{ name: nameOf(path), topic, source }];
});

/** The pages whose chat tool has a shorter name than the page. */
const CHAT_NAMES: Record<string, string> = {
  "calendrical-arithmetic-bench": "calendrical-bench",
  "lent-window-across-years": "lent-window",
  "lunar-new-year-finder": "lunar-new-year",
  "moving-feasts": "feasts",
};

/** The tool whose onward link carries a result, so it needs one chosen. */
const ARGS: Record<string, Record<string, unknown>> = {
  "rokuyo-day-finder": { rokuyo: "taian", year: 2026, date: "2026-01-01" },
};

/** Its link is built from a computed year; `moving-feasts-mount.test.tsx` follows it. */
const LINKED_ELSEWHERE = "moving-feasts";

const entries = Object.values(WIDGET_REGISTRY) as AnyWidgetEntry[];
const WIDGET_NAMES = new Set<string>(entries.map((entry) => entry.kind));

describe("calendar tool pages", () => {
  it("are found", () => {
    expect(CALENDAR_PAGES.length).toBeGreaterThan(50);
  });

  it.each(CALENDAR_PAGES)(
    "$name has its sources, a guide heading and examples",
    ({ source, topic }) => {
      expect(source).toMatch(/<EvidenceNote calendars="[^"]+" \/>/);
      expect(source).toContain("Worth trying");
      const anchor = calendarGuideHref(topic)?.split("#")[1];
      expect(ANCHORS).toContain(anchor);
    },
  );

  it.each(CALENDAR_PAGES.filter(({ name }) => name !== LINKED_ELSEWHERE))(
    "$name leads on to another tool",
    async ({ name }) => {
      const kind = CHAT_NAMES[name] ?? name;
      const entry = entries.find((e) => e.kind === kind)!;
      const widget = await renderWidget(entry, { args: ARGS[name] ?? {} });
      await waitFor(() => {
        const onward = screen.queryAllByRole("link").filter((link) => {
          const href = link.getAttribute("href") ?? "";
          const to =
            /[?&]w=([a-z0-9-]+)/.exec(href)?.[1] ??
            /\/tools\/([a-z0-9-]+)\//.exec(href)?.[1];
          return to !== undefined && to !== kind && to !== name;
        });
        expect(onward.length).toBeGreaterThan(0);
      });
      widget.destroy();
    },
  );

  it("names only real tools in the onward links", () => {
    for (const [from, links] of Object.entries(ONWARD_LINKS)) {
      expect([
        ...Object.keys(PAGES).map(nameOf),
        ...Object.values(CHAT_NAMES),
      ]).toContain(from);
      for (const [to] of links) expect(WIDGET_NAMES).toContain(to);
    }
  });

  it("names a real page for each calendar the converter leaves out", () => {
    for (const page of Object.values(CALENDRICAL_OUTSIDE_TOOLS))
      expect(Object.keys(PAGES).map(nameOf)).toContain(page);
  });
});
