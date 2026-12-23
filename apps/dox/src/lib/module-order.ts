/**
 * The order of a namespace's modules in the reference: its index page, the sidebar and its
 * `llms.txt`. Alphabetical, with the exceptions written here as data.
 */

/** Per namespace: a module that is listed directly after another one. */
const MODULE_FOLLOWS: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  calendrical: { "revised-julian": "julian" },
};

/** The modules of one namespace in reading order. A module whose leader is absent does not move. */
export function orderModules(
  namespace: string,
  modules: readonly string[],
): string[] {
  const ordered = [...modules].sort((a, b) => a.localeCompare(b));
  for (const [module, leader] of Object.entries(
    MODULE_FOLLOWS[namespace] ?? {},
  )) {
    if (!ordered.includes(module) || !ordered.includes(leader)) continue;
    ordered.splice(ordered.indexOf(module), 1);
    ordered.splice(ordered.indexOf(leader) + 1, 0, module);
  }
  return ordered;
}
