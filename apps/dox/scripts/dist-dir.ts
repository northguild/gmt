import { existsSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { resolve } from "node:path";
import { serveStatic } from "./lib/static-server.mjs";

/**
 * The built site (`apps/dox/dist`), or a reason to stop.
 *
 * Dox is served under `/gmt`, so the pages sit in `dist/gmt/` and `dist/` itself holds only that
 * folder and `_redirects`. Callers that read pages append `gmt`.
 *
 * These gates read `dist`, so without a build they have nothing to check — and a test that checks
 * nothing still reports as passing. That is not hypothetical: the CI Tests job builds only
 * `@northguild/gmt`, so all three of them had never run there, and a raw `<UpstreamDefects />`
 * reached every text surface with the suite green (CORE-8 review, #253). Locally a skip is the
 * right call, because requiring a 45-second build before `vitest` would be hostile. The same is
 * true of the CI Tests job, which runs this suite across three Node versions and has no reason to
 * build the site three times.
 *
 * So the failure is keyed to `DOX_DIST_REQUIRED`, which `Story consistency` sets on the one step
 * that builds the site first — not to `CI`, which is set everywhere and would turn a legitimate
 * skip into a failure in every other job.
 */
export function distDirOrSkip(): string | null {
  const distDir = resolve(import.meta.dirname, "..", "dist");
  if (existsSync(distDir)) return distDir;
  if (process.env.DOX_DIST_REQUIRED) {
    throw new Error(
      "apps/dox/dist is missing, so the built-site gates would silently pass. " +
        "The step that sets DOX_DIST_REQUIRED must run `pnpm --filter dox run build` first.",
    );
  }
  return null;
}

/**
 * Serves the built site for one test file and closes it after the last test. Call it at the top
 * level of the file; the returned reader gives the site's base URL (`http://127.0.0.1:<port>/gmt`),
 * or `undefined` when there is no build to serve.
 */
export function useDistServer(dist: string | null): () => string | undefined {
  let server: Server | undefined;
  beforeAll(async () => {
    if (dist === null) return;
    // Dox is served under /gmt: the pages sit in dist/gmt.
    server = (await serveStatic(resolve(dist), 0)) as Server;
  });
  afterAll(async () => {
    const open = server;
    server = undefined;
    if (open) await new Promise((done) => open.close(done));
  });
  return () => {
    if (!server) return undefined;
    const { port } = server.address() as AddressInfo;
    return `http://127.0.0.1:${port}/gmt`;
  };
}
