/**
 * Fixes the clock of a probe process at `PROBE_NOW`, an ISO instant `run.mjs` passes in. Some
 * libraries read the clock to answer a question about a fixed date (Spacetime's answers change with
 * the hour it runs), so without this two runs on one day could disagree. `child.mjs` imports this
 * first, before any adapter loads.
 *
 * The pin is a Proxy over the real `Date`, not a subclass: only `new Date()`, `Date()` and
 * `Date.now()` change, and `Date.prototype` stays the real one. @date-fns/tz wraps each method it
 * finds on `Date.prototype`, and a subclass's prototype holds none of them.
 */
const at = process.env.PROBE_NOW;
if (at) {
  const RealDate = globalThis.Date; // date-ban: the probe pins the clock its libraries read
  const fixed = RealDate.parse(at);
  if (Number.isNaN(fixed))
    throw new Error(`PROBE_NOW is not an instant: ${at}`);
  const now = () => fixed;
  globalThis.Date = new Proxy(RealDate, {
    construct: (target, args, newTarget) =>
      Reflect.construct(target, args.length === 0 ? [fixed] : args, newTarget),
    apply: () => new RealDate(fixed).toString(),
    get: (target, key, receiver) =>
      key === "now" ? now : Reflect.get(target, key, receiver),
  });
}
