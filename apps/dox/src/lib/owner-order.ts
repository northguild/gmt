/**
 * Puts the owner whose pull request was merged most recently, in any of the list's repos, first,
 * and shows each owner's current profile location. The page asks GitHub in the reader's browser,
 * because an order fixed at build time would go stale on every merge in another repo.
 *
 * One search per owner, so an owner is found however long ago they merged. The search cannot sort
 * by merge time, so the newest merge is taken from the ten most recently updated.
 *
 * Markup: a list with `data-repos` (space-separated `owner/name`), its items with `data-login`,
 * each holding a `data-location` line. Unless GitHub answers for every owner (offline, rate limit,
 * bad body, abort) the order stays as it is; a location without an answer stays as built.
 */

/** Shuffles the list before the first paint, so nobody is first by default while GitHub is asked. */
export const OWNER_SHUFFLE_SOURCE = `(function(){
var list=document.currentScript.previousElementSibling;
var items=Array.from(list.children);
for(var i=items.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=items[i];items[i]=items[j];items[j]=t}
list.append.apply(list,items);
})();`;

export interface OwnerOrderDeps {
  fetch: (
    url: string,
    init: { headers: Record<string, string>; signal: AbortSignal },
  ) => Promise<{ ok: boolean; json(): Promise<unknown> }>;
  storage: Pick<Storage, "getItem" | "setItem">;
}

interface Profile {
  location: string;
}

const KEY_PREFIX = "gmt:owner-order:";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object";

/** The newest merge time in a search answer, "" when it lists none, or null for a bad body. */
function pickLatestMerge(body: unknown): string | null {
  if (!isRecord(body) || !Array.isArray(body.items)) return null;
  if (body.incomplete_results === true) return null;
  // RFC 3339 times in UTC with the same precision compare as text.
  return body.items.reduce((latest: string, item: unknown) => {
    const pull = isRecord(item) ? item.pull_request : undefined;
    const at = isRecord(pull) ? pull.merged_at : undefined;
    return typeof at === "string" && at > latest ? at : latest;
  }, "");
}

function latestMergePath(login: string, repos: string[]): string {
  const q = ["is:pr", "is:merged", `author:${login}`]
    .concat(repos.map((repo) => `repo:${repo}`))
    .join(" ");
  return `search/issues?${new URLSearchParams({ q, sort: "updated", order: "desc", per_page: "10" })}`;
}

function pickProfile(body: unknown): Profile | null {
  if (!isRecord(body) || !("location" in body)) return null;
  return {
    location: typeof body.location === "string" ? body.location : "",
  };
}

/**
 * GitHub's answer to `path`, cut down by `pick`, or null. An answer is kept for the session:
 * GitHub allows 60 unsigned requests an hour per address, and 10 searches a minute.
 */
async function ask<T>(
  path: string,
  pick: (body: unknown) => T | null,
  signal: AbortSignal,
  { fetch, storage }: OwnerOrderDeps,
): Promise<T | null> {
  const key = `${KEY_PREFIX}${path}`;
  try {
    const kept = storage.getItem(key);
    if (kept !== null) return JSON.parse(kept) as T;
  } catch {
    // Storage that cannot be read holds nothing.
  }
  try {
    const response = await fetch(`https://api.github.com/${path}`, {
      headers: { Accept: "application/vnd.github+json" },
      signal,
    });
    if (!response.ok) return null;
    const value = pick(await response.json());
    if (value === null) return null;
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage that cannot be written keeps nothing.
    }
    return value;
  } catch {
    return null;
  }
}

const loginOf = (item: HTMLElement): string => item.dataset.login ?? "";

async function orderByLatestMerge(
  list: HTMLElement,
  items: HTMLElement[],
  signal: AbortSignal,
  deps: OwnerOrderDeps,
): Promise<void> {
  const repos = (list.dataset.repos ?? "").split(" ").filter(Boolean);
  const logins = items.map(loginOf);
  const answers = await Promise.all(
    logins.map((login) =>
      ask(latestMergePath(login, repos), pickLatestMerge, signal, deps),
    ),
  );
  if (signal.aborted || answers.includes(null)) return;
  const latest = new Map(logins.map((login, i) => [login, answers[i] ?? ""]));

  // Moving an item drops the focus inside it.
  if (list.contains(list.ownerDocument.activeElement)) return;
  const at = (item: HTMLElement): string => latest.get(loginOf(item)) ?? "";
  const current = [...list.children] as HTMLElement[];
  const ordered = [...current].sort((a, b) =>
    at(a) === at(b) ? 0 : at(a) > at(b) ? -1 : 1,
  );
  if (ordered.some((item, i) => item !== current[i])) list.append(...ordered);
}

async function showLocations(
  items: HTMLElement[],
  signal: AbortSignal,
  deps: OwnerOrderDeps,
): Promise<void> {
  await Promise.all(
    items.map(async (item) => {
      const line = item.querySelector("[data-location]");
      const profile = await ask(
        `users/${loginOf(item)}`,
        pickProfile,
        signal,
        deps,
      );
      if (signal.aborted || line === null || profile === null) return;
      line.textContent = profile.location;
    }),
  );
}

export async function mountOwnerOrder(
  list: HTMLElement,
  signal: AbortSignal,
  deps: OwnerOrderDeps,
): Promise<void> {
  const items = [...list.querySelectorAll<HTMLElement>("[data-login]")];
  await Promise.all([
    orderByLatestMerge(list, items, signal, deps),
    showLocations(items, signal, deps),
  ]);
}
