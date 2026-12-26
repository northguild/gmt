/**
 * The citation of an English edition of the Rashtriya Panchang from the publisher's site, by its
 * Saka year. The file name holds the last two digits of the two Gregorian years.
 */
export function panchang(saka: number): string {
  const years = `${(saka + 78) % 100}${(saka + 79) % 100}`;

  return `Rashtriya Panchang ${saka} Saka (${saka + 78}–${(saka + 79) % 100}), English, https://packolkata.imd.gov.in/download/EnglishRP${years}.zip`;
}
