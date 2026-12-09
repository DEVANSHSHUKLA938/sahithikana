export type SupportedLang = "en" | "hi" | "mr" | "bn" | "ta" | "te" | "kn";

export interface LangPack {
  loginJoin: string;
  exploreRooms: string;
  homeTiffin: string;
  expenseCalc: string;
  sabootVault: string;
  agreementAi: string;
  speakToFill: string;
  searchPlaceholder: string;
}

export const LANG_PACKS: Record<SupportedLang, LangPack> = {
  en: {
    loginJoin: "Login / Join",
    exploreRooms: "Explore Rooms",
    homeTiffin: "Home Tiffin",
    expenseCalc: "Expense Calculator",
    sabootVault: "Saboot Vault",
    agreementAi: "Agreement AI",
    speakToFill: "Speak to Fill",
    searchPlaceholder: "Search by City or Locality (e.g., Prayagraj, Sonbhadra, Varanasi)",
  },
  hi: {
    loginJoin: "लॉगिन / जुड़ें",
    exploreRooms: "कमरे देखें",
    homeTiffin: "होम टिफ़िन",
    expenseCalc: "खर्च कैलकुलेटर",
    sabootVault: "सबूत वॉल्ट",
    agreementAi: "एग्रीमेंट AI",
    speakToFill: "बोलकर भरें",
    searchPlaceholder: "शहर या इलाका खोजें (जैसे प्रयागराज, सोनभद्र, वाराणसी)",
  },
  mr: {
    loginJoin: "लॉगिन / सामील व्हा",
    exploreRooms: "खोल्या पहा",
    homeTiffin: "घरगुती टिफिन",
    expenseCalc: "खर्च कॅल्क्युलेटर",
    sabootVault: "सबूत व्हॉल्ट",
    agreementAi: "करार AI",
    speakToFill: "बोलून भरा",
    searchPlaceholder: "शहर किंवा परिसर शोधा (उदा. पुणे, मुंबई, नागपूर)",
  },
  bn: {
    loginJoin: "লগইন / যোগ দিন",
    exploreRooms: "রুম দেখুন",
    homeTiffin: "হোম টিফিন",
    expenseCalc: "খরচ ক্যালকুলেটর",
    sabootVault: "সাবুত ভল্ট",
    agreementAi: "চুক্তি AI",
    speakToFill: "বলে পূরণ করুন",
    searchPlaceholder: "শহর বা এলাকা খুঁজুন (যেমন কলকাতা, শিলিগুড়ি)",
  },
  ta: {
    loginJoin: "உள்நுழை / சேரவும்",
    exploreRooms: "அறைகளைப் பார்க்க",
    homeTiffin: "வீட்டு டிஃபின்",
    expenseCalc: "செலவு கணிப்பான்",
    sabootVault: "சான்று பெட்டகம்",
    agreementAi: "ஒப்பந்த AI",
    speakToFill: "பேசி நிரப்பவும்",
    searchPlaceholder: "நகரம் அல்லது பகுதியைத் தேடுங்கள் (எ.கா. சென்னை, கோவை)",
  },
  te: {
    loginJoin: "లాగిన్ / చేరండి",
    exploreRooms: "గదులు చూడండి",
    homeTiffin: "హోమ్ టిఫిన్",
    expenseCalc: "ఖర్చు కాలిక్యులేటర్",
    sabootVault: "సాక్ష్య వాల్ట్",
    agreementAi: "ఒప్పంద AI",
    speakToFill: "మాట్లాడి నింపండి",
    searchPlaceholder: "నగరం లేదా ప్రాంతం వెతకండి (ఉదా. హైదరాబాద్, విజయవాడ)",
  },
  kn: {
    loginJoin: "ಲಾಗಿನ್ / ಸೇರಿ",
    exploreRooms: "ಕೊಠಡಿಗಳನ್ನು ನೋಡಿ",
    homeTiffin: "ಮನೆ ಟಿಫಿನ್",
    expenseCalc: "ಖರ್ಚು ಕ್ಯಾಲ್ಕುಲೇಟರ್",
    sabootVault: "ಸಾಕ್ಷ್ಯ ವಾಲ್ಟ್",
    agreementAi: "ಒಪ್ಪಂದ AI",
    speakToFill: "ಮಾತನಾಡಿ ಭರ್ತಿ ಮಾಡಿ",
    searchPlaceholder: "ನಗರ ಅಥವಾ ಪ್ರದೇಶ ಹುಡುಕಿ (ಉದಾ. ಬೆಂಗಳೂರು, ಮೈಸೂರು)",
  },
};
