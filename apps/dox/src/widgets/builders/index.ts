/**
 * The builders. Each returns `SafeHtml` and writes the whole accessible
 * structure of its piece; the argument that names it is required in the type.
 */
export { aside, type AsideOptions } from "./aside";
export { badge, type BadgeOptions, type BadgeTone } from "./badge";
export { button, buttonRow, type ButtonOptions } from "./button";
export { chevron } from "./chevron";
export {
  carouselDots,
  wireCarousel,
  type CarouselBy,
  type CarouselHandle,
  type CarouselPage,
  type CarouselSteps,
  type CarouselWire,
} from "./carousel";
export {
  chartKey,
  chartSummary,
  type ChartKeyItem,
  type ChartKeyKind,
} from "./chart-key";
export { codeFrame, paintCodeFrame, type CodeFrameOptions } from "./code-frame";
export {
  cycleRing,
  paintCycleRing,
  ringPoint,
  ringTicks,
  RING_CENTRE,
  type CycleRingOptions,
  type CycleRingState,
  type RingHub,
  type RingTrack,
  type RingTicksOptions,
} from "./cycle-ring";
export {
  dataCredits,
  type DataCredit,
  type DataCreditsOptions,
  type DataCreditsPlacement,
} from "./data-credits";
export {
  disclosure,
  wireDisclosure,
  type DisclosureHandle,
  type DisclosureOptions,
  type DisclosureWire,
} from "./disclosure";
export {
  drawer,
  wireDrawer,
  type DrawerHandle,
  type DrawerOptions,
  type DrawerWire,
} from "./drawer";
export { edgeControl, type EdgeControlOptions } from "./edge-control";
export { gateAttr, type GateOption } from "./gate";
export { hero, type HeroOptions } from "./hero";
export { hold, type Ghost } from "./hold";
export {
  escapeAttr,
  escapeHtml,
  html,
  raw,
  SafeHtml,
  setHtml,
  type HtmlValue,
} from "./html";
export { idScope } from "./ids";
export { monthPage, type MonthPageOptions } from "./month-page";
export { nobreak } from "./nobreak";
export { instant } from "./instant";
export { link, type LinkOptions } from "./link";
export {
  card,
  type CardOptions,
  field,
  fieldGrid,
  hint,
  section,
  widget,
  type FieldControlIds,
  type FieldOptions,
  type Hint,
  type SectionOptions,
  type WidgetRoot,
} from "./layout";
export { findWidget, type FoundWidget } from "../root";
export { loading, type LoadingOptions } from "./loading";
export { pager } from "./pager";
export {
  paintPlane,
  plane,
  type PlaneAxis,
  type PlaneContent,
  type PlaneRegion,
} from "./plane";
export { plates, paintPlates, NO_RESULT, type Plate } from "./plates";
export { select, type SelectOption, type SelectOptions } from "./select";
export { selectOptions } from "./select";
export { sourceLink } from "./source-link";
export { srOnly } from "./sr-only";
export {
  setSwitchDetail,
  switchField,
  type SwitchFieldOptions,
  type SwitchTone,
} from "./switch-field";
export { swatch, type SwatchOptions, type SwatchSeries } from "./swatch";
export {
  textInput,
  type TextInputMode,
  type TextInputOptions,
} from "./text-input";
export { dateInput } from "./date-input";
export { textArea } from "./text-area";
export { table, type Column, type TableOptions } from "./table";
export {
  deckControls,
  deckDialogs,
  helpDialog,
  overviewDialog,
  overviewItems,
  type KeyHelpRow,
  type OverviewItem,
} from "./deck-controls";
export {
  toolLinks,
  type ToolLinkItem,
  type ToolLinksOptions,
} from "./tool-links";
export {
  axis,
  lane,
  mark,
  tick,
  type LaneOptions,
  type MarkOptions,
  type TickOptions,
  type TimelineSeries,
} from "./timeline";
export {
  verdict,
  paintVerdict,
  type VerdictOptions,
  type VerdictTone,
} from "./verdict";
export { zonedValue } from "./zoned-value";
export {
  presenterShell,
  readinessList,
  readinessPending,
  PRESENTER_INITIAL,
  PRESENTER_SAMPLES,
  type ReadinessItem,
} from "./presenter";
