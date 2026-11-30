/**
 * `Footer.astro`'s accessibility link. The component cannot be
 * rendered here (it extends Starlight's footer), so its source is read for what a reader sees:
 * the link shows wherever the licence line does, and stays outside the disclosure so opening the
 * licence never hides or moves it. The popup and the data-credits row are covered by their own
 * render tests.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(dirname(fileURLToPath(import.meta.url)));
const footer = readFileSync(join(SRC, "components/Footer.astro"), "utf8");

describe("the footer's accessibility link", () => {
  const licenceBlock = footer.slice(
    footer.indexOf("{!inChatShell && !onLanding"),
  );
  const link =
    "<Link href={ACCESSIBILITY_URL}>{ACCESSIBILITY_LINK_TEXT}</Link>";

  it("shows under the same condition as the licence line", () => {
    expect(licenceBlock).toContain(link);
    expect(licenceBlock.indexOf(link)).toBeLessThan(
      licenceBlock.indexOf("<details"),
    );
  });

  it("sits outside the licence disclosure", () => {
    const open = licenceBlock.indexOf("<details");
    const close = licenceBlock.indexOf("</details>");
    expect(licenceBlock.slice(open, close)).not.toContain("ACCESSIBILITY");
  });
});
