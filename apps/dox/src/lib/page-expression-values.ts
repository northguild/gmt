/**
 * Build-time values for the `{…}` expressions the splash pages interpolate into their prose.
 *
 * `index.mdx` and `why-gmt.mdx` state their figures as JSX expressions over the same data modules
 * `pnpm stats:sync` writes, so nothing on them is ever typed in by hand. Astro evaluates those
 * expressions for the HTML, but the `.md`, `llms.txt`, `llms-full.txt` and retrieval surfaces are
 * built from the raw `.mdx`, where they are still source text. This module evaluates them once,
 * from those same modules, so the text surfaces carry the figures rather than the expressions.
 *
 * `page-expression-values.test.ts` fails when a page grows an expression this table doesn't
 * resolve, so the two cannot drift apart silently.
 */
import { calendarFigures } from "../data/calendar-coverage";
import { CALENDAR_FACTS } from "../data/calendar-facts";
import {
  BAHAI_PUBLISHED,
  BAHAI_RANGE,
  BIKRAM_SAMBAT_RANGE,
  BURMESE_RANGE,
  CRESCENT_RANGE,
  HINDU_LUNISOLAR_RANGE,
  JAPANESE_RANGE,
  KHMER_LUNAR_RANGE,
  KURUP_RANGE,
  LAO_LUNAR_RANGE,
  NEPAL_SAMBAT_RANGE,
  THAI_LUNAR_RANGE,
  UMALQURA_PRINTED,
  VIETNAMESE_RANGE,
} from "../data/calendar-ranges";
import { LIBRARY_IDS, checkedLine, matrix } from "../data/behaviour-matrix";
import {
  zoneMatrixLine,
  zoneMatrixRange,
  zoneMatrixSummary,
} from "../data/zone-matrix";
import {
  combinedCompetitorExecutions,
  competitorComparisons,
  competitorExecutionRange,
  competitorPublicApiRange,
  competitorStatRange,
  competitorTimeResolutionLabel,
  executionRatio,
  fullSuiteZoneClauses,
  largestCompetitorSuite,
} from "../data/library-comparison";
import {
  coreFunctions,
  coreNamespaces,
  formatCount,
  formatNamespaceList,
  gmtStats,
  industryFunctions,
  industryNamespaces,
  runsPerTest,
} from "../data/gmt-stats";
import { nativeFailures } from "../data/native-engine-failures";
import { polyfillFigures } from "./bundle-size-figures";
import { syntaxFloor } from "../generated/syntax-floor";
import { gmtNodeEngines } from "../generated/versions";
import { probedReleases } from "./calendar-compare";
import { measurementDateRange } from "./library-compare-tables";
import { familyCounts, formatFamilyCounts } from "./locale-families";
import { formatOffset, zoneOffsetRange } from "./timezone-offset-range";

/** `{NAME.key}` for every key of each object, as the pages write it. */
function entries(objects: Record<string, object>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(objects).flatMap(([name, object]) =>
      Object.entries(object).map(([key, value]) => [
        `${name}.${key}`,
        String(value),
      ]),
    ),
  );
}

