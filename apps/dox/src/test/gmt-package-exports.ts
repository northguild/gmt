/** The subpaths `@northguild/gmt`'s exports map declares, read from its `package.json`. */
import { readFileSync } from "node:fs";
import path from "node:path";

const GMT_PACKAGE = path.resolve(
  import.meta.dirname,
  "../../../../packages/gmt/package.json",
);

export const gmtSubpaths: string[] = Object.keys(
  (
    JSON.parse(readFileSync(GMT_PACKAGE, "utf8")) as {
      exports: Record<string, unknown>;
    }
  ).exports,
);
