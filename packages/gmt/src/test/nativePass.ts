const viteEnv = (import.meta as { env?: Record<string, string | undefined> })
  .env;

/**
 * Whether this run is on the engine's own Temporal: the native-suite job of `temporal-oracle.yml`
 * sets `GMT_NATIVE_TEMPORAL`. In Node it reaches a test through `process.env` only, and a browser
 * has no `process`, so this reads both places.
 */
export const isNativePass =
  ((typeof process !== "undefined"
    ? process.env.GMT_NATIVE_TEMPORAL
    : undefined) || viteEnv?.GMT_NATIVE_TEMPORAL) === "1";
