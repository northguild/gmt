import { MustTestLocales } from "../../test";
import { getLocaleWeekdayNames } from "./getLocaleWeekdayNames";
import { runtimeWeekInfo } from "../../test/runtimeWeekInfo";

describe("getLocaleWeekdayNames", () => {
  it.each`
    locale                  | long                                                                                                    | short                                                                          | narrow
    ${MustTestLocales.enUS} | ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]}                       | ${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}                           | ${["S", "M", "T", "W", "T", "F", "S"]}
    ${MustTestLocales.enGB} | ${["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]}                       | ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}                           | ${["M", "T", "W", "T", "F", "S", "S"]}
    ${MustTestLocales.deDE} | ${["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"]}                    | ${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]}                                  | ${["M", "D", "M", "D", "F", "S", "S"]}
    ${MustTestLocales.frFR} | ${["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]}                            | ${["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."]}                    | ${["L", "M", "M", "J", "V", "S", "D"]}
    ${MustTestLocales.esES} | ${["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]}                           | ${["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]}                           | ${["L", "M", "X", "J", "V", "S", "D"]}
    ${MustTestLocales.itIT} | ${["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"]}                       | ${["lun", "mar", "mer", "gio", "ven", "sab", "dom"]}                           | ${["L", "M", "M", "G", "V", "S", "D"]}
    ${MustTestLocales.ptPT} | ${["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"]} | ${["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"]}      | ${["D", "S", "T", "Q", "Q", "S", "S"]}
    ${MustTestLocales.svSE} | ${["måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag"]}                              | ${["mån", "tis", "ons", "tors", "fre", "lör", "sön"]}                          | ${["M", "T", "O", "T", "F", "L", "S"]}
    ${MustTestLocales.zhCN} | ${["星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"]}                               | ${["周一", "周二", "周三", "周四", "周五", "周六", "周日"]}                    | ${["一", "二", "三", "四", "五", "六", "日"]}
    ${MustTestLocales.zhTW} | ${["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"]}                               | ${["週日", "週一", "週二", "週三", "週四", "週五", "週六"]}                    | ${["日", "一", "二", "三", "四", "五", "六"]}
    ${MustTestLocales.jaJP} | ${["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"]}                               | ${["日", "月", "火", "水", "木", "金", "土"]}                                  | ${["日", "月", "火", "水", "木", "金", "土"]}
    ${MustTestLocales.koKR} | ${["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"]}                               | ${["일", "월", "화", "수", "목", "금", "토"]}                                  | ${["일", "월", "화", "수", "목", "금", "토"]}
    ${MustTestLocales.arSA} | ${["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]}                                | ${["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]}       | ${["ح", "ن", "ث", "ر", "خ", "ج", "س"]}
    ${MustTestLocales.heIL} | ${["יום ראשון", "יום שני", "יום שלישי", "יום רביעי", "יום חמישי", "יום שישי", "יום שבת"]}               | ${["יום א׳", "יום ב׳", "יום ג׳", "יום ד׳", "יום ה׳", "יום ו׳", "שבת"]}         | ${["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"]}
    ${MustTestLocales.ruRU} | ${["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"]}                  | ${["пн", "вт", "ср", "чт", "пт", "сб", "вс"]}                                  | ${["П", "В", "С", "Ч", "П", "С", "В"]}
    ${MustTestLocales.trTR} | ${["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"]}                          | ${["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"]}                           | ${["P", "S", "Ç", "P", "C", "C", "P"]}
    ${MustTestLocales.faIR} | ${["شنبه", "یکشنبه", "دوشنبه", "سه\u200cشنبه", "چهارشنبه", "پنجشنبه", "جمعه"]}                          | ${["شنبه", "یکشنبه", "دوشنبه", "سه\u200cشنبه", "چهارشنبه", "پنجشنبه", "جمعه"]} | ${["ش", "ی", "د", "س", "چ", "پ", "ج"]}
    ${MustTestLocales.thTH} | ${["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"]}                              | ${["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัส", "ศุกร์", "เสาร์"]}                     | ${["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"]}
    ${MustTestLocales.arEG} | ${["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"]}                                | ${["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"]}       | ${["س", "ح", "ن", "ث", "ر", "خ", "ج"]}
    ${MustTestLocales.fiFI} | ${["maanantai", "tiistai", "keskiviikko", "torstai", "perjantai", "lauantai", "sunnuntai"]}             | ${["ma", "ti", "ke", "to", "pe", "la", "su"]}                                  | ${["M", "T", "K", "T", "P", "L", "S"]}
    ${MustTestLocales.ptBR} | ${["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"]} | ${["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."]}                    | ${["D", "S", "T", "Q", "Q", "S", "S"]}
    ${MustTestLocales.hyAM} | ${["երկուշաբթի", "երեքշաբթի", "չորեքշաբթի", "հինգշաբթի", "ուրբաթ", "շաբաթ", "կիրակի"]}                  | ${["երկ", "երք", "չրք", "հնգ", "ուր", "շբթ", "կիր"]}                           | ${["Ե", "Ե", "Չ", "Հ", "Ո", "Շ", "Կ"]}
    ${MustTestLocales.viVN} | ${["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"]}                         | ${["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "CN"]}                | ${["T2", "T3", "T4", "T5", "T6", "T7", "CN"]}
    ${MustTestLocales.myMM} | ${["တနင်္ဂနွေ", "တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ"]}                                    | ${["တနင်္ဂနွေ", "တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ"]}           | ${["တ", "တ", "အ", "ဗ", "က", "သ", "စ"]}
    ${MustTestLocales.loLA} | ${["ວັນອາທິດ", "ວັນຈັນ", "ວັນອັງຄານ", "ວັນພຸດ", "ວັນພະຫັດ", "ວັນສຸກ", "ວັນເສົາ"]}                                     | ${["ອາທິດ", "ຈັນ", "ອັງຄານ", "ພຸດ", "ພະຫັດ", "ສຸກ", "ເສົາ"]}                          | ${["ອາ", "ຈ", "ອ", "ພ", "ພຫ", "ສຸ", "ສ"]}
    ${MustTestLocales.kmKH} | ${["អាទិត្យ", "ចន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"]}                                                | ${["អាទិត្យ", "ចន្ទ", "អង្គារ", "ពុធ", "ព្រហ", "សុក្រ", "សៅរ៍"]}                          | ${["អ", "ច", "អ", "ព", "ព", "ស", "ស"]}
    ${MustTestLocales.boCN} | ${["གཟའ་ཟླ་བ་", "གཟའ་མིག་དམར་", "གཟའ་ལྷག་པ་", "གཟའ་ཕུར་བུ་", "གཟའ་པ་སངས་", "གཟའ་སྤེན་པ་", "གཟའ་ཉི་མ་"]}         | ${["ཟླ་བ་", "མིག་དམར་", "ལྷག་པ་", "ཕུར་བུ་", "པ་སངས་", "སྤེན་པ་", "ཉི་མ་"]}            | ${["ཟླ", "མིག", "ལྷག", "ཕུར", "སངས", "སྤེན", "ཉི"]}
    ${MustTestLocales.boIN} | ${["གཟའ་ཉི་མ་", "གཟའ་ཟླ་བ་", "གཟའ་མིག་དམར་", "གཟའ་ལྷག་པ་", "གཟའ་ཕུར་བུ་", "གཟའ་པ་སངས་", "གཟའ་སྤེན་པ་"]}         | ${["ཉི་མ་", "ཟླ་བ་", "མིག་དམར་", "ལྷག་པ་", "ཕུར་བུ་", "པ་སངས་", "སྤེན་པ་"]}            | ${["ཉི", "ཟླ", "མིག", "ལྷག", "ཕུར", "སངས", "སྤེན"]}
    ${MustTestLocales.bnBD} | ${["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"]}                                   | ${["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহস্পতি", "শুক্র", "শনি"]}                        | ${["র", "সো", "ম", "বু", "বৃ", "শু", "শ"]}
    ${MustTestLocales.msMY} | ${["Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu", "Ahad"]}                                     | ${["Isn", "Sel", "Rab", "Kha", "Jum", "Sab", "Ahd"]}                           | ${["I", "S", "R", "K", "J", "S", "A"]}
    ${MustTestLocales.idID} | ${["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]}                                     | ${["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]}                           | ${["M", "S", "S", "R", "K", "J", "S"]}
    ${MustTestLocales.hiIN} | ${["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"]}                                 | ${["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"]}                             | ${["र", "सो", "मं", "बु", "गु", "शु", "श"]}
    ${MustTestLocales.neNP} | ${["आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहिबार", "शुक्रबार", "शनिबार"]}                              | ${["आइत", "सोम", "मङ्गल", "बुध", "बिहि", "शुक्र", "शनि"]}                          | ${["आ", "सो", "म", "बु", "बि", "शु", "श"]}
    ${MustTestLocales.guIN} | ${["રવિવાર", "સોમવાર", "મંગળવાર", "બુધવાર", "ગુરુવાર", "શુક્રવાર", "શનિવાર"]}                                 | ${["રવિ", "સોમ", "મંગળ", "બુધ", "ગુરુ", "શુક્ર", "શનિ"]}                             | ${["ર", "સો", "મં", "બુ", "ગુ", "શુ", "શ"]}
    ${MustTestLocales.paIN} | ${["ਐਤਵਾਰ", "ਸੋਮਵਾਰ", "ਮੰਗਲਵਾਰ", "ਬੁੱਧਵਾਰ", "ਵੀਰਵਾਰ", "ਸ਼ੁੱਕਰਵਾਰ", "ਸ਼ਨੀਵਾਰ"]}                                  | ${["ਐਤ", "ਸੋਮ", "ਮੰਗਲ", "ਬੁੱਧ", "ਵੀਰ", "ਸ਼ੁੱਕਰ", "ਸ਼ਨੀ"]}                              | ${["ਐ", "ਸੋ", "ਮੰ", "ਬੁੱ", "ਵੀ", "ਸ਼ੁੱ", "ਸ਼"]}
    ${MustTestLocales.jvID} | ${["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]}                                       | ${["Ahad", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]}                          | ${["A", "S", "S", "R", "K", "J", "S"]}
  `(
    "returns 7 weekday names (long/short/narrow) for $locale in locale-first-day order",
    ({ locale, long, short, narrow }) => {
      expect(getLocaleWeekdayNames(locale)).toEqual(long);
      expect(getLocaleWeekdayNames(locale, "long")).toEqual(long);
      expect(getLocaleWeekdayNames(locale, "short")).toEqual(short);
      expect(getLocaleWeekdayNames(locale, "narrow")).toEqual(narrow);
    },
  );

  // CLDR 48 pa-Arab: the long and short names are the same words. It has no narrow names of its own.
  it("returns 7 weekday names (long/short) for pa-Arab-PK, Sunday first", () => {
    const names = ["اتوار", "پیر", "منگل", "بُدھ", "جمعرات", "جمعہ", "ہفتہ"];
    expect(getLocaleWeekdayNames("pa-Arab-PK", "long")).toEqual(names);
    expect(getLocaleWeekdayNames("pa-Arab-PK", "short")).toEqual(names);
  });

  // is-IS's `weekInfo.firstDay` itself is CLDR-version-dependent (see
  // getLocaleFirstDayOfWeek.test.ts), so the expected rotation of names
  // is derived from the runtime's own firstDay rather than hardcoded,
  // mirroring getWeeksInMonth.test.ts's is-IS handling.
  it("returns 7 weekday names for is-IS, rotated to whichever day the runtime's CLDR data calls first", () => {
    const mondayFirstLong = [
      "mánudagur",
      "þriðjudagur",
      "miðvikudagur",
      "fimmtudagur",
      "föstudagur",
      "laugardagur",
      "sunnudagur",
    ];
    const mondayFirstShort = [
      "mán.",
      "þri.",
      "mið.",
      "fim.",
      "fös.",
      "lau.",
      "sun.",
    ];
    const mondayFirstNarrow = ["M", "Þ", "M", "F", "F", "L", "S"];

    const firstDay = runtimeWeekInfo(MustTestLocales.isIS).firstDay;
    const rotate = <T>(names: T[]) =>
      firstDay === 1 ? names : [names[6], ...names.slice(0, 6)];

    expect(getLocaleWeekdayNames(MustTestLocales.isIS)).toEqual(
      rotate(mondayFirstLong),
    );
    expect(getLocaleWeekdayNames(MustTestLocales.isIS, "short")).toEqual(
      rotate(mondayFirstShort),
    );
    expect(getLocaleWeekdayNames(MustTestLocales.isIS, "narrow")).toEqual(
      rotate(mondayFirstNarrow),
    );
  });

  it("starts with the locale's first day of the week", () => {
    expect(getLocaleWeekdayNames(MustTestLocales.enUS)[0]).toBe("Sunday");
    expect(getLocaleWeekdayNames(MustTestLocales.frFR)[0]).toBe("lundi");
    expect(getLocaleWeekdayNames(MustTestLocales.arSA)[0]).toBe("الأحد");
  });

  it("returns an empty array for invalid locales", () => {
    expect(getLocaleWeekdayNames("")).toEqual([]);
    expect(getLocaleWeekdayNames("!!!")).toEqual([]);
    expect(getLocaleWeekdayNames(123 as unknown as string)).toEqual([]);
  });

  it("always returns exactly 7 names that are a permutation of the locale's ISO weekday set", () => {
    for (const locale of Object.values(MustTestLocales)) {
      const names = getLocaleWeekdayNames(locale);
      expect(names).toHaveLength(7);
      const iso = getLocaleWeekdayNames(locale, "long");
      expect(new Set(names)).toEqual(new Set(iso));
    }
  });

  // A well-formed tag with no locale data is not invalid input: ECMA-402 `ResolveLocale` falls
  // back to the host's default locale instead of throwing, so the sentinel would be wrong here.
  // Only the length is asserted, because the labels depend on the host locale.
  it("falls back for a well-formed tag with no locale data instead of returning []", () => {
    expect(getLocaleWeekdayNames("not-a-locale")).toHaveLength(7);
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale
  // data is read (en-US weeks start on Sunday, fr-FR on Monday, ar-EG weekends are Friday and
  // Saturday: Intl.Locale#getWeekInfo), and a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${[]}
    ${[42]}                                         | ${[]}
  `("returns $expected for locale list $locale", ({ locale, expected }) => {
    expect(getLocaleWeekdayNames(locale)).toEqual(expected);
  });
});
