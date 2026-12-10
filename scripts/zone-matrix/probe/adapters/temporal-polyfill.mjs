// temporal-polyfill (FullCalendar): the Temporal API, documented at
// https://tc39.es/proposal-temporal/docs/ (the package implements it; its README links there).
// On Node 26 `temporal-polyfill` hands back the host's native `Temporal` (the same object), so the
// polyfill's own code is imported from `temporal-polyfill/implementation`.
import { Temporal } from "temporal-polyfill/implementation";
import { temporalOps } from "../temporal-ops.mjs";
import { versionOf } from "../versions.mjs";

export default {
  id: "temporal-polyfill",
  name: "temporal-polyfill",
  version: versionOf("temporal-polyfill"),
  ops: temporalOps(Temporal),
};
