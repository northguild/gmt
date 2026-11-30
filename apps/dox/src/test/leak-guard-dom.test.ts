// @vitest-environment jsdom
import { captureState, describeLeaks } from "./leak-guard";

describe("describeLeaks in a document", () => {
  it("names a listener left on window or document, and ignores one that was removed", () => {
    const before = captureState();
    const left = () => {};
    const removed = () => {};
    window.addEventListener("resize", left);
    document.addEventListener("keydown", removed);
    document.removeEventListener("keydown", removed);
    try {
      expect(describeLeaks(before, captureState())).toEqual([
        'window "resize" listener was never removed',
      ]);
    } finally {
      window.removeEventListener("resize", left);
    }
    expect(describeLeaks(before, captureState())).toEqual([]);
  });

  it("does not count a listener that removes itself", () => {
    const before = captureState();
    window.addEventListener("resize", () => {}, { once: true });
    window.addEventListener("resize", () => {}, {
      signal: AbortSignal.abort(),
    });
    expect(describeLeaks(before, captureState())).toEqual([]);
  });

  it("allows only the credits watcher's own capturing toggle listeners", () => {
    const before = captureState();
    const own = function pickCreditsSide() {};
    const other = () => {};
    document.addEventListener("beforetoggle", own, true);
    document.addEventListener("beforetoggle", other, true);
    try {
      expect(describeLeaks(before, captureState())).toEqual([
        'document "beforetoggle" listener was never removed',
      ]);
    } finally {
      document.removeEventListener("beforetoggle", own, true);
      document.removeEventListener("beforetoggle", other, true);
    }
  });
});
