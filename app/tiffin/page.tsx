"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  ShieldCheck,
  Lock,
  AlertTriangle,
  PlusCircle,
  MapPin,
  CreditCard,
} from "lucide-react";
import PaymentCheckoutModal, {
  CheckoutPlanId,
} from "@/components/PaymentCheckoutModal";
import { useLang } from "@/components/LangContext";

type SupportedLang = "en" | "hi" | "mr" | "bn" | "ta" | "te" | "kn";
type UserRole = "tenant" | "owner" | "tiffin";
type VerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected_broker";

interface SessionUser {
  name?: string;
  phone?: string;
  role?: UserRole | string;
  verificationStatus?: VerificationStatus | string;
  businessOrKitchenName?: string;
  serviceArea?: string;
}

interface TiffinItem {
  id: string;
  kitchenName: string;
  ownerName: string;
  city: string;
  locality: string;
  mealType: string;
  monthlyPriceInr: number;
  trialPriceInr: number;
  isVerified: boolean;
}

interface TiffinCopy {
  badge: string;
  accountRole: string;
  signIn: string;
  home: string;
  title: string;
  subtitle: string;
  defaultCreatedMsg: string;
  errCreate: string;
  errNetwork: string;
  errSignInTrial: string;
  lockedTitle: string;
  rejectedDesc: string;
  pendingDesc: string;
  reviewKitchen: string;
  addPlanTitle: string;
  verifiedPartner: string;
  kitchenName: string;
  city: string;
  locality: string;
  mealPlan: string;
  trialPrice: string;
  monthlyPrice: string;
  savingPlan: string;
  submitListing: string;
  activeKitchens: string;
  filterPlaceholder: string;
  filterBtn: string;
  loadingKitchens: string;
  noKitchens: string;
  verified: string;
  trialSuffix: string;
  monthSuffix: string;
  bookTrial: string;
  trialBookedPrefix: string;
  trialPlanLabelPrefix: string;
}

