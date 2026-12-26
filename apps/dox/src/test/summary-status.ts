/**
 * The status a tool's mount writes its one sentence to, and a wait for that sentence, as the mount
 * tests read them.
 */
import { screen } from "@testing-library/dom";

export const summary = (): HTMLElement =>
  screen.getByRole("status", { name: "Summary" });

export const reads = (text: string): Promise<void> =>
  vi.waitFor(() => expect(summary()).toHaveTextContent(text));
