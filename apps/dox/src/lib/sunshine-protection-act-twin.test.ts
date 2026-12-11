/**
 * @vitest-environment jsdom
 *
 * The Sunshine Protection Act page's Markdown twin holds every section the page shows, and every
 * source link the page renders.
 */
import { setHtml } from "~/widgets/builders";
import {
  GENERAL_HEADING,
  SOFTWARE_HEADING,
} from "../data/sunshine-protection-act-guidance";
import { renderMdxComponents } from "./mdx-jsx";
import { runtimeTzVersion } from "./runtime-tz";
import { sunshineImplications } from "./sunshine-implications";
import { renderSunshineProtectionActTemplate } from "./sunshine-protection-act-mount";
import { sunshineSections } from "./sunshine-sections";

const twin = (): string =>
  renderMdxComponents("<SunshineProtectionAct />\n\n<SunshineImplications />");

/** Every link of the page that leaves the site, read from the HTML a visitor gets. */
function renderedHrefs(): string[] {
  const host = document.createElement("div");
  setHtml(host, renderSunshineProtectionActTemplate());
  const cards = document.createElement("div");
  setHtml(cards, sunshineSections());
  return [...host.querySelectorAll("a"), ...cards.querySelectorAll("a")]
    .map((anchor) => anchor.getAttribute("href") ?? "")
    .filter((href) => href.startsWith("https:"));
}

describe("the Sunshine Protection Act Markdown twin", () => {
  it("has both headings and one heading per figure, in page order", () => {
    const md = twin();
    const { general, software } = sunshineImplications();
    const headings = [...general, ...software].map(
      (figure) => `### ${figure.heading}`,
    );
    const at = [
      `## ${GENERAL_HEADING}`,
      ...headings.slice(0, general.length),
      `## ${SOFTWARE_HEADING}`,
      ...headings.slice(general.length),
    ].map((heading) => md.indexOf(heading));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("names the tz version the figures came from", () => {
    expect(twin()).toContain(runtimeTzVersion());
  });

  it("carries every source link the page renders", () => {
    const md = twin();
    const hrefs = renderedHrefs();
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of new Set(hrefs)) expect(md).toContain(`(${href})`);
  });
});
