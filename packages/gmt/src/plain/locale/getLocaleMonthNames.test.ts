import { MustTestLocales } from "../../test";
import { MustTestCalendars } from "../../test/calendarMatrix";
import { Temporal } from "../../internal/temporal";
import { formatDate } from "../format/formatDate";
import { getLocaleMonthNames } from "./getLocaleMonthNames";

describe("getLocaleMonthNames", () => {
  it.each`
    locale                  | long                                                                                                                                                                       | short                                                                                                                                      | narrow
    ${MustTestLocales.enUS} | ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]}                                              | ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}                                                    | ${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.enGB} | ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]}                                              | ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"]}                                                   | ${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.deDE} | ${["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]}                                                 | ${["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]}                                                    | ${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.frFR} | ${["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]}                                               | ${["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]}                                     | ${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.esES} | ${["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]}                                           | ${["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"]}                                                   | ${["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.itIT} | ${["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"]}                                      | ${["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"]}                                                    | ${["G", "F", "M", "A", "M", "G", "L", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.ptPT} | ${["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]}                                           | ${["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."]}                                        | ${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.svSE} | ${["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"]}                                              | ${["jan.", "feb.", "mars", "apr.", "maj", "juni", "juli", "aug.", "sep.", "okt.", "nov.", "dec."]}                                         | ${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.isIS} | ${["janúar", "febrúar", "mars", "apríl", "maí", "júní", "júlí", "ágúst", "september", "október", "nóvember", "desember"]}                                                  | ${["jan.", "feb.", "mar.", "apr.", "maí", "jún.", "júl.", "ágú.", "sep.", "okt.", "nóv.", "des."]}                                         | ${["J", "F", "M", "A", "M", "J", "J", "Á", "S", "O", "N", "D"]}
    ${MustTestLocales.zhCN} | ${["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"]}                                                                    | ${["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]}                                                 | ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]}
    ${MustTestLocales.zhTW} | ${["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]}                                                                                 | ${["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]}                                                 | ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]}
    ${MustTestLocales.jaJP} | ${["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]}                                                                                 | ${["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]}                                                 | ${["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]}
    ${MustTestLocales.koKR} | ${["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"]}                                                                                 | ${["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"]}                                                 | ${["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"]}
    ${MustTestLocales.arSA} | ${["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]}                                                         | ${["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]}                         | ${["ي", "ف", "م", "أ", "و", "ن", "ل", "غ", "س", "ك", "ب", "د"]}
    ${MustTestLocales.heIL} | ${["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"]}                                                            | ${["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"]}                                          | ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]}
    ${MustTestLocales.ruRU} | ${["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"]}                                                    | ${["янв.", "февр.", "март", "апр.", "май", "июнь", "июль", "авг.", "сент.", "окт.", "нояб.", "дек."]}                                      | ${["Я", "Ф", "М", "А", "М", "И", "И", "А", "С", "О", "Н", "Д"]}
    ${MustTestLocales.trTR} | ${["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]}                                                         | ${["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"]}                                                    | ${["O", "Ş", "M", "N", "M", "H", "T", "A", "E", "E", "K", "A"]}
    ${MustTestLocales.faIR} | ${["ژانویه", "فوریه", "مارس", "آوریل", "مه", "ژوئن", "ژوئیه", "اوت", "سپتامبر", "اکتبر", "نوامبر", "دسامبر"]}                                                              | ${["ژانویه", "فوریه", "مارس", "آوریل", "مه", "ژوئن", "ژوئیه", "اوت", "سپتامبر", "اکتبر", "نوامبر", "دسامبر"]}                              | ${["ژ", "ف", "م", "آ", "م", "ژ", "ژ", "ا", "س", "ا", "ن", "د"]}
    ${MustTestLocales.thTH} | ${["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]}                                             | ${["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]}                                       | ${["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]}
    ${MustTestLocales.arEG} | ${["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]}                                                         | ${["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]}                         | ${["ي", "ف", "م", "أ", "و", "ن", "ل", "غ", "س", "ك", "ب", "د"]}
    ${MustTestLocales.fiFI} | ${["tammikuu", "helmikuu", "maaliskuu", "huhtikuu", "toukokuu", "kesäkuu", "heinäkuu", "elokuu", "syyskuu", "lokakuu", "marraskuu", "joulukuu"]}                           | ${["tammi", "helmi", "maalis", "huhti", "touko", "kesä", "heinä", "elo", "syys", "loka", "marras", "joulu"]}                               | ${["T", "H", "M", "H", "T", "K", "H", "E", "S", "L", "M", "J"]}
    ${MustTestLocales.ptBR} | ${["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]}                                           | ${["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."]}                                        | ${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.hyAM} | ${["հունվար", "փետրվար", "մարտ", "ապրիլ", "մայիս", "հունիս", "հուլիս", "օգոստոս", "սեպտեմբեր", "հոկտեմբեր", "նոյեմբեր", "դեկտեմբեր"]}                                      | ${["հնվ", "փտվ", "մրտ", "ապր", "մյս", "հնս", "հլս", "օգս", "սեպ", "հոկ", "նոյ", "դեկ"]}                                                    | ${["Հ", "Փ", "Մ", "Ա", "Մ", "Հ", "Հ", "Օ", "Ս", "Հ", "Ն", "Դ"]}
    ${MustTestLocales.viVN} | ${["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"]}                                 | ${["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"]} | ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]}
    ${MustTestLocales.myMM} | ${["ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်", "ဇူလိုင်", "ဩဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ"]}                                                                    | ${["ဇန်", "ဖေ", "မတ်", "ဧ", "မေ", "ဇွန်", "ဇူ", "ဩ", "စက်", "အောက်", "နို", "ဒီ"]}                                                                   | ${["ဇ", "ဖ", "မ", "ဧ", "မ", "ဇ", "ဇ", "ဩ", "စ", "အ", "န", "ဒ"]}
    ${MustTestLocales.loLA} | ${["ມັງກອນ", "ກຸມພາ", "ມີນາ", "ເມສາ", "ພຶດສະພາ", "ມິຖຸນາ", "ກໍລະກົດ", "ສິງຫາ", "ກັນຍາ", "ຕຸລາ", "ພະຈິກ", "ທັນວາ"]}                                                                      | ${["ມ.ກ.", "ກ.ພ.", "ມ.ນ.", "ມ.ສ.", "ພ.ພ.", "ມິ.ຖ.", "ກ.ລ.", "ສ.ຫ.", "ກ.ຍ.", "ຕ.ລ.", "ພ.ຈ.", "ທ.ວ."]}                                        | ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]}
    ${MustTestLocales.kmKH} | ${["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"]}                                                                                | ${["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"]}                                                | ${["ម", "ក", "ម", "ម", "ឧ", "ម", "ក", "ស", "ក", "ត", "វ", "ធ"]}
    ${MustTestLocales.boCN} | ${["ཟླ་བ་དང་པོ་", "ཟླ་བ་གཉིས་པ་", "ཟླ་བ་གསུམ་པ་", "ཟླ་བ་བཞི་པ་", "ཟླ་བ་ལྔ་པ་", "ཟླ་བ་དྲུག་པ་", "ཟླ་བ་བདུན་པ་", "ཟླ་བ་བརྒྱད་པ་", "ཟླ་བ་དགུ་པ་", "ཟླ་བ་བཅུ་པ་", "ཟླ་བ་བཅུ་གཅིག་པ་", "ཟླ་བ་བཅུ་གཉིས་པ་"]} | ${["ཟླ་༡", "ཟླ་༢", "ཟླ་༣", "ཟླ་༤", "ཟླ་༥", "ཟླ་༦", "ཟླ་༧", "ཟླ་༨", "ཟླ་༩", "ཟླ་༡༠", "ཟླ་༡༡", "ཟླ་༡༢"]}                                                 | ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]}
    ${MustTestLocales.boIN} | ${["ཟླ་བ་དང་པོ་", "ཟླ་བ་གཉིས་པ་", "ཟླ་བ་གསུམ་པ་", "ཟླ་བ་བཞི་པ་", "ཟླ་བ་ལྔ་པ་", "ཟླ་བ་དྲུག་པ་", "ཟླ་བ་བདུན་པ་", "ཟླ་བ་བརྒྱད་པ་", "ཟླ་བ་དགུ་པ་", "ཟླ་བ་བཅུ་པ་", "ཟླ་བ་བཅུ་གཅིག་པ་", "ཟླ་བ་བཅུ་གཉིས་པ་"]} | ${["ཟླ་༡", "ཟླ་༢", "ཟླ་༣", "ཟླ་༤", "ཟླ་༥", "ཟླ་༦", "ཟླ་༧", "ཟླ་༨", "ཟླ་༩", "ཟླ་༡༠", "ཟླ་༡༡", "ཟླ་༡༢"]}                                                 | ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]}
    ${MustTestLocales.bnBD} | ${["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"]}                                                              | ${["জানু", "ফেব", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্ট", "অক্টো", "নভেম্বর", "ডিসে"]}                                              | ${["জা", "ফে", "মা", "এ", "মে", "জুন", "জু", "আ", "সে", "অ", "ন", "ডি"]}
    ${MustTestLocales.msMY} | ${["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"]}                                                  | ${["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"]}                                                    | ${["J", "F", "M", "A", "M", "J", "J", "O", "S", "O", "N", "D"]}
    ${MustTestLocales.idID} | ${["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]}                                             | ${["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]}                                                    | ${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]}
    ${MustTestLocales.guIN} | ${["જાન્યુઆરી", "ફેબ્રુઆરી", "માર્ચ", "એપ્રિલ", "મે", "જૂન", "જુલાઈ", "ઑગસ્ટ", "સપ્ટેમ્બર", "ઑક્ટોબર", "નવેમ્બર", "ડિસેમ્બર"]}                                                                | ${["જાન્યુ", "ફેબ્રુ", "માર્ચ", "એપ્રિલ", "મે", "જૂન", "જુલાઈ", "ઑગસ્ટ", "સપ્ટે", "ઑક્ટો", "નવે", "ડિસે"]}                                                 | ${["જા", "ફે", "મા", "એ", "મે", "જૂ", "જુ", "ઑ", "સ", "ઑ", "ન", "ડિ"]}
  `(
    "returns 12 Gregorian month names (long/short/narrow) for $locale",
    ({ locale, long, short, narrow }) => {
      expect(getLocaleMonthNames(locale)).toEqual(long);
      expect(getLocaleMonthNames(locale, "long")).toEqual(long);
      expect(getLocaleMonthNames(locale, "short")).toEqual(short);
      expect(getLocaleMonthNames(locale, "narrow")).toEqual(narrow);
    },
  );

  // ICU 76, which WebKit ships, spells October अक्तूबर; CLDR 48 spells it अक्टूबर.
  it("returns 12 Gregorian month names (long/short/narrow) for hi-IN", () => {
    const names = (october: string, octoberShort: string) => ({
      long: [
        "जनवरी",
        "फ़रवरी",
        "मार्च",
        "अप्रैल",
        "मई",
        "जून",
        "जुलाई",
        "अगस्त",
        "सितंबर",
        october,
        "नवंबर",
        "दिसंबर",
      ],
      short: [
        "जन॰",
        "फ़र॰",
        "मार्च",
        "अप्रैल",
        "मई",
        "जून",
        "जुल॰",
        "अग॰",
        "सित॰",
        octoberShort,
        "नव॰",
        "दिस॰",
      ],
      narrow: ["ज", "फ़", "मा", "अ", "म", "जू", "जु", "अ", "सि", "अ", "न", "दि"],
    });
    const result = {
      long: getLocaleMonthNames(MustTestLocales.hiIN, "long"),
      short: getLocaleMonthNames(MustTestLocales.hiIN, "short"),
      narrow: getLocaleMonthNames(MustTestLocales.hiIN, "narrow"),
    };
    expect([names("अक्टूबर", "अक्टू॰"), names("अक्तूबर", "अक्तू॰")]).toContainEqual(
      result,
    );
  });

  // No narrow row: CLDR's stand-alone narrow February for Nepali is a slip
  // (फेेब, where the format form is फेब).
  it("returns 12 Gregorian month names (long/short) for ne-NP", () => {
    const names = [
      "जनवरी",
      "फेब्रुअरी",
      "मार्च",
      "अप्रिल",
      "मे",
      "जुन",
      "जुलाई",
      "अगस्ट",
      "सेप्टेम्बर",
      "अक्टोबर",
      "नोभेम्बर",
      "डिसेम्बर",
    ];
    expect(getLocaleMonthNames(MustTestLocales.neNP, "long")).toEqual(names);
    expect(getLocaleMonthNames(MustTestLocales.neNP, "short")).toEqual(names);
  });

  it("returns 12 Gregorian month names (long/short/narrow) for pa-IN", () => {
    expect(getLocaleMonthNames(MustTestLocales.paIN, "long")).toEqual([
      "ਜਨਵਰੀ",
      "ਫ਼ਰਵਰੀ",
      "ਮਾਰਚ",
      "ਅਪ੍ਰੈਲ",
      "ਮਈ",
      "ਜੂਨ",
      "ਜੁਲਾਈ",
      "ਅਗਸਤ",
      "ਸਤੰਬਰ",
      "ਅਕਤੂਬਰ",
      "ਨਵੰਬਰ",
      "ਦਸੰਬਰ",
    ]);
    expect(getLocaleMonthNames(MustTestLocales.paIN, "short")).toEqual([
      "ਜਨ",
      "ਫ਼ਰ",
      "ਮਾਰਚ",
      "ਅਪ੍ਰੈ",
      "ਮਈ",
      "ਜੂਨ",
      "ਜੁਲਾ",
      "ਅਗ",
      "ਸਤੰ",
      "ਅਕਤੂ",
      "ਨਵੰ",
      "ਦਸੰ",
    ]);
    expect(getLocaleMonthNames(MustTestLocales.paIN, "narrow")).toEqual([
      "ਜ",
      "ਫ਼",
      "ਮਾ",
      "ਅ",
      "ਮ",
      "ਜੂ",
      "ਜੁ",
      "ਅ",
      "ਸ",
      "ਅ",
      "ਨ",
      "ਦ",
    ]);
  });

  // CLDR 48 pa-Arab: the long and short names are the same words, and the narrow names are numbers.
  it("returns 12 Gregorian month names (long/short/narrow) for pa-Arab-PK", () => {
    const names = [
      "جنوری",
      "فروری",
      "مارچ",
      "اپریل",
      "مئ",
      "جون",
      "جولائی",
      "اگست",
      "ستمبر",
      "اکتوبر",
      "نومبر",
      "دسمبر",
    ];
    expect(getLocaleMonthNames("pa-Arab-PK", "long")).toEqual(names);
    expect(getLocaleMonthNames("pa-Arab-PK", "short")).toEqual(names);
    expect(getLocaleMonthNames("pa-Arab-PK", "narrow")).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "11",
      "12",
    ]);
  });

  it("returns 12 Gregorian month names (long/short/narrow) for jv-ID", () => {
    expect(getLocaleMonthNames(MustTestLocales.jvID, "long")).toEqual([
      "Januari",
      "Februari",
      "Maret",
      "April",
      "Mei",
      "Juni",
      "Juli",
      "Agustus",
      "September",
      "Oktober",
      "November",
      "Desember",
    ]);
    expect(getLocaleMonthNames(MustTestLocales.jvID, "short")).toEqual([
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agt",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ]);
    expect(getLocaleMonthNames(MustTestLocales.jvID, "narrow")).toEqual([
      "J",
      "F",
      "M",
      "A",
      "M",
      "J",
      "J",
      "A",
      "S",
      "O",
      "N",
      "D",
    ]);
  });

  it("returns long names when style is omitted for fr-FR", () => {
    expect(getLocaleMonthNames(MustTestLocales.frFR)).toEqual([
      "janvier",
      "février",
      "mars",
      "avril",
      "mai",
      "juin",
      "juillet",
      "août",
      "septembre",
      "octobre",
      "novembre",
      "décembre",
    ]);
  });

  it("returns an empty array for invalid locales", () => {
    expect(getLocaleMonthNames("")).toEqual([]);
    expect(getLocaleMonthNames("!!!")).toEqual([]);
    expect(getLocaleMonthNames(123 as unknown as string)).toEqual([]);
    expect(getLocaleMonthNames(undefined as unknown as string)).toEqual([]);
  });

  it("always returns exactly 12 names", () => {
    for (const locale of Object.values(MustTestLocales)) {
      expect(getLocaleMonthNames(locale)).toHaveLength(12);
    }
  });

  // A well-formed tag with no locale data is not invalid input: ECMA-402 `ResolveLocale` falls
  // back to the host's default locale instead of throwing, so the sentinel would be wrong here.
  // Only the length is asserted, because the labels depend on the host locale.
  it("falls back for a well-formed tag with no locale data instead of returning []", () => {
    expect(getLocaleMonthNames("not-a-locale")).toHaveLength(12);
  });

  // `tlh` (Klingon) has no locale data in any engine. ECMA-402 `ResolveLocale` drops the keywords of
  // such a tag with its language, so `formatDate` prints the default locale's Gregorian text.
  it.each`
    tag
    ${"tlh-u-ca-japanese"}
    ${"tlh-u-ca-hebrew"}
    ${"tlh-u-ca-iso8601"}
  `("lists the names $tag falls back to", ({ tag }) => {
    expect(getLocaleMonthNames(tag)).toHaveLength(12);
    expect(getLocaleMonthNames(tag)).toEqual(getLocaleMonthNames("tlh"));
  });

  it("returns [] for a calendar outside CalendarSystem in a tag with no locale data", () => {
    expect(getLocaleMonthNames("tlh-u-ca-islamic")).toEqual([]);
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale
  // data is read (en-US weeks start on Sunday, fr-FR on Monday, ar-EG weekends are Friday and
  // Saturday: Intl.Locale#getWeekInfo), and a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${[]}
    ${[42]}                                         | ${[]}
  `("returns $expected for locale list $locale", ({ locale, expected }) => {
    expect(getLocaleMonthNames(locale)).toEqual(expected);
  });
});

// The month names the host prints beside no other field, walking ISO dates from a calendar's new
// year in steps shorter than a month.
function hostMonthNames(locale: string, from: string): string[] {
  const formatter = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
  });
  const start = Temporal.Instant.from(`${from}T12:00:00Z`).epochMilliseconds;
  const names = Array.from({ length: 36 }, (_, step) =>
    formatter.format(start + step * 10 * 86_400_000),
  );
  return [...new Set(names)];
}

const HEBREW =
  "Tishri Heshvan Kislev Tevet Shevat Adar Nisan Iyar Sivan Tamuz Av Elul".split(
    " ",
  );
const COPTIC =
  "Tout Baba Hator Kiahk Toba Amshir Baramhat Baramouda Bashans Paona Epep Mesra Nasie".split(
    " ",
  );
const CHINESE = [
  "First",
  "Second",
  "Third",
  "Fourth",
  "Fifth",
  "Sixth",
  "Seventh",
  "Eighth",
  "Ninth",
  "Tenth",
  "Eleventh",
  "Twelfth",
].map((ordinal) => `${ordinal} Month`);
const ENGLISH =
  "January February March April May June July August September October November December".split(
    " ",
  );

describe("getLocaleMonthNames with a -u-ca- calendar", () => {
  it.each`
    locale                      | expected
    ${"en-u-ca-hebrew"}         | ${HEBREW}
    ${"en-u-ca-coptic"}         | ${COPTIC}
    ${"en-u-ca-chinese"}        | ${CHINESE}
    ${"en-u-ca-dangi"}          | ${CHINESE}
    ${"en-u-ca-gregory"}        | ${ENGLISH}
    ${"en-u-ca-iso8601"}        | ${ENGLISH}
    ${"en-u-ca"}                | ${ENGLISH}
    ${["en-u-ca-hebrew", "en"]} | ${HEBREW}
    ${["zz", "en-u-ca-coptic"]} | ${COPTIC}
    ${"en-u-ca-foo"}            | ${[]}
    ${"en-u-ca-islamic"}        | ${[]}
    ${"en-u-ca-islamic-rgsa"}   | ${[]}
    ${"en-u-ca-gregorian"}      | ${[]}
  `("reads the calendar of $locale", ({ locale, expected }) => {
    expect(getLocaleMonthNames(locale)).toEqual(expected);
  });

  // These locales write a month name another way in the ISO calendar's patterns than in the
  // Gregorian ones: `bg` short "03" and "март".
  it.each`
    locale               | style
    ${"bg-u-ca-iso8601"} | ${"short"}
    ${"lt-u-ca-iso8601"} | ${"short"}
    ${"lt-u-ca-iso8601"} | ${"narrow"}
    ${"ja-u-ca-iso8601"} | ${"narrow"}
    ${"el-u-ca-iso8601"} | ${"long"}
    ${"dz-u-ca-iso8601"} | ${"long"}
    ${"bg-u-ca-gregory"} | ${"short"}
  `(
    "lists the $style names of $locale as formatDate prints them",
    ({ locale, style }) => {
      expect(getLocaleMonthNames(locale, style)).toEqual(
        Array.from({ length: 12 }, (_, month) =>
          formatDate(`2024-${String(month + 1).padStart(2, "0")}-15`, locale, {
            month: style,
          }),
        ),
      );
    },
  );

  it("writes bg short ISO months as names", () => {
    expect(getLocaleMonthNames("bg-u-ca-iso8601", "short")[2]).toBe("март");
  });

  it("keeps the month suffix of ja-JP-u-ca-japanese", () => {
    expect(getLocaleMonthNames("ja-JP-u-ca-japanese")).toEqual(
      Array.from({ length: 12 }, (_, month) => `${month + 1}月`),
    );
  });

  // `dz` writes a prefix outside the `month` part; Japanese months are the Gregorian months.
  it("writes dz-u-ca-japanese months as the dz Gregorian list does", () => {
    expect(getLocaleMonthNames("dz-u-ca-japanese")).toEqual(
      getLocaleMonthNames("dz"),
    );
  });

  // `first` and `last` pin the calendar; the rest is the host's own text.
  it.each`
    locale                  | newYear         | first        | last
    ${"fa-IR-u-ca-persian"} | ${"2024-03-21"} | ${"فروردین"} | ${"اسفند"}
    ${"hi-IN-u-ca-indian"}  | ${"2024-03-22"} | ${"चैत्र"}     | ${"फाल्गुन"}
  `(
    "returns the host's names of $locale from $first to $last",
    ({ locale, newYear, first, last }) => {
      const names = getLocaleMonthNames(locale);
      expect(names).toEqual(hostMonthNames(locale, newYear));
      expect(names[0]).toBe(first);
      expect(names[11]).toBe(last);
    },
  );

  it.each`
    locale                  | first       | last
    ${MustTestLocales.faIR} | ${"ژانویه"} | ${"دسامبر"}
    ${MustTestLocales.hiIN} | ${"जनवरी"}  | ${"दिसंबर"}
  `(
    "stays Gregorian for $locale, which names no calendar",
    ({ locale, first, last }) => {
      const names = getLocaleMonthNames(locale);
      expect(names).toHaveLength(12);
      expect(names[0]).toBe(first);
      expect(names[11]).toBe(last);
    },
  );

  it.each`
    calendar                                 | length
    ${MustTestCalendars.iso8601}             | ${12}
    ${MustTestCalendars.gregory}             | ${12}
    ${MustTestCalendars.hebrew}              | ${12}
    ${MustTestCalendars["islamic-civil"]}    | ${12}
    ${MustTestCalendars["islamic-tbla"]}     | ${12}
    ${MustTestCalendars["islamic-umalqura"]} | ${12}
    ${MustTestCalendars.japanese}            | ${12}
    ${MustTestCalendars.buddhist}            | ${12}
    ${MustTestCalendars.roc}                 | ${12}
    ${MustTestCalendars.persian}             | ${12}
    ${MustTestCalendars.indian}              | ${12}
    ${MustTestCalendars.ethiopic}            | ${13}
    ${MustTestCalendars.ethioaa}             | ${13}
    ${MustTestCalendars.coptic}              | ${13}
    ${MustTestCalendars.chinese}             | ${12}
    ${MustTestCalendars.dangi}               | ${12}
  `(
    "returns $length non-empty month names for $calendar",
    ({ calendar, length }) => {
      const locale = `en-u-ca-${calendar}`;
      for (const style of ["long", "short", "narrow"] as const) {
        const names = getLocaleMonthNames(locale, style);
        expect(names).toHaveLength(length);
        expect(names).not.toContain("");
      }
      expect(new Set(getLocaleMonthNames(locale, "long")).size).toBe(length);
    },
  );

  it("returns an empty array for an unknown style with a named calendar", () => {
    expect(getLocaleMonthNames("en-u-ca-hebrew", "wide" as never)).toEqual([]);
  });
});
