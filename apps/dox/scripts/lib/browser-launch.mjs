/**
 * The one place a gate launches a browser, and the key it presses to move focus in it.
 *
 * Playwright 1.63's Firefox does not launch on macOS 27 ("Could not find profile folder"). When
 * `GMT_PW_FIREFOX_WS` names a Playwright run-server (see `scripts/firefox-server.mjs`), Firefox
 * connects to it instead and reaches the host's static server through Playwright's network
 * tunnel. Chromium and WebKit, and Firefox with the variable unset (CI), launch as before.
 *
 * The runbook is `context/dox/built/tier-6-runbooks.md`, "Firefox on macOS 27 (Docker route)". That
 * entry also says how to retire this route: delete `firefoxEndpoint` and the connect branch,
 * and keep `launchBrowser` as the single launch seam.
 */

import { chromium, firefox, webkit } from "@playwright/test";

const ENGINES = { chromium, firefox, webkit };

/**
 * The key that moves focus to the next control in `name`. Safari on macOS, and so Playwright's
 * WebKit, leaves buttons and sliders out of the Tab order unless the reader turns on "Press Tab to
 * highlight each item" or presses Option+Tab, which walks every control. Plain Tab there reaches
 * only links and fields, on every site, so WebKit's run presses Option+Tab. Chromium's and
 * Firefox's Tab walks every control.
 *
 * @param {"chromium" | "firefox" | "webkit"} name
 */
export const tabKey = (name) => (name === "webkit" ? "Alt+Tab" : "Tab");

/**
 * The engines a `*.browser.test.ts` file runs in, from `DOX_BROWSERS` (comma-separated), or
 * Chromium alone when it is unset or empty. Every PR runs Chromium (`ci.yml`); WebKit runs once a
 * week (`dox-gates-weekly.yml`).
 *
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {["chromium" | "firefox" | "webkit", import("@playwright/test").BrowserType][]}
 */
export function testEngines(env = process.env) {
  const names = (env.DOX_BROWSERS?.trim() || "chromium")
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "");
  return names.map((name) => {
    if (!Object.hasOwn(ENGINES, name)) {
      throw new Error(
        `DOX_BROWSERS names "${name}": chromium, firefox and webkit run here.`,
      );
    }
    return [
      /** @type {"chromium" | "firefox" | "webkit"} */ (name),
      ENGINES[/** @type {keyof typeof ENGINES} */ (name)],
    ];
  });
}

/**
 * Whether `DOX_BROWSERS` runs `name`. `vitest.browser.config.ts` leaves the Chromium-only files
 * out of a run that does not, which has not installed Chromium.
 *
 * @param {"chromium" | "firefox" | "webkit"} name
 * @param {NodeJS.ProcessEnv} [env]
 */
export const testsRunIn = (name, env = process.env) =>
  testEngines(env).some(([engine]) => engine === name);

/** Playwright's `exposeNetwork` keyword for localhost, `*.localhost`, 127.0.0.1 and [::1]. */
const LOOPBACK = "<loopback>";

/** The Firefox run-server to connect to, or `null` to launch Firefox itself. */
export function firefoxEndpoint(env = process.env) {
  const value = (env.GMT_PW_FIREFOX_WS ?? "").trim();
  if (value === "") return null;
  if (!/^wss?:\/\//.test(value)) {
    throw new Error(
      `GMT_PW_FIREFOX_WS must be a ws:// or wss:// URL, got "${value}"`,
    );
  }
  return value;
}

/**
 * @param {"chromium" | "firefox" | "webkit"} name
 * @param {object} [options] Playwright launch options.
 * @param {{ engines?: typeof ENGINES, env?: NodeJS.ProcessEnv }} [inject] Test seams.
 */
export async function launchBrowser(name, options = {}, inject = {}) {
  const engines = inject.engines ?? ENGINES;
  const engine = Object.hasOwn(engines, name) ? engines[name] : undefined;
  if (!engine) {
    throw new Error(
      `Unknown browser "${name}": chromium, firefox and webkit run here.`,
    );
  }
  const endpoint = name === "firefox" ? firefoxEndpoint(inject.env) : null;
  // Playwright's default SIGTERM handler closes the browsers and leaves the process running, so a
  // runner that stops a gate at its deadline would watch it go on to record every page as a crash.
  // Without it SIGTERM ends the gate, as the runner means it to.
  if (endpoint === null)
    return engine.launch({ handleSIGTERM: false, ...options });
  const browser = await engine.connect(endpoint, {
    exposeNetwork: LOOPBACK,
    timeout: 30_000,
  });
  console.error(`firefox: connected to ${endpoint} (${browser.version()})`);
  return browser;
}
