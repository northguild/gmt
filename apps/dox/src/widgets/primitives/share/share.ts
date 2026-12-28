/**
 * <gmt-share>: send a page address to someone.
 *
 * Pattern: WAI-ARIA APG Button, https://www.w3.org/WAI/ARIA/apg/patterns/button/
 * The element wraps a native button the page renders, and a `role="status"` region. A click opens
 * the device's share sheet (`text` is the address, `share-title` its title). A closed sheet says
 * nothing. With no sheet, or one that refuses, the address is copied and the region says so; where
 * it cannot be copied either, the region shows the address, to copy by hand, until the next click.
 * A success plays the copy sound and a failure the error one; the button carries `data-cue` so the
 * press ping stays out.
 */
import { cue } from "~/lib/sound/cue";
import { KitElement } from "../base";

/** The element's name, for `define.ts` and for markup written by script. */
export const SHARE_TAG = "gmt-share";

export const LINK_COPIED_TEXT = "Link copied";

const RESET_MS = 1500;

export class GmtShare extends KitElement {
  #timer: ReturnType<typeof setTimeout> | undefined;

  get text(): string {
    return this.getAttribute("text") ?? "";
  }

  #say(message: string): void {
    const status = this.querySelector('[role="status"]');
    if (status) status.textContent = message;
  }

  async #share(signal: AbortSignal): Promise<void> {
    clearTimeout(this.#timer);
    this.#say("");
    const url = this.text;
    if (navigator.share) {
      try {
        await navigator.share({
          title: this.getAttribute("share-title") ?? "",
          url,
        });
        return;
      } catch (error) {
        if ((error as Error | undefined)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      if (signal.aborted) return;
      cue("error");
      this.#say(url);
      return;
    }
    if (signal.aborted) return;
    cue("copy");
    this.#say(LINK_COPIED_TEXT);
    this.#timer = setTimeout(() => this.#say(""), RESET_MS);
  }

  override disconnectedCallback(): void {
    clearTimeout(this.#timer);
    super.disconnectedCallback();
  }

  protected wire(signal: AbortSignal): void {
    this.querySelector("button")?.addEventListener(
      "click",
      () => void this.#share(signal),
      { signal },
    );
  }
}
