/**
 * The one way the canary scripts run `gh`: no shell, stderr kept as the error message. Each caller
 * keeps its own options (stdin, binary output, buffer size). Node built-ins only.
 */
import { execFileSync } from "node:child_process";

/** @param {unknown} error */
export const messageOf = (error) =>
  error instanceof Error ? error.message : String(error);

/**
 * Runs `gh` and returns its stdout; a failure throws an Error whose message is `gh`'s stderr.
 * @param {string[]} args
 * @param {{ input?: string, stdin?: "pipe" | "ignore", binary?: boolean,
 *   maxBuffer: number }} options
 *   `binary` returns the raw bytes, never decoded as text.
 * @returns {any}
 */
export function execGh(
  args,
  { input, stdin = "pipe", binary = false, maxBuffer },
) {
  try {
    return execFileSync("gh", args, {
      input,
      encoding: binary ? "buffer" : "utf8",
      stdio: [stdin, "pipe", "pipe"],
      maxBuffer,
    });
  } catch (error) {
    const stderr = /** @type {any} */ (error)?.stderr?.toString().trim();
    throw new Error(stderr || messageOf(error));
  }
}
