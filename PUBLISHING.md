# Publishing to npm

Nobody logs into npm, and nothing is published from a laptop. Publishing is
triggered by exactly one thing: **a push to `main` that moves a version in a
`packages/*/package.json`.**

That only happens when you deliberately make it happen, in a release PR of your
own. Merging feature PRs — however many, carrying however many changesets —
never publishes anything.

| Package dir           | npm name                 |
| --------------------- | ------------------------ |
| `packages/gmt`        | `@northguild/gmt`        |
| `packages/gmt-biome`  | `@northguild/gmt-biome`  |
| `packages/gmt-eslint` | `@northguild/gmt-eslint` |
| `packages/gmt-oxlint` | `@northguild/gmt-oxlint` |

Each is versioned independently, so tags are per-package —
`@northguild/gmt@1.20.0`. There is no repo-wide `vX.Y.Z` tag.

---

## The flow

### 1. As you work: describe each change

In the branch where you changed something publishable:

```bash
pnpm run changeset:add
```

Pick the changed package(s), pick `patch` or `minor`, write the description. A breaking
change is `minor` too, with a **Breaking changes** migration section; `major` is never used
(see [coding-standards § Changesets](./context/coding-standards/changesets.md#changesets)).

**This writes a markdown file and nothing else.** It does not touch any
`package.json` and does not bump anything — the bump level you pick is recorded
as intent, to be applied later. Commit the generated `.changeset/*.md` with your
code.

**That description ships.** It becomes the `CHANGELOG.md` entry and the GitHub
Release notes, word for word — so write it for someone installing the package,
not for yourself. `/changelog` will polish it against your diff.

If you changed `packages/gmt/src/`'s public API surface, also update the
TanStack Intent skills in `packages/gmt/skills/` (via `/tanstack-intent`) in the
same branch — see [CONTRIBUTING.md](./CONTRIBUTING.md#agent-skills). They ship
inside the tarball.

### 2. Merge as usual. Nothing is published

Merge that PR, and the next one, and the one after that. Changesets pile up on
`main` unreleased. The `Release` workflow runs on each push and decides there is
nothing to do; its summary says so.

Stay in this step as long as you like. The docs site deploys every merge, so a
merged function is documented before it is on npm; its reference page and sidebar
entry carry an Unreleased badge until a release tag includes it. When to cut a
release is the `Release` column in
[`context/domination/tracker.md`](./context/domination/tracker.md), which the
owner maintains.

### 3. When you want to release: make a release PR

Branch from up-to-date `main` and run:

```bash
pnpm run changeset:version
```

This is the command that bumps. It consumes every pending `.changeset/*.md`,
writes the new versions into `package.json`, prepends the `CHANGELOG.md`
entries, deletes the changeset files it used, and — if `@northguild/gmt` itself
was bumped — pins the Intent skills' `library_version` to the new version.

It only edits files. Nothing is committed, tagged or published.

Commit the result, open a PR, and read it: **the diff is the release.** Those
version numbers and that CHANGELOG text are exactly what goes to npm. It is an
ordinary PR, so the ordinary required checks run on it. CI also runs `Release
pack dry run` on it, which packs the tarballs the merge would publish the way
the Release workflow does. Don't merge while it is red: the same pack would
fail after the merge, with nothing published.

In Claude Code, `/release` does this step for you. It branches
`release/<YYYY-MM-DD>` from `origin/main` in a worktree of its own, runs the
command above there, and opens the PR. It never merges. To see the versions
first without changing anything, run `pnpm exec changeset status --verbose` on
an up-to-date `main`.

**Merging it publishes.** CI packs the tarballs, publishes to npm with
provenance, pushes the tags, cuts the GitHub Releases, and posts to #gmt. The
docs site deploys after that run finishes, so the new tag exists and the
Unreleased badges drop off what it shipped. Then set the tracker's `Release`
column to the new version on every row it shipped.

Within 6 hours of the merge, check that the
[TanStack Intent registry](https://tanstack.com/intent/registry/%40northguild%2Fgmt)
marks the new `@northguild/gmt` version "(latest)". The registry looks for new
versions every 6 hours and indexes only the latest version and versions
published that same day, so a version it misses stays missing. If it is behind,
report it on TanStack/tanstack.com.

Keep the release PR pure — version bumps and changelogs only. If it also adds a
new changeset, the workflow sees pending changesets and declines to publish.

---

## Notes on step 3

**Everything pending ships together.** `changeset:version` consumes every
changeset on `main`; there is no per-package pick at release time. To hold a
package back, don't merge its changeset yet.

**Bumps don't stack.** Versions are computed from the current version plus all
pending changesets, highest level winning. Three `minor` changesets against
`1.2.0` give `1.3.0`, not `1.5.0`.

**Never hand-edit a version in `package.json`.** `changeset:version` owns those
numbers. If one looks wrong, the changeset that produced it was wrong.

**Every PR carries a changeset, even an empty one.** A PR's code is on `main`,
so it goes out with the next release; a bug fix without a `patch` changeset goes
out silently, with no changelog entry and no version attributed to it. CI, docs
and Dox PRs carry an empty one.

## When it goes wrong

**The publish run failed.** Fix the cause and re-run the failed job from the
Actions UI. A re-run is safe — already-published versions are skipped.

**`No artifacts found for ID` from the publish step.** GitHub had not yet made
the packed tarballs visible to the download, so nothing was published. The
workflow waits for them before publishing; if it still happens, re-run the
failed job.

**Never run `npm publish` locally to unblock it.** It skips the provenance
attestation and ships whatever is in your working tree.

**A publish died and no run is left to retry.** Actions → Release → Run
workflow. A manual dispatch bypasses the version guard deliberately.

**The Discord announcement never went out.** Actions → Release → Run workflow,
with `announce` set to the published tags, space-separated:

```bash
gh workflow run release.yml -f announce="@northguild/gmt@1.20.0 @northguild/gmt-biome@1.1.1"
```

That run posts the message and publishes nothing.

**Nothing happened when I merged.** Check the run's summary — it says what it
decided and why. If it reports pending changesets, you merged a feature PR, not
a release PR.

**You want a human click between merge and npm.** Add required reviewers to the
`release` environment (Settings → Environments → `release`).

---

## Adding a new publishable package

No CI change is needed — nothing carries a package list. The work is all on the
npm side, and none of it fails until `npm publish`, after the version is already
committed.

1. **`repository`, with `directory`** (plus `homepage` and `bugs`, to match the
   others). Provenance can't be generated without it:

   ```json
   "repository": {
     "type": "git",
     "url": "https://github.com/northguild/gmt.git",
     "directory": "packages/<new-pkg>"
   }
   ```

2. **`publishConfig`** — scoped packages are private by default:

   ```json
   "publishConfig": { "access": "public", "registry": "https://registry.npmjs.org/" }
   ```

3. **Publish version 1 by hand.** The one exception to "nothing is published
   from a laptop", once per package ever — trust attaches to a package that
   already exists on the registry.

   ```bash
   cd packages/<new-pkg>
   npm publish --access public
   ```

4. **Grant CI trust**, logged in as a member of the `@northguild` org
   (`npm login --auth-type=web` for passkey/SSO):

   ```bash
   npm trust github "@northguild/<new-pkg>" --file release.yml --repo northguild/gmt --env release --allow-publish
   npm trust list "@northguild/<new-pkg>"   # confirm it took
   ```

   Every `npm trust` call — `list` included — needs its own fresh 2FA browser
   round-trip, so expect to authenticate twice. An agent can't run these for
   you. Without this step the package's first CI publish fails with a 401 while
   the others carry on.

5. **Add it to the package table** at the top of this file.

Renaming `release.yml` or the `release` environment invalidates every existing
trust entry — all four packages would need re-registering.

## One-time setup (admins)

Done once for the repo, and already in place. If a fresh clone of this setup is
ever needed:

- **npm trusted publishing** for each of the four packages — step 4 above. This
  is the only credential the pipeline needs; there is no npm token anywhere.
- **`DISCORD_WEBHOOK`** in the `release` environment, pointing at #gmt. Unset
  just skips the announcement.

Only the publish job enters the `release` environment, so publishing — and
nothing else — inherits whatever approval that environment requires. Restrict
who can approve its runs.

## Semver cheat-sheet

- `patch` — bug fix (`1.0.0 → 1.0.1`)
- `minor` — new feature, backwards-compatible (`1.0.0 → 1.1.0`)
- `minor` with a **Breaking changes** section — breaking change. `major` is never used: GMT's
  users are internal, so breaking changes ship in a minor release (owner decision, 2026-09-17)
