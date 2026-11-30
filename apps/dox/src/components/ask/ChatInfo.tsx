/**
 * The `/dox` fine print: the note that AI writes the answers, and the site's licence note.
 *
 * On a wide screen both show inline: `AccuracyNote` under the composer and the licence line in
 * the shell's footer (`DoxPage`), closed until the reader opens it. On a phone they took about 170px of a 600px screen, so there both
 * are hidden and `ChatInfo`, an info button at the start of the composer's control bar, opens
 * them together in a popup. CSS picks the form (gmt-hive.css, "Fine print"), so the
 * server-rendered page is already right. Native `popover` gives Escape, outside click and focus
 * return with no script, as the data credits do.
 */
import { useId } from "react";
import { InfoIcon } from "lucide-react";
import { gmtStats } from "~/data/gmt-stats";
import {
  ACCESSIBILITY_LINK_TEXT,
  ACCESSIBILITY_URL,
} from "~/lib/accessibility-statement";
import {
  LICENCE_LEAD,
  LICENCE_LINK_TEXT,
  LICENCE_SUMMARY,
  LICENCE_URL,
} from "~/lib/licence";
import { Link } from "./Link";

/** A fixed locale, so the server render and the browser agree on the digits. */
const GMT_TEST_COUNT = new Intl.NumberFormat("en-US").format(gmtStats.tests);

/** The prose comes from a free model and can be wrong; a widget runs the library itself. */
export function AccuracyNote({ className }: { className?: string }) {
  return (
    <p className={className}>
      Free AI models write Dox&rsquo;s answers and can get things wrong, so
      check them before you rely on them. The widgets and tools run{" "}
      <code>@northguild/gmt</code> itself, checked by {GMT_TEST_COUNT} tests.
    </p>
  );
}

export function LicenceNote({ className }: { className?: string }) {
  return (
    <p className={className}>
      {LICENCE_LEAD} <Link href={LICENCE_URL}>{LICENCE_LINK_TEXT}</Link>.
    </p>
  );
}

/** The footer form: one closed line that opens to the note. The phone popup shows the note itself. */
export function LicenceDisclosure({ className }: { className?: string }) {
  return (
    <details className={`gmt-licence${className ? ` ${className}` : ""}`}>
      <summary>{LICENCE_SUMMARY}</summary>
      <p>
        {LICENCE_LEAD} <Link href={LICENCE_URL}>{LICENCE_LINK_TEXT}</Link>.
      </p>
    </details>
  );
}

/** The accessibility statement's link: beside the licence line in the shell, in the popup on a phone. */
export function AccessibilityLink() {
  return <Link href={ACCESSIBILITY_URL}>{ACCESSIBILITY_LINK_TEXT}</Link>;
}

export function ChatInfo() {
  const panelId = useId();
  return (
    <>
      <button
        type="button"
        className="gmt-hive-info gmt-sonar-focus"
        popoverTarget={panelId}
        data-cue=""
        aria-label="About Dox's answers, licences and accessibility"
      >
        <InfoIcon aria-hidden="true" />
      </button>
      <section
        id={panelId}
        popover="auto"
        aria-label="Fine print"
        className="gmt-hive-info-panel gmt-popover"
      >
        <AccuracyNote />
        <LicenceNote />
        <p>
          <AccessibilityLink />
        </p>
      </section>
    </>
  );
}