const TIFFIN_COPY: Record<SupportedLang, TiffinCopy> = {
  en: {
    badge: "Home & Mess Tiffins • Anti-Broker Gated",
    accountRole: "Account / Role",
    signIn: "Sign In",
    home: "Home",
    title: "Daily ghar ka khana with trial meals first.",
    subtitle:
      "Tenants can start with a 3-day trial before committing to a monthly dabba. Tiffin providers must pass anti-broker and kitchen checks to publish.",
    defaultCreatedMsg: "Tiffin listing created with default unverified status.",
    errCreate: "Could not create tiffin listing.",
    errNetwork: "Network error while creating tiffin listing.",
    errSignInTrial: "Sign in as a Tenant first to book a tiffin trial.",
    lockedTitle: "Tiffin Console Locked",
    rejectedDesc:
      "This account was flagged under anti-broker review and cannot post tiffin listings.",
    pendingDesc:
      "Your kitchen profile is currently pending verification. Once verified, you can publish tiffin plans here.",
    reviewKitchen: "Review Kitchen Details",
    addPlanTitle: "Add Tiffin Plan (Verified Kitchen)",
    verifiedPartner: "Verified Partner",
    kitchenName: "Kitchen Name *",
    city: "City *",
    locality: "Locality / Area *",
    mealPlan: "Meal Plan *",
    trialPrice: "3-Day Trial Price (₹)",
    monthlyPrice: "Monthly Price (₹)",
    savingPlan: "Saving Plan...",
    submitListing: "Submit Tiffin Listing",
    activeKitchens: "Active Tiffin Kitchens",
    filterPlaceholder: "Filter by city or area...",
    filterBtn: "Filter",
    loadingKitchens: "Loading kitchens...",
    noKitchens: "No kitchens found for this filter.",
    verified: "Verified",
    trialSuffix: "3-day trial",
    monthSuffix: "/mo",
    bookTrial: "Book Trial",
    trialBookedPrefix: "Trial booked for",
    trialPlanLabelPrefix: "3-Day Trial •",
  },
  hi: {
    badge: "होम और मेस टिफिन • एंटी-ब्रोकर सत्यापित",
    accountRole: "खाता / रोल",
    signIn: "लॉगिन",
    home: "होम",
    title: "पहले ट्रायल मील, फिर रोज़ाना घर का खाना।",
    subtitle:
      "किरायेदार मासिक प्लान से पहले 3-दिन का ट्रायल ले सकते हैं। टिफिन पार्टनर्स को एंटी-ब्रोकर और किचन जांच पास करनी होती है।",
    defaultCreatedMsg: "टिफिन लिस्टिंग डिफ़ॉल्ट अनवेरिफाइड स्टेटस के साथ बन गई है।",
    errCreate: "टिफिन लिस्टिंग नहीं बन सकी।",
    errNetwork: "टिफिन लिस्टिंग बनाते समय नेटवर्क त्रुटि हुई।",
    errSignInTrial: "टिफिन ट्रायल बुक करने के लिए पहले किरायेदार के रूप में लॉगिन करें।",
    lockedTitle: "टिफिन कंसोल लॉक है",
    rejectedDesc:
      "एंटी-ब्रोकर समीक्षा में यह खाता फ्लैग हुआ है और टिफिन पोस्ट नहीं कर सकता।",
    pendingDesc:
      "आपकी किचन प्रोफाइल सत्यापन के लिए लंबित है। सत्यापन के बाद प्लान पोस्ट हो सकेंगे।",
    reviewKitchen: "किचन विवरण देखें",
    addPlanTitle: "टिफिन प्लान जोड़ें (सत्यापित किचन)",
    verifiedPartner: "सत्यापित पार्टनर",
    kitchenName: "किचन का नाम *",
    city: "शहर *",
    locality: "इलाका / क्षेत्र *",
    mealPlan: "मील प्लान *",
    trialPrice: "3-दिन ट्रायल मूल्य (₹)",
    monthlyPrice: "मासिक मूल्य (₹)",
    savingPlan: "प्लान सहेजा जा रहा है...",
    submitListing: "टिफिन लिस्टिंग सबमिट करें",
    activeKitchens: "सक्रिय टिफिन किचन",
    filterPlaceholder: "शहर या इलाके से फ़िल्टर करें...",
    filterBtn: "फ़िल्टर",
    loadingKitchens: "किचन लोड हो रहे हैं...",
    noKitchens: "इस फ़िल्टर के लिए कोई किचन नहीं मिला।",
    verified: "सत्यापित",
    trialSuffix: "3-दिन ट्रायल",
    monthSuffix: "/माह",
    bookTrial: "ट्रायल बुक करें",
    trialBookedPrefix: "ट्रायल बुक हो गया:",
    trialPlanLabelPrefix: "3-दिन ट्रायल •",
  },
  mr: {
    badge: "होम आणि मेस टिफिन • अँटी-ब्रोकर तपासणी",
    accountRole: "खाते / भूमिका",
    signIn: "लॉगिन",
    home: "मुख्यपृष्ठ",
    title: "आधी ट्रायल जेवण, मग रोज घरगुती डबा.",
    subtitle:
      "भाडेकरू मासिक प्लॅनपूर्वी ३-दिवसांचा ट्रायल घेऊ शकतात.",
    defaultCreatedMsg: "टिफिन लिस्टिंग तयार झाली आहे.",
    errCreate: "टिफिन लिस्टिंग तयार होऊ शकली नाही.",
    errNetwork: "नेटवर्क त्रुटी आली.",
    errSignInTrial: "ट्रायल बुक करण्यासाठी प्रथम भाडेकरू म्हणून लॉगिन करा.",
    lockedTitle: "टिफिन कन्सोल लॉक आहे",
    rejectedDesc: "अँटी-ब्रोकर तपासणीत खाते फ्लॅग झाले आहे.",
    pendingDesc: "किचन प्रोफाइल पडताळणीच्या प्रतीक्षेत आहे.",
    reviewKitchen: "किचन तपशील पहा",
    addPlanTitle: "टिफिन प्लॅन जोडा",
    verifiedPartner: "सत्यापित पार्टनर",
    kitchenName: "किचनचे नाव *",
    city: "शहर *",
    locality: "परिसर *",
    mealPlan: "जेवण प्लॅन *",
    trialPrice: "३-दिवस ट्रायल (₹)",
    monthlyPrice: "मासिक दर (₹)",
    savingPlan: "सेव्ह होत आहे...",
    submitListing: "लिस्टिंग सबमिट करा",
    activeKitchens: "सक्रिय टिफिन किचन",
    filterPlaceholder: "शहर किंवा परिसर...",
    filterBtn: "फिल्टर",
    loadingKitchens: "किचन लोड होत आहेत...",
    noKitchens: "कोणतेही किचन सापडले नाही.",
    verified: "सत्यापित",
    trialSuffix: "३-दिवस ट्रायल",
    monthSuffix: "/महिना",
    bookTrial: "ट्रायल बुक करा",
    trialBookedPrefix: "ट्रायल बुक झाले:",
    trialPlanLabelPrefix: "३-दिवस ट्रायल •",
  },
  bn: {
    badge: "হোম ও মেস টিফিন • অ্যান্টি-ব্রোকার যাচাই",
    accountRole: "অ্যাকাউন্ট / রোল",
    signIn: "সাইন ইন",
    home: "হোম",
    title: "আগে ট্রায়াল খাবার, তারপর রোজ ঘরের টিফিন।",
    subtitle:
      "ভাড়াটিয়ারা মাসিক প্ল্যানের আগে ৩-দিনের ট্রায়াল নিতে পারেন।",
    defaultCreatedMsg: "টিফিন লিস্টিং তৈরি হয়েছে।",
    errCreate: "টিফিন লিস্টিং তৈরি করা যায়নি।",
    errNetwork: "নেটওয়ার্ক ত্রুটি হয়েছে।",
    errSignInTrial: "ট্রায়াল বুক করতে আগে ভাড়াটিয়া হিসেবে লগইন করুন।",
    lockedTitle: "টিফিন কনসোল লক করা আছে",
    rejectedDesc: "অ্যান্টি-ব্রোকার যাচাইয়ে অ্যাকাউন্টটি ফ্ল্যাগ হয়েছে।",
    pendingDesc: "কিচেন প্রোফাইল যাচাইয়ের অপেক্ষায় আছে।",
    reviewKitchen: "কিচেনের তথ্য দেখুন",
    addPlanTitle: "টিফিন প্ল্যান যোগ করুন",
    verifiedPartner: "ভেরিফায়েড পার্টনার",
    kitchenName: "কিচেনের নাম *",
    city: "শহর *",
    locality: "এলাকা *",
    mealPlan: "মিল প্ল্যান *",
    trialPrice: "৩-দিনের ট্রায়াল (₹)",
    monthlyPrice: "মাসিক মূল্য (₹)",
    savingPlan: "সেভ হচ্ছে...",
    submitListing: "লিস্টিং জমা দিন",
    activeKitchens: "সক্রিয় টিফিন কিচেন",
    filterPlaceholder: "শহর বা এলাকা দিয়ে খুঁজুন...",
    filterBtn: "ফিল্টার",
    loadingKitchens: "কিচেন লোড হচ্ছে...",
    noKitchens: "কোনো কিচেন পাওয়া যায়নি।",
    verified: "ভেরিফায়েড",
    trialSuffix: "৩-দিনের ট্রায়াল",
    monthSuffix: "/মাস",
    bookTrial: "ট্রায়াল বুক করুন",
    trialBookedPrefix: "ট্রায়াল বুক হয়েছে:",
    trialPlanLabelPrefix: "৩-দিনের ট্রায়াল •",
  },
  ta: {
    badge: "வீட்டு & மெஸ் டிபன் • தரகு தடுப்புச் சரிபார்ப்பு",
    accountRole: "கணக்கு / பங்கு",
    signIn: "உள்நுழைவு",
    home: "முகப்பு",
    title: "முதலில் சோதனை உணவு, பிறகு தினசரி வீட்டு டிபன்.",
    subtitle:
      "மாதாந்திரத் திட்டத்திற்கு முன் 3-நாள் சோதனையைத் தொடங்கலாம்.",
    defaultCreatedMsg: "டிபன் பட்டியல் உருவாக்கப்பட்டது.",
    errCreate: "பட்டியலை உருவாக்க முடியவில்லை.",
    errNetwork: "பிணையப் பிழை.",
    errSignInTrial: "சோதனையை முன்பதிவு செய்ய வாடகைதாரராக உள்நுழையவும்.",
    lockedTitle: "டிபன் பிரிவு பூட்டப்பட்டுள்ளது",
    rejectedDesc: "கணக்கு நிறுத்தப்பட்டுள்ளது.",
    pendingDesc: "சமையலறை சரிபார்ப்பில் உள்ளது.",
    reviewKitchen: "சமையலறை விவரம்",
    addPlanTitle: "டிபன் திட்டம் சேர்க்க",
    verifiedPartner: "சரிபார்க்கப்பட்ட கூட்டாளர்",
    kitchenName: "சமையலறை பெயர் *",
    city: "நகரம் *",
    locality: "பகுதி *",
    mealPlan: "உணவுத் திட்டம் *",
    trialPrice: "3-நாள் சோதனை (₹)",
    monthlyPrice: "மாதக் கட்டணம் (₹)",
    savingPlan: "சேமிக்கிறது...",
    submitListing: "சமர்ப்பிக்கவும்",
    activeKitchens: "செயலில் உள்ள சமையலறைகள்",
    filterPlaceholder: "நகரம் அல்லது பகுதி...",
    filterBtn: "வடிகட்டு",
    loadingKitchens: "ஏற்றுகிறது...",
    noKitchens: "சமையலறைகள் எதுவும் இல்லை.",
    verified: "சரிபார்க்கப்பட்டது",
    trialSuffix: "3-நாள் சோதனை",
    monthSuffix: "/மாதம்",
    bookTrial: "சோதனை முன்பதிவு",
    trialBookedPrefix: "முன்பதிவு முடிந்தது:",
    trialPlanLabelPrefix: "3-நாள் சோதனை •",
  },
  te: {
    badge: "ఇంటి & మెస్ టిఫిన్లు • యాంటీ-బ్రోకర్ తనిఖీ",
    accountRole: "ఖాతా / పాత్ర",
    signIn: "లాగిన్",
    home: "హోమ్",
    title: "ముందు ట్రయల్ భోజనం, తర్వాత రోజువారీ ఇంటి టిఫిన్.",
    subtitle:
      "నెలవారీ ప్లాన్‌కు ముందు 3-రోజుల ట్రయల్ తీసుకోవచ్చు.",
    defaultCreatedMsg: "టిఫిన్ జాబితా రూపొందించబడింది.",
    errCreate: "జాబితా రూపొందించలేకపోయాము.",
    errNetwork: "నెట్‌వర్క్ లోపం.",
    errSignInTrial: "ట్రయల్ బుక్ చేయడానికి అద్దెదారుగా లాగిన్ అవ్వండి.",
    lockedTitle: "టిఫిన్ కన్సోల్ లాక్ చేయబడింది",
    rejectedDesc: "ఖాతా ఫ్లాగ్ చేయబడింది.",
    pendingDesc: "వంటగది ధృవీకరణలో ఉంది.",
    reviewKitchen: "వంటగది వివరాలు",
    addPlanTitle: "టిఫిన్ ప్లాన్ జోడించండి",
    verifiedPartner: "ధృవీకరించబడిన భాగస్వామి",
    kitchenName: "వంటగది పేరు *",
    city: "నగరం *",
    locality: "ప్రాంతం *",
    mealPlan: "మీల్ ప్లాన్ *",
    trialPrice: "3-రోజుల ట్రయల్ (₹)",
    monthlyPrice: "నెలవారీ ధర (₹)",
    savingPlan: "సేవ్ అవుతోంది...",
    submitListing: "సమర్పించండి",
    activeKitchens: "యాక్టివ్ టిఫిన్ వంటగదులు",
    filterPlaceholder: "నగరం లేదా ప్రాంతం...",
    filterBtn: "ఫిల్టర్",
    loadingKitchens: "లోడ్ అవుతోంది...",
    noKitchens: "వంటగదులు దొరకలేదు.",
    verified: "ధృవీకరించబడింది",
    trialSuffix: "3-రోజుల ట్రయల్",
    monthSuffix: "/నెల",
    bookTrial: "ట్రయల్ బుక్ చేయండి",
    trialBookedPrefix: "బుక్ అయింది:",
    trialPlanLabelPrefix: "3-రోజుల ట్రయಲ್ •",
  },
  kn: {
    badge: "ಮನೆ & ಮೆಸ್ ಟಿಫಿನ್ • ಬ್ರೋಕರ್ ತಡೆ ಪರಿಶೀಲನೆ",
    accountRole: "ಖಾತೆ / ಪಾತ್ರ",
    signIn: "ಲಾಗಿನ್",
    home: "ಮುಖಪುಟ",
    title: "ಮೊದಲು ಟ್ರಯಲ್ ಊಟ, ನಂತರ ಪ್ರತಿದಿನ ಮನೆ ಟಿಫಿನ್.",
    subtitle:
      "ಮಾಸಿಕ ಪ್ಲಾನ್‌ಗೆ ಮೊದಲು 3-ದಿನದ ಟ್ರಯಲ್ ಪಡೆಯಬಹುದು.",
    defaultCreatedMsg: "ಟಿಫಿನ್ ಪಟ್ಟಿ ಸಿದ್ಧವಾಗಿದೆ.",
    errCreate: "ಪಟ್ಟಿ ರಚಿಸಲಾಗಲಿಲ್ಲ.",
    errNetwork: "ನೆಟ್‌ವರ್ಕ್ ದೋಷ.",
    errSignInTrial: "ಟ್ರಯಲ್ ಬುಕ್ ಮಾಡಲು ಬಾಡಿಗೆದಾರರಾಗಿ ಲಾಗಿನ್ ಮಾಡಿ.",
    lockedTitle: "ಟಿಫಿನ್ ಕನ್ಸೋಲ್ ಲಾಕ್ ಆಗಿದೆ",
    rejectedDesc: "ಖಾತೆಯನ್ನು ಫ್ಲ್ಯಾಗ್ ಮಾಡಲಾಗಿದೆ.",
    pendingDesc: "ಅಡುಗೆಮನೆ ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ.",
    reviewKitchen: "ವಿವರ ಪರಿಶೀಲಿಸಿ",
    addPlanTitle: "ಟಿಫಿನ್ ಪ್ಲಾನ್ ಸೇರಿಸಿ",
    verifiedPartner: "ದೃಢೀಕೃತ ಪಾಲುದಾರ",
    kitchenName: "ಅಡುಗೆಮನೆ ಹೆಸರು *",
    city: "ನಗರ *",
    locality: "ಪ್ರದೇಶ *",
    mealPlan: "ಊಟದ ಪ್ಲಾನ್ *",
    trialPrice: "3-ದಿನದ ಟ್ರಯಲ್ (₹)",
    monthlyPrice: "ಮಾಸಿಕ ದರ (₹)",
    savingPlan: "ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
    submitListing: "ಸಲ್ಲಿಸಿ",
    activeKitchens: "ಸಕ್ರಿಯ ಟಿಫಿನ್ ಅಡುಗೆಮನೆಗಳು",
    filterPlaceholder: "ನಗರ ಅಥವಾ ಪ್ರದೇಶ...",
    filterBtn: "ಫಿಲ್ಟರ್",
    loadingKitchens: "ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
    noKitchens: "ಅಡುಗೆಮನೆಗಳು ಸಿಕ್ಕಿಲ್ಲ.",
    verified: "ದೃಢೀಕೃತ",
    trialSuffix: "3-ದಿನದ ಟ್ರಯಲ್",
    monthSuffix: "/ತಿಂಗಳು",
    bookTrial: "ಟ್ರಯಲ್ ಬುಕ್ ಮಾಡಿ",
    trialBookedPrefix: "ಬುಕ್ ಆಗಿದೆ:",
    trialPlanLabelPrefix: "3-ದಿನದ ಟ್ರಯಲ್ •",
  },
};

