/**
 * Takes the window's frame loop over for a test: the returned `play(forMs)` runs the queued
 * frames, 16 ms apart, for that long. `setup-dom.ts` restores the spy after each test.
 */
export function heldFrames(): (forMs: number) => void {
  const frames: ((stamp: number) => void)[] = [];
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    frames.push(cb);
    return frames.length;
  });
  let stamp = 0;
  return (forMs) => {
    const until = stamp + forMs;
    while (frames.length > 0 && stamp < until) {
      stamp += 16;
      frames.splice(0).forEach((cb) => cb(stamp));
    }
  };
}
