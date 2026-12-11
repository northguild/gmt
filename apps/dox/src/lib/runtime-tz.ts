/**
 * The versions of the data a build computes from. Node reports its time zone database and ICU
 * in `process.versions`; no other runtime does, so only build-time code (Astro frontmatter and
 * the Markdown twin) imports this. A missing value stops the build: a figure that cannot name
 * its data version must not ship.
 */

function version(key: "tz" | "icu"): string {
  const value = (process.versions as Record<string, string | undefined>)[key];
  if (!value)
    throw new Error(
      `process.versions.${key} is missing: build on Node, which names its ${key} version`,
    );
  return value;
}

/** The tz database release the runtime ships, such as `2026e`. */
export const runtimeTzVersion = (): string => version("tz");

/** The ICU release the runtime ships, such as `78.3`. */
export const runtimeIcuVersion = (): string => version("icu");
