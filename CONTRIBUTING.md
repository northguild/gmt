# Contributing

pnpm 12 is the only tool you install. It downloads the pinned pnpm version and the pinned Node.js for you.

This guide covers local development, quality checks, and publishing for workspace packages.

## Contributions

Pull requests are accepted only for the packages in `packages/`, together with the files the checks require alongside them: the changeset, the synced `README.md` and `packages/gmt/README.md`, and `apps/dox/src/data/gmt-stats.json`. A contribution to a package is licensed under MIT, the licence of the package it changes. A pull request that changes anything else in this repository is not accepted: open an issue instead.

## Prerequisites

- pnpm 12 or newer. Install it any way you like, for example `npm i -g pnpm@12`. You need no Corepack, fnm, nvm or Volta.
- npm account with publish access to the `@northguild` org (for publishing)
- [uv](https://docs.astral.sh/uv/) (only needed to run Python-backed agent skill scripts under `.agents/skills/`)

## Local Setup

```bash
# Install workspace deps. The first run downloads the pnpm version in
# `packageManager` and the Node.js version in `devEngines.runtime`.
pnpm install --frozen-lockfile

# Check which Node.js pnpm runs: the pinned version, 26.12.1 or newer. Node 26.11 is the
# first 26.x with the 2026e time zone data the Canada rules need.
pnpm exec node -v

# A bare `node` follows the pin inside this repo only when pnpm manages your global Node
# (`pnpm runtime set node 26 -g`). Otherwise it is the Node on your PATH, so run
# scripts through `pnpm exec node` or `pnpm run`.
node -v

# Only needed for Python-backed agent skill scripts under .agents/skills/
uv sync --extra dev

# Test skills
uv run python -m pytest .agents/skills -q
```

## Quick Reference

### Workspace commands (run from repository root)

```bash
# Test, build, typecheck
pnpm -r run test
pnpm -r run build
pnpm -r run typecheck

# Code quality
pnpm run check
pnpm run lint
pnpm run format
```

### Package-scoped commands

```bash
# Run targets for every package
pnpm run build
pnpm run test
pnpm run lint
pnpm run typecheck

# The local gate before a PR: the checks your branch needs
pnpm run validate

# Every check, whatever changed
pnpm run validate:full

# Which checks the branch, or the paths you name, need, without running them
node scripts/affected.mjs show
node scripts/affected.mjs show apps/dox/src/content/docs/guides/example.mdx
```

### What `validate` runs

`validate` compares your branch with `origin/main`, counting commits, staged and unstaged
edits and new files. It runs each check that reads a changed file, and prints the checks it
runs, the files that asked for each, and the checks it skipped. CI uses the same rules, in
`scripts/lib/affected.mjs`.

| The change touches | What runs |
| --- | --- |
| Notes: `context/` outside the trackers, `.agents/`, `.claude/`, `.changeset/`, `AGENTS.md`, `CLAUDE.md`, `PUBLISHING.md` | Nothing |
| The workflows other than `ci.yml`, `.oxfmtrc.json` | The format check |
| The trackers: `context/domination/`, `context/dox/tracker.md` | `deps check` |
| `CONTRIBUTING.md`, the root `oxlint.config.mts` | The Dox tests, which compare copies of their text |
| `README.md`, `packages/gmt/README.md` | `stats check`, the API surface check and the Dox tests |
| Dox content, `apps/dox/src/content/` | The page generators, the site build and its checks, the Dox typecheck and tests, and the API surface check |
| Other Dox files | Every Dox check, plus the reference docs check |
| Library tests only | The library's lint, typecheck and tests, `stats check`, the test marker check and the Dox tests |
| Library source | Every check but `deps check`, the Dox lint and the lint plugin's own checks |
| A repo script | That script's check and the Dox tests, which hold the script tests |
| The toolchain: any `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.node-version`, `tsconfig.base.json`, `ci.yml`, or the rules themselves | Every check |
| A file no rule names | Every check |

Every changed file that oxfmt formats (TypeScript, JavaScript, JSON, CSS, YAML (`.yml`) and
TOML) also runs the format check, `oxfmt --check`, whatever its row says. Run
`pnpm run format:fix` to fix what it finds.

A change that touches several rows runs what each row runs. A check that needs a build, such
as `stats check` or the Dox tests, brings that build with it. Adding or deleting a file can
run more than editing it: `stats check` counts the guides, so a new guide runs it.

When a check starts reading a file it did not read before, add that check to the file's rule.
`pnpm run affected:audit` finds what is missing. It runs every check and records each repo file
the check reads, each file it stats or tests for existence, and each folder it lists. Then it
lists the reads no rule covers. A stat counts like a listing: it is covered when the check is in
the rule's `checks` or `listed`. It cannot see reads of generated output, because generated files are not
tracked. When a check reads a generated file, add that check to the rule for the generator's
inputs by hand. The audit takes as long as
`validate:full`. Tools that do not read through Node (tsdown, esbuild, oxlint, Astro's
bundler) are not recorded, so the rules cover their inputs by hand.

### Run within a specific package

```bash
cd packages/gmt
pnpm run test
pnpm run build
pnpm run lint
```

## Project Structure

```
.
├── packages/
│   ├── gmt/                    # @northguild/gmt — Give Me Temporal!
│   │   ├── src/
│   │   │   ├── duration/       # ISO 8601 duration parsing and validation
│   │   │   │   ├── parse/      # parseDuration
│   │   │   │   └── validate/   # isValidDuration
│   │   │   ├── plain/          # Timezone-free operations
│   │   │   │   ├── calculate/  # addDate, diffDateTime, subtractTime, ...
│   │   │   │   ├── compare/    # isAfterDate, isBeforeDate, areDatesEqual, ...
│   │   │   │   ├── format/     # formatDate, formatTime, formatDateTime, formatRelativeDate, ...
│   │   │   │   ├── get/        # getNow, getToday, getUnixNow, ...
│   │   │   │   ├── map/        # mapDaysInMonth, mapDatesInRange, ...
│   │   │   │   ├── parse/      # parseDateUnit, parseTimeUnit, ...
│   │   │   │   └── validate/   # isValidDate, unix validators, ...
│   │   │   ├── zoned/          # IANA timezone-aware operations
│   │   │   │   ├── calculate/  # addZoned, subtractZoned
│   │   │   │   ├── compare/    # isAfterZoned, isBeforeZoned, areZonedEqual
│   │   │   │   ├── convert/    # unix/utc/timezone conversion helpers
│   │   │   │   ├── format/     # formatZonedDateTime, formatZonedRange, formatRelativeZoned
│   │   │   │   ├── get/        # getZonedNow, getZonedToday, ...
│   │   │   │   ├── map/        # mapZonedHoursInDay, mapZonedDatesInRange
│   │   │   │   ├── parse/      # parseZonedDate, parseTimeFromZoned, ...
│   │   │   │   └── validate/   # isValidZonedDateTime, isValidTimezone
│   │   │   ├── unix/           # Unix epoch utilities
│   │   │   │   ├── calculate/  # addUnix, subtractUnix, diffUnix, ...
│   │   │   │   ├── convert/    # convertUnixToPlainDate, convertUnixToZoned, ...
│   │   │   │   ├── format/     # formatUnix, formatRelativeUnix
│   │   │   │   ├── get/        # getUnixNow, getUnixYear, ...
│   │   │   │   ├── parse/      # parseDateFromUnix, parseTimeFromUnix, ...
│   │   │   │   └── validate/   # isValidUnixSeconds, isValidUnixMilliseconds
│   │   │   ├── utc/            # UTC instant utilities
│   │   │   │   ├── calculate/  # addUtc, subtractUtc, diffUtc, ...
│   │   │   │   ├── chop/       # chopUtc
│   │   │   │   ├── convert/    # convertUtcToPlainDate, convertUtcToZoned, ...
│   │   │   │   ├── format/     # formatUtc, formatRelativeUtc
│   │   │   │   ├── get/        # getUtcNow, getUtcYear, ...
│   │   │   │   ├── parse/      # parseDateFromUtc, parseTimeFromUtc, ...
│   │   │   │   └── validate/   # isValidUtc, isValidUtcTimestamp, isValidUtcRange, isValidHttpDate
│   │   │   ├── regex/          # Composable regex patterns for date/time strings
│   │   │   └── package.json
│   ├── gmt-biome/              # @northguild/gmt-biome — published Biome config for consumers
│   │   ├── biome.json          # Consumer-facing config (uses ./plugins/ paths)
│   │   └── plugins/            # Grit plugins banning Date APIs
│   ├── gmt-eslint/             # @northguild/gmt-eslint — published ESLint flat config for consumers
│   │   └── eslint/
│   │       └── index.mjs       # Flat config banning Date APIs
│   └── gmt-oxlint/             # @northguild/gmt-oxlint — Oxlint JS plugin (also lints this repo)
├── northguild/                  # Workspace configuration (internal, do not publish)
├── oxlint.config.mts            # Root Oxlint config — this repo's linter
├── .oxfmtrc.json                # Root oxfmt config — this repo's formatter
├── tsconfig.base.json           # Shared TypeScript base config
└── package.json                 # Workspace root
```

## Testing

### Pre-built Mock Functions for Error Path Testing

Use the pre-built mock functions from `packages/gmt/src/test/mocks` to test error handling paths that throw.

**Available mocks**:

- `mockTemporalNowInstantThrow()` — mocks `Temporal.Now.instant()` to throw
- `mockTemporalNowPlainDateTimeISOThrow()` — mocks `Temporal.Now.plainDateTimeISO()` to throw
- `mockTemporalNowZonedDateTimeISOThrow()` — mocks `Temporal.Now.zonedDateTimeISO()` to throw
- `mockTemporalPlainDateFromThrow()` — mocks `Temporal.PlainDate.from()` to throw
- `mockTemporalPlainDateTimeFromThrow()` — mocks `Temporal.PlainDateTime.from()` to throw
- `mockTemporalPlainTimeFromThrow()` — mocks `Temporal.PlainTime.from()` to throw
- `mockTemporalZonedDateTimeFromThrow()` — mocks `Temporal.ZonedDateTime.from()` to throw
- `mockTemporalInstantFromThrow()` — mocks `Temporal.Instant.from()` to throw

**Usage**:

```ts
import { mockTemporalPlainDateFromThrow } from "../../test/mocks"; // relative — no path alias

it("returns empty string when Temporal.PlainDate.from throws", () => {
  mockTemporalPlainDateFromThrow();
  const result = addDays("2024-03-10", 1);
  expect(result).toBe("");
});
```

### ICU/CLDR Wording Variance Across Node Versions

`Intl` locale output can vary between Node versions, since CLDR data ships embedded in Node's ICU build. Two helpers in `packages/gmt/src/test/icuVariants.ts` handle the known cases — use whichever matches the failure:

**`oneOfIcu` / `expectOneOfIcu`** — for a golden verified to differ solely by CLDR wording between ICU 77 (CLDR 47) and ICU 78 (CLDR 48), e.g. pt-PT's day period ("da tarde" → "p.m."), Turkish/Korean long time zone names, Hebrew/Swedish relative-time phrasing:

```ts
import { expectOneOfIcu, oneOfIcu } from "../../test";

it("formats valid time for pt-PT with 12-hour day period as one of the known ICU variants", () => {
  expectOneOfIcu(
    formatZonedDateTime(value, MustTestLocales.ptPT, options),
    oneOfIcu("03/02/2024, 02:30:45 da tarde", "03/02/2024, 02:30:45 p.m."),
  );
});
```

Only add a variant independently confirmed to come from a real ICU version — this is for masking known wording revisions, not for tolerating an unexplained mismatch. No Node in `engines` ships ICU 77 any more, so a new variant needs a browser or a future ICU behind it.

**`expectDateTimeEqual` / `expectOneOfDateTimeIcu`** — ICU 78.2 (Node 22.22.1 to 22.23.2) prints the 12-hour day-period marker for `ko` as ASCII `"AM"`/`"PM"` instead of `오전`/`오후`, where ICU 78.3 prints `오전`; `ja` and `zh` keep `午前` and `上午` on both. The helpers accept the native word or `AM`/`PM` for all six words (오전/오후, 午前/午後, 上午/下午). To reproduce it, run the failing file under Node 22.23.2: `TZ=UTC fnm exec --using=22.23.2 node node_modules/vitest/vitest.mjs run --config packages/gmt/vitest.config.ts <file>`. Use these in place of `.toBe`/`.toEqual` (or `expectOneOfIcu`) for any golden containing one of those words:

```ts
import { expectDateTimeEqual, MustTestLocales } from "../../test";

expectDateTimeEqual(formatTime(value, MustTestLocales.koKR, options), expected);
```

**Do not** fix this by normalizing day-period words inside library source (e.g. `src/internal/normalizeDateTime.ts`) — that function's output feeds real `formatDateTime`/`formatTime`/etc. return values, so canonicalizing there silently changes production output for every caller. This is a test-comparison concern only.

## Python Agent Skill Scripts

Agent skills under `.agents/skills/` may include Python scripts (in `scripts/` subdirectories) that require a shared root-level Python environment.

### Setup

```bash
# Install the shared Python environment (run once at repo root)
uv sync --extra dev
```

### Running Tests

```bash
# Run all Python skill tests (quiet mode)
uv run python -m pytest .agents/skills -q

# Run tests for a specific skill
uv run python -m pytest .agents/skills/<skill-name> -q

# Run a single test file
uv run python -m pytest .agents/skills/<skill-name>/scripts/test_<file>.py -q
```

The shared environment is defined by the root `pyproject.toml` / `uv.lock`. Each skill's scripts run against this single venv — they do not carry their own Python environment.

## Code Quality & Conventions

### JSDoc conventions

All public methods must have comprehensive JSDoc comments with `@example` tags. This ensures proper documentation generation and helps users understand usage patterns.

#### Required JSDoc structure

```ts
/**
 * Brief description of what the function does.
 *
 * - Bullet points covering behavior, validation, edge cases, etc.
 * - Each bullet on its own line.
 *
 * @param paramName Description of the parameter
 * @returns Description of return value, or "or <sentinel> on invalid input"
 *
 * @example functionName(input) // expected output
 * @example functionName(input, options) // expected output
 * @example functionName(invalidInput) // expected output (error case)
 */
export function functionName(...): ... {}
```

#### Example with permutations

```ts
/**
 * Return the latest (maximum) of the given PlainDate values.
 *
 * - Returns null if the array is empty or contains no valid dates.
 * - Validation is performed on each item in the array.
 *
 * @param dates Array of ISO PlainDate strings (e.g. "2024-03-10")
 * @returns The latest date string, or null on invalid input
 *
 * @example maxDate(["2024-03-10", "2024-03-15", "2024-03-12"]) // "2024-03-15"
 * @example maxDate(["invalid", "2024-03-15", "2024-03-12"]) // "2024-03-15"
 * @example maxDate(["invalid", "also invalid"]) // null
 * @example maxDate([]) // null
 */
```

#### Key rules

1. **Use `it.each` backtick syntax** in tests (see AGENTS.md for details)
2. **Show permutations**: valid inputs, invalid inputs, edge cases, empty cases
3. **Include return type in @returns**: `or "" on invalid input`, `or null on invalid input`, `or false on invalid input`. A function that cannot fail names none — see the exception under [Error handling](#error-handling-always-wrap-temporal-methods)
4. **No Date objects**: Use Temporal or ISO strings only (enforced elsewhere)
5. **Match return sentinel** using the single [sentinel table](./context/coding-standards/api-contract.md#api-contract) — `""` strings, `null` numbers and objects, `false` booleans, `[]` arrays, `0n` precision bigints

### Error handling: Always wrap Temporal methods

Any code that calls Temporal methods (`.from()`, `.add()`, `.subtract()`, `.since()`, `.until()`, etc.) **MUST be wrapped in try-catch**.

One exception: the zero-argument UTC clock readers (`getUtcNow`, `getUtcYear`, `getUnixYear` and their siblings) have no catch and no sentinel, because `Temporal.Now.instant()` read through an explicit `"UTC"` cannot fail. The exception does not cover a read of the system time zone or any function that takes an argument — see [coding-standards § Scoped exception: the UTC clock readers](./context/coding-standards/api-contract.md#scoped-exception-the-utc-clock-readers).

Temporal's static methods like `Temporal.PlainDate.from()` throw `RangeError` on invalid input (e.g., malformed strings, invalid calendars). These errors must be caught and converted to the appropriate sentinel value.

**Pattern for string returns**:

```ts
export function addDays(dateStr: string, days: number): string {
  if (!isValidDate(dateStr)) {
    return "";
  }
  try {
    const date = Temporal.PlainDate.from(dateStr);
    return date.add({ days }).toString();
  } catch {
    return "";
  }
}
```

**Pattern for number returns**:

```ts
export function getDay(dateStr: string): number | null {
  if (!isValidDate(dateStr)) {
    return null;
  }
  try {
    const date = Temporal.PlainDate.from(dateStr);
    return date.day;
  } catch {
    return null;
  }
}
```

**Key rules**:

- Guard with the matching `isValid*` validator first, then wrap the **entire block** that uses Temporal methods (the second parse is intentional — see [coding standards](./context/coding-standards/index.md))
- Return the sentinel from the [sentinel table](./context/coding-standards/api-contract.md#api-contract) (`""` / `null` / `false` / `[]` / `0n`)
- Never let Temporal exceptions propagate to the caller
- The catch block should have no arguments (`catch { ... }`) since we don't need the error

### Tools

| Tool                                               | Purpose                                              |
| -------------------------------------------------- | ---------------------------------------------------- |
| [Oxlint](https://oxc.rs/docs/guide/usage/linter)   | Linting (+ the `gmt-oxlint` plugin for the Date ban) |
| [oxfmt](https://oxc.rs/docs/guide/usage/formatter) | Formatting                                           |
| [TypeScript](https://www.typescriptlang.org/)      | Type safety                                          |
| [Vitest](https://vitest.dev/)                      | Testing                                              |
| [pnpm](https://pnpm.io/)                           | Package manager and task runner                      |

Lint rules are in [oxlint.config.mts](./oxlint.config.mts) and formatting in [.oxfmtrc.json](./.oxfmtrc.json). Run `pnpm lint` / `pnpm format:fix`. The Biome and ESLint packages are published for consumers; this repo does not lint itself with them.

### Development conventions

- Use `pnpm` for package management and scripts.
- Use `pnpm -w exec <binary>` instead of `npx`.
- Avoid Bun-specific runtime APIs (e.g. `Bun.serve`, `bun:sqlite`) — prefer standard Node.js libraries.

### PR checklist

- Ensure tests pass for affected projects.
- Ensure lint/typecheck pass for affected projects.
- Keep APIs string-in/string-out and Temporal-only.
- Add or update tests for behavior changes.
- If you added, renamed, removed, or changed the options of an exported function in `packages/gmt/src/`, update the TanStack Intent agent skills in the same PR — see "Agent Skills" below.

## Publishing

Pre-alpha. Each package follows semantic versioning and is published
independently to npm.

**Publishing is automated, and nothing is published from a laptop.** We use
[Changesets](https://github.com/changesets/changesets) for per-package
versioning; CI builds, tests and publishes each package from its git tag, with a
provenance attestation via npm trusted publishing. There is no `NPM_TOKEN` to
create and no local publish path.

What you do as a contributor:

- On your feature branch, run `pnpm run changeset:add` to record the change and
  the desired bump, then commit the generated `.changeset/*.md` alongside your
  code. Changesets only acts on files in `.changeset/`, so a PR without one
  bumps nothing.
- That's all. Merging your PR publishes nothing. Changesets accumulate on `main`
  until a maintainer opens a release PR carrying the output of
  `pnpm run changeset:version`; merging _that_ PR is what publishes to npm,
  pushes the tags, and creates the GitHub Releases.
- Prefer Changesets over hand-editing a `package.json` version — a manual bump
  still gets tagged, but it skips the changelog the release notes are built
  from.

See [PUBLISHING.md](./PUBLISHING.md) for the full release flow, the one-time
trusted-publishing setup, and how to add a new publishable package.

CI strategy:

- On a pull request, the `Determine affected packages` job applies the same rules as
  `validate` to the pull request's changes and hands the list of checks to the other jobs.
- A push to `main` runs every check that has not already passed on its exact files, so a check
  a rule wrongly skipped fails on the merge that skipped it. When the push is the squash merge
  of a pull request whose latest CI run passed and whose head has the same tree, only the
  checks that pull request skipped run. Otherwise every check runs. The job summary says which.
- On a pull request every job runs, because the build, test and timezone jobs are required
  checks. A job with nothing to check skips its steps and passes in seconds, so a change to
  notes alone finishes CI in about a minute. On a push to `main`, which has no required checks,
  a job with nothing to check does not start, so it leaves its runner to Release and Deploy Dox.
- The commit trailer check, the dependency audit and the changeset check run on every change.

## Agent prompt

This is the setup prompt a user pastes into a coding agent. Its source is `AGENT_PROMPT` in `apps/dox/src/lib/agent-prompt.ts`. `README.md`, `packages/gmt/README.md` and the block below each carry a copy. `apps/dox/src/lib/agent-prompt.test.ts` fails when a copy differs, so change the source and all three copies together.

```
You are a coding assistant using @northguild/gmt — a Temporal-first date/time library.

SETUP (do this once per project):

1. Install the runtime:
   npm install @northguild/gmt

2. (Optional) Install a linter plugin for Date-ban enforcement:
   npm install -D @northguild/gmt-eslint   # ESLint
   npm install -D @northguild/gmt-oxlint   # Oxlint
   npm install -D @northguild/gmt-biome    # Biome

3. Wire TanStack Intent so skill guidance is discoverable in AGENTS.md:
   npx @tanstack/intent@latest install

WHEN HELPING THE USER:

1. Ask what difficulties they are having with JavaScript dates — this helps match
   them to the right task area (basics, arithmetic, timezone, integration).

2. Generate code using GMT's string-in/string-out API. NEVER use new Date().
   For API details, read https://northguild.dev/gmt/llms.txt and the
   JSDoc in the installed package.

3. For specialized tasks, use TanStack Intent to discover and load the relevant skill:
   npx @tanstack/intent@latest list
   npx @tanstack/intent@latest load @northguild/gmt#<skill-name>
```

## Agent Skills

`packages/gmt/skills/` contains [TanStack Intent](https://github.com/tanstack/intent) skill files that teach coding agents how to use `@northguild/gmt`'s API. They are published as part of the npm package (see `files` in `packages/gmt/package.json`) and go stale silently — nothing fails CI if a skill still references a renamed or removed function, so this is a manual discipline, not an automated gate.

The package ships the consumer skills only: `gmt-basics`, `gmt-arithmetic`, `gmt-timezone` and `gmt-integration`. The contributor skills under `packages/gmt/skills/contributor/` (`issue-creation`, `pr-contribution`, `new-method-implementation`, `unit-test-generation`, `api-expansion-workflow`) are for people working on this repository, and the npm package leaves them out. For maintenance procedures (stale skill detection, version bumps, artifact updates), see `.agents/skills/tanstack-intent/SKILL.md`.

Two independent things can go stale, and both matter:

1. **Skill content** — a skill file's code examples, `covers:` lists, or `library_version` no longer match the actual exports in `packages/gmt/src/`. Fix this whenever you change the public API surface, using the `/tanstack-intent` skill (or `.agents/skills/tanstack-intent/SKILL.md` directly).
2. **The `@tanstack/intent` tool itself** — the `devDependency` version (declared in `package.json` and every `packages/*/package.json`) can fall behind what's published on npm, and the CLI's frontmatter contract has changed between releases (for example, the `type`/`library`/`library_version` frontmatter fields moved under a nested `metadata:` key in a later 0.x release). Check periodically, independent of any specific feature PR:

```bash
npm view @tanstack/intent version
grep '"@tanstack/intent"' package.json packages/*/package.json
```

If behind, consult current docs (via context7/`find-docs` against `/tanstack/intent`) before bumping, since the CLI's flags and frontmatter schema are not guaranteed stable across minor versions. After bumping the version string in all four `package.json` files and running `pnpm install`, run:

```bash
pnpm exec intent validate packages/gmt/skills
```

A schema-migration failure here has a one-shot fix built into the CLI:

```bash
pnpm exec intent validate packages/gmt/skills --fix
```

And to bump every skill's `library_version` to match a new package release in one pass instead of hand-editing each `SKILL.md`:

```bash
pnpm exec intent validate packages/gmt/skills --set-version <next-version>
```

Always finish with a staleness check:

```bash
pnpm exec intent stale packages/gmt/skills
```

See `.agents/skills/tanstack-intent/SKILL.md` for the full step-by-step (deciding new skill vs. extend existing, updating `_artifacts/domain_map.yaml` and `_artifacts/skill_tree.yaml`, etc.), and `.agents/finalizer.md` for when this is required as part of an epic story.
