# Realm pages on the docs site

Every realm story that adds public functions ships its pages on the docs site (`apps/dox`) in
the same PR. There is no separate docs story: the pages are part of the story's Definition of
Done, and the story's spec lists them under `## Scope`. TRAN-8 is the first; its pages set the
shape the rest follow.

## What a story ships

| Piece | Path under `apps/dox/src/content/docs/` | Shape |
| --- | --- | --- |
| Guide | `guides/industries/<realm>-<topic>.mdx` | One `##` per function or rule; a closing `## See it break, then work` list |
| Scenarios | `scenarios/<slug>.mdx` | `<Scenario>` with `naiveCode`, `explanation`, `gmtCode`, `fixedSpecId`, then a paragraph saying what to edit in the widget |
| Mistakes | `mistakes/<realm>.mdx` | `<Mistake>` entries with severity, Wrong/Correct pairs, `rightSpecId` where a widget exists |
| Indexes | `guides/industries/index.mdx`, `guides/index.mdx`, `mistakes/index.mdx` | Hand-maintained: add the story's links. `scenarios/index.mdx` is generated; never edit it |

A later story in a realm that already has pages extends them rather than adding a parallel set.

## Purpose-built widgets

Every function gets a live playground for free. A story that adds public functions also ships
one or more teaching tools: at least one, and more only when each teaches something distinct.
TRAN-8's Dwell Ledger is the first: `calendarDays` only makes sense drawn on a zone's real
local-day grid.

A story with several tools gives each its own question, so no two teach the same thing. CORE-128
ships three:

| Tool | Its question | Page |
| --- | --- | --- |
| Rokuyō Calendar | What is the rokuyō of each day of this month? | `content/docs/tools/rokuyo-calendar.mdx` |
| Winter 2033 Split | What changes with the resolution? | `content/docs/tools/winter-2033-split.mdx` |
| Rokuyō Day Finder | Which days of this year have this name? | `content/docs/tools/rokuyo-day-finder.mdx` |

- Each issue file names its seeded tool under `## Tool`. The Dox shortlist at plan time ranks
  it first and may add or replace candidates; the owner picks.
- A story that teaches a new facet of an earlier tool extends that tool: its `## Tool` reads
  "Extends <tool> with <facet>".
- A story that adds no public function ships none, and its `## Tool` says why.

A widget follows the Tier 2 shape in [../dox/built/tier-2-platform.md](../dox/built/tier-2-platform.md), under
`apps/dox/src/`:

| Piece | Path |
| --- | --- |
| Pure logic and its test | `lib/<widget>.ts`, `lib/<widget>.test.ts` |
| Template, mount and their test | `lib/<widget>-mount.ts`, `lib/<widget>-mount.test.tsx` |
| Astro shell | `components/<Widget>.astro` |
| Tool page | `content/docs/tools/<slug>.mdx` |
| Styles | `widgets/tools/<widget>.module.css`, a CSS Module imported by the mount |

It is also a Dox chat tool, because the chat can only offer a widget it can mount:

- a schema, prompt copy and an `ENABLED_TOOL_NAMES` entry in `lib/dox-tools.ts`;
- a Worker tool with a trivial `execute` in `worker/tools.ts`;
- a registry entry in `components/ask/widget-registry.ts`;
- a `WidgetKind` and page path in `lib/widget-permalink.ts`;
- a starter pill in `CHAT_STARTERS` (`lib/chat-constants.ts`).

`widget-registry.test.ts`, `chat-starters.test.ts`, `widget-permalink.test.ts` and
`client-graph.test.ts` fail if any of these is missing. Several lists are kept by hand and fail
nothing when forgotten:

- the mount in `MOUNTS` in `lib/widget-load-error.test.tsx`;
- its heavy modules in the `heavy` list in `components/ask/widget-graph.test.ts`;
- its forced-colours rules in `styles/gmt-a11y.css`.

One more fails only after a build: the component's name in the dropped-components list in
`lib/mdx-jsx.ts`, which `scripts/llms.test.ts` checks. Every preset shows the function's real
output, asserted in the mount test.

## Rules

- **The guide is the feature's home.** A story writes its explanation and examples in the
  guide, and nowhere else: `README.md` and `packages/gmt/README.md` are landing pages that
  hold no section for a function or a feature. Signatures and options come from the JSDoc,
  through the generated reference.
- **Every result shown is the function's real output.** `api-surface.mjs` scans every MDX page
  outside `reference/` for imports, links and each import-bound `call // result`, but it cannot
  check a result shown any other way. Before publishing, run each page's examples against
  `packages/gmt/dist` with a throwaway script and paste the returned values. Elide nothing:
  `{ …, calendarDays: 1 }` is a result nobody can check.
- **Unreleased functions are badged for you.** The reference marks every export missing from
  the newest published release, in the sidebar and on its page. Nothing needs marking by hand.
- **Only merged functions are named.** A story whose tracker `Status` is not `Done` is not
  mentioned on the site, not as "coming soon" and not in prose. Merged but not yet on npm is
  fine: that is what the Unreleased badge is for.
- **Widgets come for free.** `fixedSpecId` and `rightSpecId` must be keys of
  `LIVE_PLAYGROUND_TEMPLATES`, which the reference generator emits for every new function. The
  build throws on an unknown key.
- **Justify with specs only**, the same rule as the specs: TC39 Temporal, ISO 8601, RFC 9557 and
  the realm's own primary source. No peer library is named.
- **MDX only unless the story ships a widget.** With no widget, there are no markup or CSS
  changes. React stays inside `/dox`.

## Checks

- `pnpm --filter @gmt/dox test` and `pnpm --filter @gmt/dox check` pass; `pnpm run validate`
  passes.
- After `pnpm run generate`, the scenario index lists the new scenarios.
- Every internal link and permalink resolves to a page in the build output or a route in the
  reference manifest.