function resolveLang(raw: unknown): SupportedLang {
  if (typeof raw !== "string") return "en";
  const code = raw.trim().toLowerCase().slice(0, 2) as SupportedLang;
  return code in TIFFIN_COPY ? code : "en";
}

export default function TiffinPage() {
  const { lang } = useLang();
  const copy = TIFFIN_COPY[resolveLang(lang)];

  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [tiffins, setTiffins] = useState<TiffinItem[]>([]);
  const [cityFilter, setCityFilter] = useState("");
  const [loadingList, setLoadingList] = useState(true);

  const [kitchenName, setKitchenName] = useState("");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [mealType, setMealType] = useState("Homestyle Veg (Lunch + Dinner)");
  const [monthlyPriceInr, setMonthlyPriceInr] = useState("2499");
  const [trialPriceInr, setTrialPriceInr] = useState("299");

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<{
    id: CheckoutPlanId;
    label: string;
    amount: number;
  }>({
    id: "tiffin_trial_3d",
    label: "3-Day Verified Home-Tiffin Trial",
    amount: 299,
  });

  async function loadTiffins(searchCity = "") {
    setLoadingList(true);
    try {
      const qs = searchCity.trim()
        ? `?city=${encodeURIComponent(searchCity.trim())}`
        : "";
      const res = await fetch(`/api/tiffins${qs}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as { tiffins?: TiffinItem[] };
      setTiffins(Array.isArray(data.tiffins) ? data.tiffins : []);
    } catch {
      setTiffins([]);
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const res = await fetch("/api/auth", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json()) as { user?: SessionUser | null };
        if (active) {
          setUser(data.user && data.user.phone ? data.user : null);
          if (data.user?.businessOrKitchenName) {
            setKitchenName(data.user.businessOrKitchenName);
          }
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthReady(true);
      }

      await loadTiffins();
    }

    void init();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateListing(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setFeedback("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/tiffins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          kitchenName,
          city,
          locality,
          mealType,
          monthlyPriceInr: Number(monthlyPriceInr),
          trialPriceInr: Number(trialPriceInr),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        message?: string;
        tiffin?: TiffinItem;
      };

      if (!res.ok) {
        setErrorMsg(data.error || copy.errCreate);
        setSubmitting(false);
        return;
      }

      setFeedback(data.message || copy.defaultCreatedMsg);
      setCity("");
      setLocality("");
      await loadTiffins(cityFilter);
    } catch {
      setErrorMsg(copy.errNetwork);
    } finally {
      setSubmitting(false);
    }
  }

  function startTrialCheckout(item: TiffinItem) {
    if (!user?.phone) {
      setErrorMsg(copy.errSignInTrial);
      return;
    }
    setCheckoutPlan({
      id: "tiffin_trial_3d",
      label: `${copy.trialPlanLabelPrefix} ${item.kitchenName}`,
      amount: item.trialPriceInr || 299,
    });
    setCheckoutOpen(true);
  }

  const role = (user?.role as UserRole) || "tenant";
  const status =
    (user?.verificationStatus as VerificationStatus) || "pending_verification";
  const isVerifiedTiffin = Boolean(
    user?.phone && role === "tiffin" && status === "verified"
  );

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-stone-950 via-orange-950 to-amber-950 text-white p-6 sm:p-8 shadow-xl border border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-amber-200">
            <UtensilsCrossed className="w-3.5 h-3.5 text-amber-300" />
            {copy.badge}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login?role=tiffin"
              className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold px-3.5 py-2 transition"
            >
              {user?.phone ? copy.accountRole : copy.signIn}
            </Link>
            <Link
              href="/"
              className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold px-3.5 py-2 transition"
            >
              {copy.home}
            </Link>
          </div>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
          {copy.title}
        </h1>
        <p className="text-xs sm:text-sm text-stone-300 max-w-2xl">
          {copy.subtitle}
        </p>
      </section>

      {feedback && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-950">
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-bold text-red-900">
          {errorMsg}
        </div>
      )}

      {authReady && user?.phone && role === "tiffin" && !isVerifiedTiffin && (
        <section className="rounded-3xl border border-amber-300 bg-amber-50 p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
            {status === "rejected_broker" ? (
              <AlertTriangle className="w-4 h-4 text-red-700" />
            ) : (
              <Lock className="w-4 h-4 text-amber-800" />
            )}
            <span>
              {copy.lockedTitle} ({status})
            </span>
          </div>
          <p className="text-xs text-amber-950/90 leading-relaxed">
            {status === "rejected_broker"
              ? copy.rejectedDesc
              : copy.pendingDesc}
          </p>
          <Link
            href="/login?role=tiffin"
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold px-4 py-2"
          >
            {copy.reviewKitchen}
          </Link>
        </section>
      )}

      {isVerifiedTiffin && (
        <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-orange-700" />
              <h2 className="text-lg font-extrabold text-stone-900">
                {copy.addPlanTitle}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
              {copy.verifiedPartner}
            </span>
          </div>

          <form onSubmit={handleCreateListing} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {copy.kitchenName}
                </label>
                <input
                  type="text"
                  required
                  value={kitchenName}
                  onChange={(e) => setKitchenName(e.target.value)}
                  placeholder="Ghar Ki Rasoi"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {copy.city}
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Prayagraj"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {copy.locality}
                </label>
                <input
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="Civil Lines"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {copy.mealPlan}
                </label>
                <input
                  type="text"
                  required
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {copy.trialPrice}
                </label>
                <input
                  type="number"
                  value={trialPriceInr}
                  onChange={(e) => setTrialPriceInr(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {copy.monthlyPrice}
                </label>
                <input
                  type="number"
                  value={monthlyPriceInr}
                  onChange={(e) => setMonthlyPriceInr(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-extrabold text-sm px-6 py-2.5 cursor-pointer"
            >
              {submitting ? copy.savingPlan : copy.submitListing}
            </button>
          </form>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-stone-900">
            {copy.activeKitchens}
          </h2>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder={copy.filterPlaceholder}
              className="border border-stone-300 rounded-xl px-3 py-1.5 text-xs bg-white text-stone-900"
            />
            <button
              type="button"
              onClick={() => void loadTiffins(cityFilter)}
              className="rounded-xl bg-stone-900 text-white text-xs font-bold px-3.5 py-1.5 cursor-pointer"
            >
              {copy.filterBtn}
            </button>
          </div>
        </div>

        {loadingList ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-xs text-stone-500">
            {copy.loadingKitchens}
          </div>
        ) : tiffins.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-xs text-stone-600">
            {copy.noKitchens}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tiffins.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-stone-900">
                      {item.kitchenName}
                    </h3>
                    <p className="text-xs text-stone-600 inline-flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-orange-600" />
                      {item.locality}, {item.city}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    {copy.verified}
                  </span>
                </div>

                <p className="text-xs text-stone-700 font-medium">
                  {item.mealType}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                  <div>
                    <span className="font-extrabold text-stone-900">
                      ₹{item.trialPriceInr}
                    </span>{" "}
                    <span className="text-stone-500">{copy.trialSuffix}</span>
                    <span className="mx-2 text-stone-300">|</span>
                    <span className="font-bold text-stone-800">
                      ₹{item.monthlyPriceInr}
                      {copy.monthSuffix}
                    </span>
                  </div>

                  {role === "tenant" && (
                    <button
                      type="button"
                      onClick={() => startTrialCheckout(item)}
                      className="inline-flex items-center gap-1 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold px-3 py-1.5 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      {copy.bookTrial}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <PaymentCheckoutModal
        isOpen={checkoutOpen}
        planId={checkoutPlan.id}
        planLabel={checkoutPlan.label}
        amountInr={checkoutPlan.amount}
        onClose={() => setCheckoutOpen(false)}
        onSuccess={(rec) =>
          setFeedback(
            `${copy.trialBookedPrefix} ${rec.planTitle} (${rec.receiptRef}).`
          )
        }
      />
    </main>
  );
}