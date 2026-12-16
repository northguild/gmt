/** @vitest-environment jsdom */
import { textOf } from "~/test/deck-events";
import { CHAR_MS, typeOut } from "./type-out";

function frames() {
  const callbacks: Array<(stamp: number) => void> = [];
  return {
    callbacks,
    win: {
      requestAnimationFrame: (cb: (stamp: number) => void) =>
        callbacks.push(cb),
      cancelAnimationFrame: vi.fn(),
    },
  };
}

describe("typing a line", () => {
  it("writes the whole line at once under reduced motion", () => {
    const el = document.createElement("span");
    const done = vi.fn();
    typeOut({ el, text: "node -e", win: window, reduced: true, done });
    expect(textOf(el)).toBe("node -e");
    expect(done).toHaveBeenCalledOnce();
  });

  it("adds characters as frames pass, then reports done", () => {
    const el = document.createElement("span");
    const { callbacks, win } = frames();
    const done = vi.fn();
    typeOut({ el, text: "abcd", win, reduced: false, done });
    expect(textOf(el)).toBe("");
    callbacks.shift()!(0);
    callbacks.shift()!(CHAR_MS * 2);
    expect(textOf(el)).toBe("ab");
    expect(done).not.toHaveBeenCalled();
    callbacks.shift()!(CHAR_MS * 4);
    expect(textOf(el)).toBe("abcd");
    expect(done).toHaveBeenCalledOnce();
  });

  it("stops when told", () => {
    const el = document.createElement("span");
    const { callbacks, win } = frames();
    typeOut({ el, text: "abcd", win, reduced: false })();
    callbacks.shift()!(CHAR_MS * 4);
    expect(textOf(el)).toBe("");
  });
});
