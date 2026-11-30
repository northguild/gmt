/**
 * The command line of a hand tool (`sky-at.mjs`): its options. A usage error prints
 * `<gate>: <message>` and exits with 2.
 */

/** Stops the gate on a usage error. */
export function usageError(gate, message) {
  console.error(`${gate}: ${message}`);
  process.exit(2);
}

/**
 * Checks `args` against the gate's `flags` and returns a reader for `--name value`: the value, or
 * `fallback` when the option is absent or has no value.
 */
export function gateOptions(gate, args, flags) {
  const known = new Set(flags);
  const unknown = args.find((a) => a.startsWith("--") && !known.has(a));
  if (unknown)
    usageError(gate, `unknown option ${unknown} (${[...known].join(", ")})`);
  return (name, fallback) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--")
      ? args[i + 1]
      : fallback;
  };
}
