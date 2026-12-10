import { type Browser, type BrowserType, type Page } from "@playwright/test";
import {
  UNLOCK_STORAGE_KEY,
  UNLOCK_STORAGE_VALUE,
} from "../../src/lib/slides/unlock";

/** What a slides browser test gets: whether a browser runs, and a page opener. */
interface DeckBrowser {
  /** `false` when there is no build to read: the test returns early. */
  live(): boolean;
  /** Opens `path` at the given viewport, unlocked, once `ready` matches. Closed after each test. */
  open(
    path: string,
    ready: string,
    width: number,
    height: number,
  ): Promise<Page>;
}

/**
 * Launches one engine for a `describe` block of slides browser tests and closes it after; call it
 * inside the block, beside `useDistServer`'s reader. Each page opens unlocked, as the speaker's
 * browser is: a locked deck reaches only its title slide.
 */
export function useDeckBrowser(
  type: BrowserType,
  dist: string | null,
  baseUrl: () => string | undefined,
): DeckBrowser {
  let browser: Browser | undefined;
  const pages: Page[] = [];
  beforeAll(async () => {
    if (dist !== null) browser = await type.launch();
  });
  afterEach(async () => {
    await Promise.all(pages.splice(0).map((p) => p.close()));
  });
  afterAll(async () => {
    await browser?.close();
  });
  return {
    live: () => browser !== undefined,
    async open(path, ready, width, height) {
      const base = baseUrl();
      if (browser === undefined || base === undefined)
        throw new Error("no browser");
      const page = await browser.newPage({ viewport: { width, height } });
      pages.push(page);
      await page.addInitScript(
        ([key, value]) => localStorage.setItem(key, value),
        [UNLOCK_STORAGE_KEY, UNLOCK_STORAGE_VALUE] as const,
      );
      await page.goto(`${base}${path}`);
      await page.waitForSelector(ready);
      return page;
    },
  };
}
