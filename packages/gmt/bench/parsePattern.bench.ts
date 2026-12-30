import { clearFormatterCache } from "../src/internal/formatterCache";
import { parseDateWithPattern } from "../src/plain";
import { bench } from "./fixtures";

// A named calendar's names and number forms are the host's: the first call reads them, a repeat
// call reads what was kept. "cold" forgets every cached formatter and host reading.
const rows = [
  ["gregory numeric", "20/03/2024", "dd/MM/yyyy", "en"],
  ["gregory name", "20 March 2024", "d MMMM yyyy", "en"],
  ["buddhist numeric", "20/03/2567", "dd/MM/yyyy", "th-TH-u-ca-buddhist"],
  ["buddhist name", "20 มีนาคม 2567", "d MMMM yyyy", "th-TH-u-ca-buddhist"],
  ["hebrew name", "10 Adar II 5784", "d MMMM yyyy", "en-u-ca-hebrew"],
  ["japanese era", "令和6年4月1日", "GGGGyyyy年M月d日", "ja-JP-u-ca-japanese"],
  [
    "chinese leap month",
    "1 Second Monthbis 2023",
    "d MMMM yyyy",
    "en-u-ca-chinese",
  ],
  [
    "umalqura name",
    "10 Ramadan 1445",
    "d MMMM yyyy",
    "en-u-ca-islamic-umalqura",
  ],
] as const;

for (const [name, value, pattern, locale] of rows) {
  describe(`parseDateWithPattern, ${name}`, () => {
    bench(
      `${name} warm`,
      () => {
        parseDateWithPattern(value, pattern, locale);
      },
      { time: 300 },
    );
    bench(
      `${name} cold`,
      () => {
        clearFormatterCache();
        parseDateWithPattern(value, pattern, locale);
      },
      { time: 300 },
    );
  });
}
