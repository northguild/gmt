// @vitest-environment jsdom
/**
 * The About page, read off the built site: its headings, owners, links and sidebar place, the
 * set heading id, and no name that an ad blocker hides.
 *
 * Needs a build; each test returns early without one and throws under `DOX_DIST_REQUIRED`.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { within } from "@testing-library/dom";
import {
  DISCORD_URL,
  OWNERS,
  PROJECTS,
  SUPPORT,
  WAYS,
  profileUrl,
} from "../src/data/about";
import { LANDING_URL } from "../src/lib/site";
import { distDirOrSkip } from "./dist-dir";

const SIDEBAR_LABEL = "About and sponsor";
const BARRED_NAMES = [
  "share-title",
  "share-buttons",
  "social-links",
  "social_icons",
];
const BARRED_WORDS = new Set([
  "ad",
  "ads",
  "advert",
  "advertisement",
  "banner",
  "promo",
]);

/** Whether a filter list is likely to hide an element by this name. */
const isHidden = (name: string): boolean =>
  /sponsor/i.test(name) ||
  BARRED_NAMES.includes(name) ||
  name
    .split(/[-_]|(?<=[a-z0-9])(?=[A-Z])/)
    .some((word) => BARRED_WORDS.has(word.toLowerCase()));

/** Every name a filter rule can read in `root` and below it. Text, `title` and `aria-label` are not names. */
function namesIn(root: Element): string[] {
  const names: string[] = [];
  for (const el of [root, ...root.querySelectorAll("*")]) {
    names.push(...el.classList);
    if (el.id) names.push(el.id);
    if (el.localName.includes("-")) names.push(el.localName);
    for (const { name, value } of el.attributes) {
      if (name.startsWith("data-")) names.push(name.slice("data-".length));
      if (
        [
          "aria-labelledby",
          "aria-describedby",
          "aria-controls",
          "popovertarget",
          "for",
        ].includes(name)
      )
        names.push(...value.split(/\s+/).filter(Boolean));
      if (name === "href" && value.startsWith("#") && value.length > 1)
        names.push(value.slice(1));
      if (["href", "src"].includes(name) && value.includes("/_astro/"))
        names.push(value.split("/_astro/")[1]!.replace(/[?#].*$/, ""));
    }
  }
  return names;
}

const dist = distDirOrSkip();
const pages = dist === null ? null : resolve(dist, "gmt");

/**
 * The built About page in the test's own document, or null without a build. A parsed document has
 * no window, and role queries read computed style through one. The document keeps its own `<body>`:
 * `screen` is bound to it, and the files that share this worker use the same `screen`.
 */
function page(): Document | null {
  if (pages === null) return null;
  // Without its style blocks: jsdom cannot parse them and logs an error for each.
  const html = readFileSync(
    resolve(pages, "about", "index.html"),
    "utf8",
  ).replace(/<style[\s\S]*?<\/style>/g, "");
  const built = new DOMParser().parseFromString(html, "text/html");
  document.head.innerHTML = built.head.innerHTML;
  document.body.className = built.body.className;
  document.body.innerHTML = built.body.innerHTML;
  return document;
}

afterEach(() => {
  document.head.replaceChildren();
  document.body.className = "";
  document.body.replaceChildren();
});

const mainOf = (doc: Document): HTMLElement =>
  within(doc.body).getByRole("main");

/** The anchors in `root` that go to `href`. */
const linksTo = (root: Element, href: string): HTMLAnchorElement[] =>
  [...root.querySelectorAll("a")].filter(
    (a) => a.getAttribute("href") === href,
  );

describe("the built About page", () => {
  it("has its four sections in order", () => {
    const doc = page();
    if (doc === null) return;
    expect(
      [...mainOf(doc).querySelectorAll("h2")].map((h) => h.textContent?.trim()),
    ).toEqual([
      "Who we are",
      "Sponsor us",
      "Other ways to help",
      "Our projects",
    ]);
  });

  it("shows no industry tag by its title, on the page or its .md twin", () => {
    const doc = page();
    if (doc === null) return;
    expect(
      within(mainOf(doc)).queryByRole("list", { name: "Industry" }),
    ).toBeNull();
    expect(readFileSync(resolve(pages!, "about.md"), "utf8")).not.toContain(
      "Industry:",
    );
  });

  it("shows both owners, each with a location", () => {
    const doc = page();
    if (doc === null) return;
    for (const owner of OWNERS) {
      const [link] = linksTo(mainOf(doc), profileUrl(owner.login));
      const row = link?.closest("li");
      expect(row).toHaveTextContent(owner.name);
      expect(row).toHaveTextContent(owner.location);
    }
  });

  it("opens every address elsewhere in a new tab, and northguild.dev in the same one", () => {
    const doc = page();
    if (doc === null) return;
    const hrefs = [
      ...OWNERS.map((o) => profileUrl(o.login)),
      SUPPORT.action.href,
      SUPPORT.host.href,
      ...WAYS.star.actions.map((a) => a.href),
      WAYS.discord.action.href,
      ...PROJECTS.flatMap((p) => p.actions.map((a) => a.href)),
    ];
    for (const href of hrefs) {
      const links = linksTo(mainOf(doc), href);
      expect(links.length, href).toBeGreaterThan(0);
      for (const link of links)
        if (href.startsWith(LANDING_URL))
          expect(link.getAttribute("target"), href).toBeNull();
        else {
          expect(link.getAttribute("target"), href).toBe("_blank");
          expect(link.getAttribute("rel"), href).toContain("noopener");
        }
    }
  });

  it("is the sidebar's last top-level entry", () => {
    const doc = page();
    if (doc === null) return;
    const top = doc.querySelector("#starlight__sidebar ul.top-level");
    expect(top?.lastElementChild).toHaveTextContent(SIDEBAR_LABEL);
  });

  it("takes the Discord address from one place", () => {
    const doc = page();
    if (doc === null) return;
    expect(linksTo(mainOf(doc), DISCORD_URL).length).toBeGreaterThan(0);
    const header = doc.querySelector("header")!;
    expect(linksTo(header, DISCORD_URL).length).toBeGreaterThan(0);
    const config = readFileSync(
      resolve(import.meta.dirname, "..", "astro.config.mjs"),
      "utf8",
    );
    expect(config).toContain("DISCORD_URL");
    expect(config).not.toContain("discord.gg");
  });
});

describe("Heading id", () => {
  it("names the heading, its anchor link and its contents entry support-us", () => {
    const doc = page();
    if (doc === null) return;
    const heading = within(mainOf(doc)).getByRole("heading", {
      name: "Sponsor us",
    });
    expect(heading).toHaveAttribute("id", "support-us");
    expect(linksTo(heading.parentElement!, "#support-us")).toHaveLength(1);
    const contents = doc.querySelector("starlight-toc")!;
    expect(linksTo(contents, "#support-us")[0]).toHaveTextContent("Sponsor us");
  });

  it("leaves the comment out of the .md twin", () => {
    if (pages === null) return;
    const twin = readFileSync(resolve(pages, "about.md"), "utf8");
    expect(twin).toContain("## Sponsor us");
    expect(twin).not.toContain("heading-id");
  });
});

describe("Names ad blockers hide", () => {
  it("has none in the header, the mobile menu, the contents list or the page", () => {
    const doc = page();
    if (doc === null) return;
    const regions = [
      "header",
      "#starlight__sidebar",
      "starlight-toc",
      "mobile-starlight-toc",
      "main",
    ].flatMap((selector) => [...doc.querySelectorAll(selector)]);
    expect(regions.length).toBeGreaterThanOrEqual(4);
    expect(regions.flatMap(namesIn).filter(isHidden)).toEqual([]);
  });

  it("still says sponsor where a reader reads it", () => {
    const doc = page();
    if (doc === null) return;
    const main = within(mainOf(doc));
    expect(
      main.getByRole("heading", { name: "Sponsor us" }),
    ).toBeInTheDocument();
    expect(
      main.getByRole("link", { name: SUPPORT.action.label }),
    ).toBeInTheDocument();
    expect(doc.querySelector("#starlight__sidebar")).toHaveTextContent(
      SIDEBAR_LABEL,
    );
  });

  it.each`
    markup                                        | hidden
    ${'<p class="sponsor-text">x</p>'}            | ${["sponsor-text"]}
    ${'<p id="topBanner">x</p>'}                  | ${["topBanner"]}
    ${'<p class="share-title gmt-share">x</p>'}   | ${["share-title"]}
    ${'<gmt-share share-title="x">x</gmt-share>'} | ${[]}
  `("reads $markup as $hidden", ({ markup, hidden }) => {
    const doc = new DOMParser().parseFromString(markup, "text/html");
    expect(namesIn(doc.body).filter(isHidden)).toEqual(hidden);
  });
});
