/**
 * Puts the owner whose pull request was merged most recently, in any of the list's repos, first,
 * and shows each owner's current profile location. The page asks GitHub in the reader's browser,
 * because an order fixed at build time would go stale on every merge in another repo.
 *
 * Markup: a list with `data-repos` (space-separated `owner/name`), its items with `data-login`,
 * each holding a `data-location` line. Pull requests by anyone else do not count. With no answer
 * (offline, rate limit, bad body, abort) the order and the built locations stay as they are.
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

/** A merged pull request, cut down to what the order needs. */
interface Merge {
  login: string;
  merged_at: string;
}

interface Profile {
  location: string;
}

const KEY_PREFIX = "gmt:owner-order:";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object";

function pickMerges(body: unknown): Merge[] | null {
  if (!Array.isArray(body)) return null;
  return body.flatMap((pull: unknown) => {
    if (!isRecord(pull) || !isRecord(pull.user)) return [];
    const { login } = pull.user;
    const { merged_at } = pull;
    return typeof login === "string" && typeof merged_at === "string"
      ? [{ login, merged_at }]
      : [];
  });
}

function pickProfile(body: unknown): Profile | null {
  if (!isRecord(body) || !("location" in body)) return null;
  return {
    location: typeof body.location === "string" ? body.location : "",
  };
}

/**
 * GitHub's answer to `path`, cut down by `pick`, or null. An answer is kept for the session:
 * GitHub allows 60 unsigned requests an hour per address.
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
  const logins = new Set(items.map(loginOf));
  const answers = await Promise.all(
    repos.map((repo) =>
      ask(
        `repos/${repo}/pulls?state=closed&sort=updated&direction=desc&per_page=30`,
        pickMerges,
        signal,
        deps,
      ),
    ),
  );
  if (signal.aborted) return;

  // RFC 3339 times in UTC with the same precision compare as text.
  const latest = new Map<string, string>();
  for (const { login, merged_at } of answers.flatMap((a) => a ?? []))
    if (logins.has(login) && merged_at > (latest.get(login) ?? ""))
      latest.set(login, merged_at);
  if (latest.size === 0) return;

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
