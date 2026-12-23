/**
 * The written form of each rokuyo code. The library returns codes only; these characters are
 * what a tool shows beside them. The readings of the names vary and none is the official one:
 * each code is one romanized reading, used as an identifier.
 *
 * The key order is the calendar's own, from day 1 of the first lunar month, and ranks nothing.
 */
import type { Rokuyo } from "@northguild/gmt";

export const ROKUYO_NAMES: Record<Rokuyo, string> = {
  sensho: "先勝",
  tomobiki: "友引",
  senbu: "先負",
  butsumetsu: "仏滅",
  taian: "大安",
  shakko: "赤口",
};
