/**
 * The names and notes of the Javanese calendar tools, beside the numbers and codes the library
 * returns. No value import from the library, so a server template can read it before the library
 * loads.
 *
 * Who uses each count, from the Yogyakarta palace's article on the Sultan Agung calendar
 * (kratonjogja.id), an Antara report and Rizki Mubarok's thesis, UIN Walisongo; the links are in
 * `KURUP_USERS`. These words are the whole claim: quote or shorten them and add nothing.
 */
import type { JavaneseKurup } from "@northguild/gmt";
import { fromOne, monthNames } from "../lib/month-names";

export const MONTHS = monthNames([
  "Sura",
  "Sapar",
  "Mulud",
  "Bakdamulud",
  "Jumadilawal",
  "Jumadilakhir",
  "Rejeb",
  "Ruwah",
  "Pasa",
  "Sawal",
  "Dulkangidah",
  "Besar",
]);

/** The eight years of a windu, by `yearOfWindu`. */
export const WINDU = fromOne(
  "Alip",
  "Ehe",
  "Jimawal",
  "Je",
  "Dal",
  "Be",
  "Wawu",
  "Jimakir",
);

/** The five market days, by `pasaran`. */
export const PASARAN = fromOne("Legi", "Pahing", "Pon", "Wage", "Kliwon");

export const KURUP_NAMES: Readonly<Record<JavaneseKurup, string>> = {
  asapon: "Asapon",
  aboge: "Aboge",
};

/** The dates and years each count reads. Aboge has no last date. */
export const KURUP_RANGE = {
  asapon: {
    first: "1936-03-24",
    last: "2052-08-25",
    firstYear: 1867,
    lastYear: 1986,
  },
  aboge: { first: "1819-10-20", firstYear: 1747 },
} as const;

interface KurupUse {
  readonly text: string;
  readonly links: readonly { readonly text: string; readonly href: string }[];
}

export const KURUP_USERS: Readonly<Record<JavaneseKurup, KurupUse>> = {
  asapon: {
    text: "The Yogyakarta and Surakarta palaces have used this count since 24 March 1936.",
    links: [
      {
        text: "Yogyakarta palace's article",
        href: "https://www.kratonjogja.id/ragam/21-kalender-jawa-sultan-agungan/",
      },
    ],
  },
  aboge: {
    text: "The older count. Its months begin one day later. Some communities keep it, among them villages in Banyumas and the Kasepuhan palace in Cirebon.",
    links: [
      {
        text: "Antara report",
        href: "https://jateng.antaranews.com/berita/446925/polisi-jaga-pelaksanaan-shalat-id-penganut-islam-aboge-banyumas",
      },
      {
        text: "Mubarok thesis",
        href: "https://eprints.walisongo.ac.id/id/eprint/30103/1/2102046055%20-%20Rizki%20Mubarok.pdf",
      },
    ],
  },
};

export const RULE_NOTE =
  "These dates follow the calendar's fixed rule. A palace can hold a feast on another day, and the Mangkunegaran court can differ by a day. Aboge dates before 24 March 1936 are not palace dates. One source says the palaces changed some month lengths around each Dal year, the fifth year of the windu; these dates do not. Two dates printed in 1937 and 1940 are a day behind the Asapon rule.";

export const SUNSET_NOTE =
  "A Javanese day begins at sunset. The name given here is that of the day whose daylight falls on the date. For a time after sunset, use the next date.";

export const SPELLING_NOTE =
  "Spellings vary between sources. The names here follow the library's list.";
