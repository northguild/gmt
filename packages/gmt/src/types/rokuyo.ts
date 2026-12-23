/**
 * The six day names of rokuyo (六曜), a folk cycle printed on Japanese calendars. No public body
 * publishes it. Each code is one romanized reading in ASCII, used as an identifier: the readings
 * vary and none is the official one. To show text, map each code to the written form beside it.
 *
 * - `"sensho"`: 先勝
 * - `"tomobiki"`: 友引
 * - `"senbu"`: 先負
 * - `"butsumetsu"`: 仏滅
 * - `"taian"`: 大安
 * - `"shakko"`: 赤口
 */
export type Rokuyo =
  | "sensho"
  | "tomobiki"
  | "senbu"
  | "butsumetsu"
  | "taian"
  | "shakko";