/** The expressions' text exactly as the pages write it, mapped to its rendered value. */
export function pageExpressionValues(): Record<string, string> {
  const executionRange = competitorExecutionRange();
  const localeRange = competitorStatRange("locales");
  const timezoneRange = competitorStatRange("timezones");
  const nodeRange = competitorStatRange("nodeVersions");
  const testRange = competitorStatRange("tests");
  const publicApiRange = competitorPublicApiRange();
  const largestSuite = largestCompetitorSuite();
  const localeFamilyCounts = familyCounts(gmtStats.localeList);
  const zoneOffsets = zoneOffsetRange(gmtStats.timezoneList);
  const offsetWindowHours =
    (zoneOffsets.max.minutes - zoneOffsets.min.minutes) / 60;
  const largestCore = coreNamespaces
    .filter((row) => ["plain", "zoned", "calendrical"].includes(row.namespace))
    .reduce((sum, row) => sum + row.count, 0);

  const measuredOn = measurementDateRange();

  // `/migrate/` pages open with the version line of the library they cover.
  const checkedLines = Object.fromEntries(
    LIBRARY_IDS.map((id) => [`checkedLine("${id}")`, checkedLine(id)]),
  );

  // The zone-matrix line each Migrate page carries, one per library and per polyfill.
  const zoneMatrixLines = Object.fromEntries(
    [...LIBRARY_IDS, "js-temporal", "temporal-polyfill"].map((id) => [
      `zoneMatrixLine("${id}")`,
      zoneMatrixLine(id),
    ]),
  );

  return {
    ...checkedLines,
    // The calendar figures of /why-gmt and /compare: one entry per key, so a new key cannot be forgotten.
    ...Object.fromEntries(
      Object.entries(calendarFigures()).map(([key, value]) => [
        `calendars.${key}`,
        value,
      ]),
    ),
    // The /bundle-size figures: one entry per key, so a new key cannot be forgotten.
    ...Object.fromEntries(
      Object.entries(polyfillFigures).map(([key, value]) => [
        `polyfillFigures.${key}`,
        value,
      ]),
    ),
    ...Object.fromEntries(
      Object.entries(nativeFailures).map(([key, value]) => [
        `nativeFailures.${key}`,
        value,
      ]),
    ),
    ...zoneMatrixLines,
    // The calendar guide's ranges.
    ...entries({
      BAHAI_RANGE,
      BIKRAM_SAMBAT_RANGE,
      BURMESE_RANGE,
      CRESCENT_RANGE,
      HINDU_LUNISOLAR_RANGE,
      JAPANESE_RANGE,
      KHMER_LUNAR_RANGE,
      LAO_LUNAR_RANGE,
      NEPAL_SAMBAT_RANGE,
      THAI_LUNAR_RANGE,
      UMALQURA_PRINTED,
      VIETNAMESE_RANGE,
      "KURUP_RANGE.asapon": KURUP_RANGE.asapon,
      "KURUP_RANGE.aboge": KURUP_RANGE.aboge,
      'CALENDAR_FACTS["islamic-umalqura"].range': CALENDAR_FACTS[
        "islamic-umalqura"
      ].range as object,
      "CALENDAR_FACTS.persian.range": CALENDAR_FACTS.persian.range as object,
      "CALENDAR_FACTS.chinese.range": CALENDAR_FACTS.chinese.range as object,
      "CALENDAR_FACTS.dangi.range": CALENDAR_FACTS.dangi.range as object,
    }),
    "zoneMatrix.zones.length": String(zoneMatrixSummary.zones.length),
    'zoneMatrix.nodes.join(", ")': zoneMatrixSummary.nodes.join(", "),
    zoneMatrixRange,
    "BAHAI_PUBLISHED.yearLabel": BAHAI_PUBLISHED.yearLabel,
    "BAHAI_PUBLISHED.lastYear": String(BAHAI_PUBLISHED.lastYear),
    "BAHAI_PUBLISHED.publisher": BAHAI_PUBLISHED.publisher,
    "matrix.measuredOn": matrix.measuredOn,
    "matrix.runtime.node": matrix.runtime.node,
    'matrix.runtime.hostZones.join(", ")': matrix.runtime.hostZones.join(", "),
    "competitorComparisons.length": String(competitorComparisons.length),
    "formatCount(gmtStats.files)": formatCount(gmtStats.files),
    'gmtStats.localeList.join(", ")': gmtStats.localeList.join(", "),
    releases: probedReleases(),
    "measurementDates.oldest": measuredOn.oldest,
    "measurementDates.newest": measuredOn.newest,
    "gmtStats.tests": String(gmtStats.tests),
    "gmtStats.timezones": String(gmtStats.timezones),
    fullSuiteZoneNote: fullSuiteZoneClauses()
      .map((c) => `; ${c}`)
      .join(""),
    "gmtStats.locales": String(gmtStats.locales),
    "gmtStats.patterns": String(gmtStats.patterns),
    "gmtStats.nodes.length": String(gmtStats.nodes.length),
    'gmtStats.nodes.join(", ")': gmtStats.nodes.join(", "),
    "gmtStats.byNamespace.length": String(gmtStats.byNamespace.length),
    "formatCount(gmtStats.tests)": formatCount(gmtStats.tests),
    "formatCount(gmtStats.executions)": formatCount(gmtStats.executions),
    "formatCount(gmtStats.functions)": formatCount(gmtStats.functions),
    runsPerTest: String(runsPerTest),
    "coreNamespaces.length": String(coreNamespaces.length),
    "industryNamespaces.length": String(industryNamespaces.length),
    coreNamespaceList: formatNamespaceList(coreNamespaces),
    industryNamespaceList: formatNamespaceList(industryNamespaces),
    industryFunctions: String(industryFunctions),
    "formatCount(coreFunctions)": formatCount(coreFunctions),
    "formatCount(largestCore)": formatCount(largestCore),
    offsetWindowHours: String(offsetWindowHours),
    "localeFamilyCounts.length": String(localeFamilyCounts.length),
    "formatFamilyCounts(localeFamilyCounts)":
      formatFamilyCounts(localeFamilyCounts),
    "zoneOffsets.min.zoneId": zoneOffsets.min.zoneId,
    "zoneOffsets.max.zoneId": zoneOffsets.max.zoneId,
    "formatOffset(zoneOffsets.min.minutes)": formatOffset(
      zoneOffsets.min.minutes,
    ),
    "formatOffset(zoneOffsets.max.minutes)": formatOffset(
      zoneOffsets.max.minutes,
    ),
    "formatCount(executionRange.min)": formatCount(executionRange.min),
    "formatCount(executionRange.max)": formatCount(executionRange.max),
    "executionRatio(executionRange.max)": String(
      executionRatio(executionRange.max),
    ),
    "formatCount(executionRatio(executionRange.min))": formatCount(
      executionRatio(executionRange.min),
    ),
    "formatCount(combinedCompetitorExecutions())": formatCount(
      combinedCompetitorExecutions(),
    ),
    "executionRatio(combinedCompetitorExecutions())": String(
      executionRatio(combinedCompetitorExecutions()),
    ),
    "localeRange.min": String(localeRange.min),
    "localeRange.max": String(localeRange.max),
    "timezoneRange.min": String(timezoneRange.min),
    "timezoneRange.max": String(timezoneRange.max),
    "nodeRange.min": String(nodeRange.min),
    "nodeRange.max": String(nodeRange.max),
    "formatCount(testRange.min)": formatCount(testRange.min),
    "formatCount(testRange.max)": formatCount(testRange.max),
    "publicApiRange.min": String(publicApiRange.min),
    "publicApiRange.max": String(publicApiRange.max),
    "largestSuite.displayName": largestSuite.displayName,
    "formatCount(largestSuite.stats.tests)": formatCount(
      largestSuite.stats.tests,
    ),
    "syntaxFloor.edition": String(syntaxFloor.edition),
    gmtNodeEngines,
    "competitorTimeResolutionLabel()": competitorTimeResolutionLabel(),
  };
}
