# GMT Realms Epic — How to read the tracker

The rules behind the story table in [tracker.md](tracker.md).

## Build order

Top to bottom is the build order, and `#` numbers it. A story ID never changes and does not
match `#`. **The first row that is not `Done` or `Waiting` is the next story to build.** A
`Waiting` row waits on something outside this repo, named in its issue file; `pnpm deps:ready`
lists it apart from the startable rows. New rows go below the last one; `pnpm deps -- check`
reads build order from row position.

## Blocked by

**An empty cell (`—`) means the story is free to pick up.** Each cell is generated, never
hand-edited: the IDs named in the story's `## What gmt provides (do not re-implement)` section in
`issues/<ID>.md`, minus those already `Done`. Run `pnpm deps:sync` to regenerate.

- **`(SPA-48)`** — parenthesised, so _not_ a blocker: a shared primitive built later in the order,
  by whoever reaches it first.
- **`⚠`** — a mutual dependency (two stories naming each other); break it before building.

`pnpm deps -- whoneeds <ID>` lists a story's open consumers.

## Release

Merging a story publishes nothing. A human cuts a release with a PR that runs
`pnpm run changeset:version` (see [PUBLISHING.md](../../PUBLISHING.md)); it carries every story
merged since the last release. This column says when.

- **A version** (`1.16.0`): the npm release the story shipped in.
- **`Cut`**: a release point. Once this row is `Done`, cut a release. It ships every row above it
  still marked `—`, whatever its realm. Until then the docs site marks them Unreleased.
- **`—`**: merged or not, it ships with the next `Cut` below it.

When a release publishes, replace `—` and `Cut` on every row it shipped with the version. Moving,
adding or removing a `Cut` is an owner decision; nothing generates this column. A release ships a
whole capability (usually a realm's end) and at most about seven stories, so the docs site stays
close to npm. A Core primitive ships with the realm that first uses it.
