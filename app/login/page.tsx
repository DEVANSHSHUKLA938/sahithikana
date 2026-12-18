"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  UserCheck,
  Building2,
  UtensilsCrossed,
  Mic,
  Volume2,
  CheckCircle2,
  CreditCard,
} from "lucide-react";
import PaymentCheckoutModal, {
  CheckoutPlanId,
} from "@/components/PaymentCheckoutModal";
import { useLang } from "@/components/LangContext";

type SupportedLang = "en" | "hi" | "mr" | "bn" | "ta" | "te" | "kn";
type RoleChoice = "tenant" | "owner" | "tiffin";

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results?: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

interface SpeechRecognitionConstructorLike {
  new (): SpeechRecognitionInstanceLike;
}

const SPEECH_LOCALE: Record<SupportedLang, string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
  bn: "bn-IN",
  ta: "ta-IN",
  te: "te-IN",
  kn: "kn-IN",
};

interface LoginCopy {
  loading: string;
  badge: string;
  listen: string;
  speak: string;
  listening: string;
  title: string;
  subtitle: string;
  tenant: string;
  tenantSub: string;
  owner: string;
  ownerSub: string;
  tiffin: string;
  tiffinSub: string;
  fullName: string;
  fullNamePlaceholder: string;
  mobileLabel: string;
  guardianLabel: string;
  guardianPlaceholder: string;
  langLabel: string;
  ownerVerifyTitle: string;
  kitchenVerifyTitle: string;
  ownerNameLabel: string;
  kitchenNameLabel: string;
  areaLabel: string;
  ownerProofLabel: string;
  kitchenProofLabel: string;
  ownerDeclare: string;
  kitchenDeclare: string;
  savingSession: string;
  continueWorkspace: string;
  backHome: string;
  checkoutTitle: string;
  checkoutDesc: string;
  shieldPassLabel: string;
  shieldPassCardTitle: string;
  shieldPassCardSub: string;
  trialPassLabel: string;
  trialPassCardTitle: string;
  trialPassCardSub: string;
  errName: string;
  errPhone: string;
  errDeclare: string;
  errProof: string;
  errAuth: string;
  errNetwork: string;
  errCheckoutProfile: string;
  paidPrefix: string;
  voiceGuideText: string;
}

const LOGIN_COPY: Record<SupportedLang, LoginCopy> = {
  en: {
    loading: "Loading sign-in...",
    badge: "SahiThikana Access & Anti-Broker Check",
    listen: "Listen",
    speak: "Speak",
    listening: "Listening...",
    title: "Sign in or create your role account.",
    subtitle:
      "Pick your role below. Direct owners and home kitchens confirm anti-broker details before listing access opens.",
    tenant: "Tenant",
    tenantSub: "Rooms, Deposit Shield & tiffins",
    owner: "Owner",
    ownerSub: "Direct room owner",
    tiffin: "Tiffin",
    tiffinSub: "Real home kitchen",
    fullName: "Full Name *",
    fullNamePlaceholder: "Your full name",
    mobileLabel: "Mobile Number (10 digits) *",
    guardianLabel: "Family / Guardian Phone (Optional)",
    guardianPlaceholder: "Optional 10-digit number",
    langLabel: "Language",
    ownerVerifyTitle: "Direct Owner & Anti-Broker Verification",
    kitchenVerifyTitle: "Real Kitchen & Anti-Broker Verification",
    ownerNameLabel: "Property / House Name *",
    kitchenNameLabel: "Kitchen / Tiffin Name *",
    areaLabel: "City & Area *",
    ownerProofLabel: "Ownership / Utility / ID Reference *",
    kitchenProofLabel: "Kitchen Hygiene / FSSAI / Address Proof Ref *",
    ownerDeclare:
      "I declare I am the genuine owner/caretaker and not a brokerage agent.",
    kitchenDeclare:
      "I declare I run a genuine home/mess kitchen and not a brokerage middleman.",
    savingSession: "Saving Session...",
    continueWorkspace: "Continue to Workspace",
    backHome: "← Back to Home",
    checkoutTitle: "Quick Checkout Passes (Server-Verified)",
    checkoutDesc:
      "Test order creation + signature verification for trials, Deposit Shield audit, or owner listing spotlight.",
    shieldPassLabel: "Deposit Shield & Agreement Audit Pass",
    shieldPassCardTitle: "Deposit Shield Audit — ₹199",
    shieldPassCardSub: "Agreement check & move-in proof log",
    trialPassLabel: "3-Day Verified Home-Tiffin Trial",
    trialPassCardTitle: "3-Day Tiffin Trial — ₹299",
    trialPassCardSub: "Taste meals before monthly commitment",
    errName: "Please enter your full name (at least 2 letters).",
    errPhone: "Please enter a valid 10-digit mobile number.",
    errDeclare: "Please confirm the anti-broker declaration before continuing.",
    errProof:
      "Enter your property/kitchen name, area/city, and ownership/kitchen proof reference.",
    errAuth: "Sign-in could not be completed.",
    errNetwork: "Network error while signing in.",
    errCheckoutProfile:
      "Save your name and 10-digit mobile number above first so your payment receipt links to your session.",
    paidPrefix: "Paid",
    voiceGuideText:
      "Select whether you are a Tenant, Property Owner, or Tiffin Service. Enter your name and 10-digit phone number. Owners and tiffin kitchens must confirm they are not brokers.",
  },
  hi: {
    loading: "लॉगिन लोड हो रहा है...",
    badge: "SahiThikana एक्सेस और एंटी-ब्रोकर जांच",
    listen: "सुनें",
    speak: "बोलें",
    listening: "सुन रहा है...",
    title: "साइन इन करें या अपना रोल खाता बनाएं।",
    subtitle:
      "नीचे अपना रोल चुनें। मकान मालिक और टिफिन किचन लिस्टिंग से पहले एंटी-ब्रोकर विवरण कन्फर्म करते हैं।",
    tenant: "किरायेदार",
    tenantSub: "कमरे, डिपॉज़िट सुरक्षा और टिफिन",
    owner: "मकान मालिक",
    ownerSub: "सीधा रूम ओनर",
    tiffin: "टिफिन",
    tiffinSub: "असली होम किचन",
    fullName: "पूरा नाम *",
    fullNamePlaceholder: "आपका पूरा नाम",
    mobileLabel: "मोबाइल नंबर (10 अंक) *",
    guardianLabel: "परिवार / अभिभावक नंबर (वैकल्पिक)",
    guardianPlaceholder: "वैकल्पिक 10-अंक नंबर",
    langLabel: "भाषा",
    ownerVerifyTitle: "सीधा ओनर और एंटी-ब्रोकर सत्यापन",
    kitchenVerifyTitle: "असली किचन और एंटी-ब्रोकर सत्यापन",
    ownerNameLabel: "प्रॉपर्टी / मकान का नाम *",
    kitchenNameLabel: "किचन / टिफिन का नाम *",
    areaLabel: "शहर और इलाका *",
    ownerProofLabel: "ओनरशिप / बिल / आईडी संदर्भ *",
    kitchenProofLabel: "किचन हाइजीन / FSSAI / पता प्रमाण *",
    ownerDeclare:
      "मैं घोषणा करता हूँ कि मैं असली मालिक/केयरटेकर हूँ, कोई ब्रोकर नहीं।",
    kitchenDeclare:
      "मैं घोषणा करता हूँ कि मैं असली होम/मेस किचन चलाता हूँ, कोई बिचौलिया नहीं।",
    savingSession: "सेशन सहेजा जा रहा है...",
    continueWorkspace: "वर्कस्पेस पर जाएं",
    backHome: "← होम पर वापस जाएं",
    checkoutTitle: "त्वरित चेकआउट पास (सर्वर-सत्यापित)",
    checkoutDesc:
      "ट्रायल, डिपॉज़िट सुरक्षा ऑडिट या स्पॉटलाइट के लिए ऑर्डर और सिग्नेचर जांचें।",
    shieldPassLabel: "डिपॉज़िट सुरक्षा और एग्रीमेंट ऑडिट पास",
    shieldPassCardTitle: "डिपॉज़िट सुरक्षा ऑडिट — ₹199",
    shieldPassCardSub: "एग्रीमेंट जांच और मूव-इन प्रमाण लॉग",
    trialPassLabel: "3-दिन का सत्यापित होम-टिफिन ट्रायल",
    trialPassCardTitle: "3-दिन टिफिन ट्रायल — ₹299",
    trialPassCardSub: "मासिक प्लान से पहले खाना चखें",
    errName: "कृपया अपना पूरा नाम दर्ज करें (कम से कम 2 अक्षर)।",
    errPhone: "कृपया मान्य 10-अंकों का मोबाइल नंबर दर्ज करें।",
    errDeclare: "आगे बढ़ने से पहले एंटी-ब्रोकर घोषणा कन्फर्म करें।",
    errProof: "प्रॉपर्टी/किचन का नाम, शहर/इलाका और प्रूफ संदर्भ दर्ज करें।",
    errAuth: "लॉगिन पूरा नहीं हो सका।",
    errNetwork: "लॉगिन करते समय नेटवर्क त्रुटि हुई।",
    errCheckoutProfile:
      "पहले ऊपर नाम और 10-अंक का मोबाइल नंबर दर्ज करें ताकि रसीद आपके सेशन से जुड़े।",
    paidPrefix: "भुगतान सफल",
    voiceGuideText:
      "किरायेदार, मकान मालिक या टिफिन सेवा चुनें। अपना नाम और 10 अंकों का मोबाइल नंबर दर्ज करें।",
  },
  mr: {
    loading: "लॉगिन लोड होत आहे...",
    badge: "SahiThikana प्रवेश आणि अँटी-ब्रोकर तपासणी",
    listen: "ऐका",
    speak: "बोला",
    listening: "ऐकत आहे...",
    title: "साइन इन करा किंवा भूमिका खाते तयार करा.",
    subtitle: "खाली तुमची भूमिका निवडा आणि अँटी-ब्रोकर तपशील निश्चित करा.",
    tenant: "भाडेकरू",
    tenantSub: "रूम्स, डिपॉझिट सुरक्षा व टिफिन",
    owner: "घरमालक",
    ownerSub: "थेट रूम मालक",
    tiffin: "टिफिन",
    tiffinSub: "खरे घरगुती किचन",
    fullName: "पूर्ण नाव *",
    fullNamePlaceholder: "तुमचे पूर्ण नाव",
    mobileLabel: "मोबाईल नंबर (१० अंक) *",
    guardianLabel: "कुटुंब / पालक नंबर (पर्यायी)",
    guardianPlaceholder: "पर्यायी १०-अंकी नंबर",
    langLabel: "भाषा",
    ownerVerifyTitle: "थेट मालक आणि अँटी-ब्रोकर पडताळणी",
    kitchenVerifyTitle: "खरे किचन आणि अँटी-ब्रोकर पडताळणी",
    ownerNameLabel: "प्रॉपर्टी / घराचे नाव *",
    kitchenNameLabel: "किचन / टिफिनचे नाव *",
    areaLabel: "शहर आणि परिसर *",
    ownerProofLabel: "मालकी / बिल / आयडी संदर्भ *",
    kitchenProofLabel: "स्वच्छता / FSSAI / पत्ता पुरावा *",
    ownerDeclare: "मी खरा मालक आहे, दलाल नाही याची खात्री देतो.",
    kitchenDeclare: "मी खरे किचन चालवतो, मध्यस्थ नाही याची खात्री देतो.",
    savingSession: "सेशन सेव्ह होत आहे...",
    continueWorkspace: "वर्कस्पेसवर जा",
    backHome: "← मुख्यपृष्ठावर परत",
    checkoutTitle: "त्वरित चेकआउट पास",
    checkoutDesc: "ट्रायल किंवा डिपॉझिट सुरक्षा ऑडिटसाठी पास.",
    shieldPassLabel: "डिपॉझिट सुरक्षा ऑडिट पास",
    shieldPassCardTitle: "डिपॉझिट सुरक्षा ऑडिट — ₹199",
    shieldPassCardSub: "करार तपासणी व मूव्ह-इन नोंद",
    trialPassLabel: "३-दिवस होम-टिफिन ट्रायल",
    trialPassCardTitle: "३-दिवस टिफिन ट्रायल — ₹299",
    trialPassCardSub: "मासिक आधी जेवण तपासा",
    errName: "कृपया पूर्ण नाव टाका.",
    errPhone: "कृपया १०-अंकी मोबाईल नंबर टाका.",
    errDeclare: "कृपया अँटी-ब्रोकर घोषणा तपासा.",
    errProof: "नाव, शहर आणि पुरावा संदर्भ टाका.",
    errAuth: "लॉगिन पूर्ण होऊ शकले नाही.",
    errNetwork: "नेटवर्क त्रुटी आली.",
    errCheckoutProfile: "प्रथम नाव आणि १०-अंकी मोबाईल नंबर भरा.",
    paidPrefix: "भरणा पूर्ण",
    voiceGuideText: "तुमची भूमिका निवडा, नाव आणि मोबाईल नंबर टाका.",
  },
  bn: {
    loading: "লগইন লোড হচ্ছে...",
    badge: "SahiThikana অ্যাক্সেস ও অ্যান্টি-ব্রোকার যাচাই",
    listen: "শুনুন",
    speak: "বলুন",
    listening: "শোনা হচ্ছে...",
    title: "সাইন ইন করুন বা অ্যাকাউন্ট তৈরি করুন।",
    subtitle: "নিচে আপনার রোল নির্বাচন করুন।",
    tenant: "ভাড়াটিয়া",
    tenantSub: "রুম, ডিপোজিট সুরক্ষা ও টিফিন",
    owner: "মালিক",
    ownerSub: "সরাসরি রুম মালিক",
    tiffin: "টিফিন",
    tiffinSub: "আসল হোম কিচেন",
    fullName: "পুরো নাম *",
    fullNamePlaceholder: "আপনার পুরো নাম",
    mobileLabel: "মোবাইল নম্বর (১০ ডিজিট) *",
    guardianLabel: "অভিভাবকের নম্বর (ঐচ্ছিক)",
    guardianPlaceholder: "ঐচ্ছিক ১০ ডিজিট নম্বর",
    langLabel: "ভাষা",
    ownerVerifyTitle: "মালিক ও অ্যান্টি-ব্রোকার যাচাই",
    kitchenVerifyTitle: "কিচেন ও অ্যান্টি-ব্রোকার যাচাই",
    ownerNameLabel: "প্রপার্টি / বাড়ির নাম *",
    kitchenNameLabel: "কিচেন / টিফিনের নাম *",
    areaLabel: "শহর ও এলাকা *",
    ownerProofLabel: "মালিকানা / বিল / আইডি তথ্য *",
    kitchenProofLabel: "স্বাস্থ্যবিধি / FSSAI / ঠিকানা প্রমাণ *",
    ownerDeclare: "আমি নিশ্চিত করছি আমি প্রকৃত মালিক, দালাল নই।",
    kitchenDeclare: "আমি নিশ্চিত করছি আমি প্রকৃত কিচেন চালাই।",
    savingSession: "সেশন সেভ হচ্ছে...",
    continueWorkspace: "ওয়ার্কস্পেসে যান",
    backHome: "← হোমে ফিরুন",
    checkoutTitle: "দ্রুত চেকআউট পাস",
    checkoutDesc: "ট্রায়াল বা ডিপোজিট সুরক্ষা অডিটের জন্য পাস।",
    shieldPassLabel: "ডিপোজিট সুরক্ষা অডিট পাস",
    shieldPassCardTitle: "ডিপোজিট সুরক্ষা অডিট — ₹199",
    shieldPassCardSub: "চুক্তি যাচাই ও মুভ-ইন লগ",
    trialPassLabel: "৩-দিনের হোম-টিফিন ট্রায়াল",
    trialPassCardTitle: "৩-দিন টিফিন ট্রায়াল — ₹299",
    trialPassCardSub: "মাসিক প্ল্যানের আগে স্বাদ নিন",
    errName: "দয়া করে পুরো নাম লিখুন।",
    errPhone: "দয়া করে ১০ ডিজিটের মোবাইল নম্বর লিখুন।",
    errDeclare: "দয়া করে অ্যান্টি-ব্রোকার ঘোষণা নিশ্চিত করুন।",
    errProof: "নাম, এলাকা ও প্রমাণ তথ্য লিখুন।",
    errAuth: "লগইন সম্পন্ন করা যায়নি।",
    errNetwork: "নেটওয়ার্ক ত্রুটি হয়েছে।",
    errCheckoutProfile: "আগে নাম ও ১০ ডিজিটের মোবাইল নম্বর লিখুন।",
    paidPrefix: "পেইড",
    voiceGuideText: "আপনার রোল নির্বাচন করুন, নাম ও মোবাইল নম্বর দিন।",
  },
  ta: {
    loading: "உள்நுழைவு ஏற்றப்படுகிறது...",
    badge: "SahiThikana அணுகல் & தரகு தடுப்புச் சரிபார்ப்பு",
    listen: "கேட்க",
    speak: "பேச",
    listening: "கேட்கிறது...",
    title: "உள்நுழைக அல்லது கணக்கை உருவாக்கவும்.",
    subtitle: "கீழே உங்கள் பங்கைத் தேர்ந்தெடுக்கவும்.",
    tenant: "வாடகைதாரர்",
    tenantSub: "அறைகள், டெபாசிட் பாதுகாப்பு & டிபன்",
    owner: "உரிமையாளர்",
    ownerSub: "நேரடி உரிமையாளர்",
    tiffin: "டிபன்",
    tiffinSub: "வீட்டு சமையலறை",
    fullName: "முழுப் பெயர் *",
    fullNamePlaceholder: "உங்கள் முழுப் பெயர்",
    mobileLabel: "கைபேசி எண் (10 இலக்கங்கள்) *",
    guardianLabel: "பாதுகாவலர் எண் (விருப்பம்)",
    guardianPlaceholder: "விருப்ப 10-இலக்க எண்",
    langLabel: "மொழி",
    ownerVerifyTitle: "உரிமையாளர் சரிபார்ப்பு",
    kitchenVerifyTitle: "சமையலறை சரிபார்ப்பு",
    ownerNameLabel: "சொத்து / வீட்டுப் பெயர் *",
    kitchenNameLabel: "சமையலறை / டிபன் பெயர் *",
    areaLabel: "நகரம் & பகுதி *",
    ownerProofLabel: "உரிமை / ஆவணக் குறிப்பு *",
    kitchenProofLabel: "சுகாதாரம் / FSSAI குறிப்பு *",
    ownerDeclare: "நான் உண்மையான உரிமையாளர், தரகர் அல்ல.",
    kitchenDeclare: "நான் உண்மையான சமையலறையை இயக்குகிறேன்.",
    savingSession: "சேமிக்கிறது...",
    continueWorkspace: "பணிப்பக்கத்திற்குச் செல்லவும்",
    backHome: "← முகப்புக்குச் செல்லவும்",
    checkoutTitle: "விரைவு கட்டண அட்டைகள்",
    checkoutDesc: "சோதனை அல்லது டெபாசிட் பாதுகாப்பு தணிக்கைக்கு.",
    shieldPassLabel: "டெபாசிட் பாதுகாப்பு தணிக்கை அட்டை",
    shieldPassCardTitle: "டெபாசிட் பாதுகாப்பு தணிக்கை — ₹199",
    shieldPassCardSub: "ஒப்பந்தச் சரிபார்ப்பு & பதிவு",
    trialPassLabel: "3-நாள் வீட்டு டிபன் சோதனை",
    trialPassCardTitle: "3-நாள் டிபன் சோதனை — ₹299",
    trialPassCardSub: "மாதக் கட்டணத்திற்கு முன் சுவைக்கவும்",
    errName: "முழுப் பெயரை உள்ளிடவும்.",
    errPhone: "10-இலக்க கைபேசி எண்ணை உள்ளிடவும்.",
    errDeclare: "உறுதிமொழியை ஏற்கவும்.",
    errProof: "பெயர், பகுதி மற்றும் ஆதாரத்தை உள்ளிடவும்.",
    errAuth: "உள்நுழைவு முடியவில்லை.",
    errNetwork: "பிணையப் பிழை.",
    errCheckoutProfile: "முதலில் பெயர் மற்றும் 10-இலக்க எண்ணை உள்ளிடவும்.",
    paidPrefix: "செலுத்தப்பட்டது",
    voiceGuideText: "உங்கள் பங்கைத் தேர்ந்தெடுத்து பெயர் மற்றும் எண்ணை உள்ளிடவும்.",
  },
  te: {
    loading: "లాగిన్ లోడ్ అవుతోంది...",
    badge: "SahiThikana యాక్సెస్ & యాంటీ-బ్రోకర్ తనిఖీ",
    listen: "వినండి",
    speak: "మాట్లాడండి",
    listening: "వింటోంది...",
    title: "సైన్ ఇన్ చేయండి లేదా ఖాతా సృష్టించండి.",
    subtitle: "క్రింద మీ పాత్రను ఎంచుకోండి.",
    tenant: "అద్దెదారు",
    tenantSub: "గదులు, డిపాజిట్ రక్షణ & టిఫిన్",
    owner: "యజమాని",
    ownerSub: "నేరుగా యజమాని",
    tiffin: "టిఫిన్",
    tiffinSub: "నిజమైన వంటగది",
    fullName: "పూర్తి పేరు *",
    fullNamePlaceholder: "మీ పూర్తి పేరు",
    mobileLabel: "మొబైల్ నంబర్ (10 అంకెలు) *",
    guardianLabel: "కుటుంబ / సంరక్షక నంబర్ (ఐచ్ఛికం)",
    guardianPlaceholder: "ఐచ్ఛిక 10-అంకెల నంబర్",
    langLabel: "భాష",
    ownerVerifyTitle: "యజమాని ధృవీకరణ",
    kitchenVerifyTitle: "వంటగది ధృవీకరణ",
    ownerNameLabel: "ఆస్తి / ఇంటి పేరు *",
    kitchenNameLabel: "వంటగది / టిఫిన్ పేరు *",
    areaLabel: "నగరం & ప్రాంతం *",
    ownerProofLabel: "యాజమాన్యం / ID సూచన *",
    kitchenProofLabel: "పరిశుభ్రత / FSSAI సూచన *",
    ownerDeclare: "నేను నిజమైన యజమానిని, బ్రోకర్ కాదు.",
    kitchenDeclare: "నేను నిజమైన వంటగదిని నడుపుతున్నాను.",
    savingSession: "సేవ్ అవుతోంది...",
    continueWorkspace: "వర్క్‌స్పేస్‌కు వెళ్లండి",
    backHome: "← హోమ్‌కు తిరిగి",
    checkoutTitle: "త్వరిత చెక్అవుట్ పాస్‌లు",
    checkoutDesc: "ట్రయల్ లేదా డిపాజిట్ రక్షణ ఆడిట్ కోసం.",
    shieldPassLabel: "డిపాజిట్ రక్షణ ఆడిట్ పాస్",
    shieldPassCardTitle: "డిపాజిట్ రక్షణ ఆడిట్ — ₹199",
    shieldPassCardSub: "ఒప్పంద తనిఖీ & లాగ్",
    trialPassLabel: "3-రోజుల ఇంటి టిఫిన్ ట్రయల్",
    trialPassCardTitle: "3-రోజుల టిఫిన్ ట్రయల్ — ₹299",
    trialPassCardSub: "నెలవారీ ముందు రుచి చూడండి",
    errName: "పూర్తి పేరు నమోదు చేయండి.",
    errPhone: "10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి.",
    errDeclare: "ప్రతిజ్ఞను నిర్ధారించండి.",
    errProof: "పేరు, ప్రాంతం మరియు రుజువు నమోదు చేయండి.",
    errAuth: "లాగిన్ పూర్తి కాలేదు.",
    errNetwork: "నెట్‌వర్క్ లోపం.",
    errCheckoutProfile: "ముందు పేరు మరియు మొబైల్ నంబర్ సేవ్ చేయండి.",
    paidPrefix: "చెల్లించారు",
    voiceGuideText: "మీ పాత్రను ఎంచుకుని పేరు మరియు నంబర్ నమోదు చేయండి.",
  },
  kn: {
    loading: "ಲಾಗಿನ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
    badge: "SahiThikana ಪ್ರವೇಶ & ಬ್ರೋಕರ್ ತಡೆ ಪರಿಶೀಲನೆ",
    listen: "ಕೇಳಿ",
    speak: "ಮಾತನಾಡಿ",
    listening: "ಕೇಳುತ್ತಿದೆ...",
    title: "ಸೈನ್ ಇನ್ ಮಾಡಿ ಅಥವಾ ಖಾತೆ ರಚಿಸಿ.",
    subtitle: "ಕೆಳಗೆ ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    tenant: "ಬಾಡಿಗೆದಾರರು",
    tenantSub: "ರೂಮ್‌ಗಳು, ಠೇವಣಿ ಸುರಕ್ಷತೆ & ಟಿಫಿನ್",
    owner: "ಮಾಲೀಕರು",
    ownerSub: "ನೇರ ಮಾಲೀಕರು",
    tiffin: "ಟಿಫಿನ್",
    tiffinSub: "ಮನೆ ಅಡುಗೆಮನೆ",
    fullName: "ಪೂರ್ಣ ಹೆಸರು *",
    fullNamePlaceholder: "ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರು",
    mobileLabel: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (10 ಅಂಕಿಗಳು) *",
    guardianLabel: "ಪೋಷಕರ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)",
    guardianPlaceholder: "ಐಚ್ಛಿಕ 10-ಅಂಕಿಯ ಸಂಖ್ಯೆ",
    langLabel: "ಭಾಷೆ",
    ownerVerifyTitle: "ಮಾಲೀಕರ ಪರಿಶೀಲನೆ",
    kitchenVerifyTitle: "ಅಡುಗೆಮನೆ ಪರಿಶೀಲನೆ",
    ownerNameLabel: "ಆಸ್ತಿ / ಮನೆ ಹೆಸರು *",
    kitchenNameLabel: "ಅಡುಗೆಮನೆ / ಟಿಫಿನ್ ಹೆಸರು *",
    areaLabel: "ನಗರ & ಪ್ರದೇಶ *",
    ownerProofLabel: "ಮಾಲೀಕತ್ವ / ID ಉಲ್ಲೇಖ *",
    kitchenProofLabel: "ಸ್ವಚ್ಛತೆ / FSSAI ಉಲ್ಲೇಖ *",
    ownerDeclare: "ನಾನು ನಿಜವಾದ ಮಾಲೀಕ, ಬ್ರೋಕರ್ ಅಲ್ಲ.",
    kitchenDeclare: "ನಾನು ನಿಜವಾದ ಅಡುಗೆಮನೆ ನಡೆಸುತ್ತೇನೆ.",
    savingSession: "ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
    continueWorkspace: "ವರ್ಕ್‌ಸ್ಪೇಸ್‌ಗೆ ಹೋಗಿ",
    backHome: "← ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ",
    checkoutTitle: "ತ್ವರಿತ ಚೆಕ್‌ಔಟ್ ಪಾಸ್‌ಗಳು",
    checkoutDesc: "ಟ್ರಯಲ್ ಅಥವಾ ಠೇವಣಿ ಸುರಕ್ಷತೆ ಆಡಿಟ್‌ಗಾಗಿ.",
    shieldPassLabel: "ಠೇವಣಿ ಸುರಕ್ಷತೆ ಆಡಿಟ್ ಪಾಸ್",
    shieldPassCardTitle: "ಠೇವಣಿ ಸುರಕ್ಷತೆ ಆಡಿಟ್ — ₹199",
    shieldPassCardSub: "ಒಪ್ಪಂದ ಪರಿಶೀಲನೆ & ದಾಖಲೆ",
    trialPassLabel: "3-ದಿನದ ಮನೆ ಟಿಫಿನ್ ಟ್ರಯಲ್",
    trialPassCardTitle: "3-ದಿನ ಟಿಫಿನ್ ಟ್ರಯಲ್ — ₹299",
    trialPassCardSub: "ಮಾಸಿಕ ಮುನ್ನ ರುಚಿ ನೋಡಿ",
    errName: "ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.",
    errPhone: "10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.",
    errDeclare: "ಘೋಷಣೆಯನ್ನು ದೃಢೀಕರಿಸಿ.",
    errProof: "ಹೆಸರು, ಪ್ರದೇಶ ಮತ್ತು ಪುರಾವೆ ನಮೂದಿಸಿ.",
    errAuth: "ಲಾಗಿನ್ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ.",
    errNetwork: "ನೆಟ್‌ವರ್ಕ್ ದೋಷ.",
    errCheckoutProfile: "ಮೊದಲು ಹೆಸರು ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.",
    paidPrefix: "ಪಾವತಿಸಲಾಗಿದೆ",
    voiceGuideText: "ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆರಿಸಿ, ಹೆಸರು ಮತ್ತು ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.",
  },
};

function resolveLang(raw: unknown): SupportedLang {
  if (typeof raw !== "string") return "en";
  const code = raw.trim().toLowerCase().slice(0, 2) as SupportedLang;
  return code in LOGIN_COPY ? code : "en";
}

function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext) return "/";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/";
  return trimmed;
}

function normalizeInitialRole(rawRole: string | null): RoleChoice {
  if (rawRole === "owner" || rawRole === "tiffin" || rawRole === "tenant") {
    return rawRole;
  }
  return "tenant";
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, setLang } = useLang();
  const activeLang = resolveLang(lang);
  const copy = LOGIN_COPY[activeLang];

  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const initialRole = normalizeInitialRole(searchParams.get("role"));

  const [role, setRole] = useState<RoleChoice>(initialRole);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [preferredLang, setPreferredLang] = useState<SupportedLang>(activeLang);

  const [nonBrokerDeclared, setNonBrokerDeclared] = useState(false);
  const [businessOrKitchenName, setBusinessOrKitchenName] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [verificationProof, setVerificationProof] = useState("");

  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<{
    id: CheckoutPlanId;
    label: string;
    amount: number;
  }>({
    id: "tenant_vault_pro",
    label: "Deposit Shield & Agreement Audit Pass",
    amount: 199,
  });

  useEffect(() => {
    setRole(normalizeInitialRole(searchParams.get("role")));
  }, [searchParams]);

  useEffect(() => {
    setPreferredLang(activeLang);
  }, [activeLang]);

  function handleVoiceGuide() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setStatusMessage(copy.voiceGuideText);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(copy.voiceGuideText);
      utter.lang = SPEECH_LOCALE[preferredLang];
      window.speechSynthesis.speak(utter);
      setStatusMessage(copy.voiceGuideText);
    } catch {
      setStatusMessage(copy.voiceGuideText);
    }
  }

  function handleVoiceFill() {
    if (typeof window === "undefined") return;
    const winWithSpeech = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructorLike;
      webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
    };
    const SpeechRec =
      winWithSpeech.SpeechRecognition || winWithSpeech.webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMessage(
        "Voice input is not supported in this browser. Type your details directly."
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = SPEECH_LOCALE[preferredLang];
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      setErrorMessage("");

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        const spoken = event.results?.[0]?.[0]?.transcript?.trim() || "";
        const digitsOnly = spoken.replace(/\D/g, "");
        if (digitsOnly.length >= 10) {
          setPhone(digitsOnly.slice(-10));
          setStatusMessage(digitsOnly.slice(-10));
        } else if (spoken) {
          setName((prev) => (prev ? prev : spoken.slice(0, 60)));
          setStatusMessage(spoken);
        }
      };

      rec.onerror = () => {
        setErrorMessage("Could not hear clearly. Try typing or speaking again.");
      };

      rec.onend = () => {
        setListening(false);
      };

      rec.start();
    } catch {
      setListening(false);
      setErrorMessage("Microphone permission or voice input unavailable.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\D/g, "").slice(0, 10);
    const cleanParent = parentPhone.replace(/\D/g, "").slice(0, 10);

    if (cleanName.length < 2) {
      setErrorMessage(copy.errName);
      return;
    }
    if (cleanPhone.length !== 10) {
      setErrorMessage(copy.errPhone);
      return;
    }

    if (role !== "tenant") {
      if (!nonBrokerDeclared) {
        setErrorMessage(copy.errDeclare);
        return;
      }
      if (
        businessOrKitchenName.trim().length < 2 ||
        serviceArea.trim().length < 2 ||
        verificationProof.trim().length < 4
      ) {
        setErrorMessage(copy.errProof);
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: cleanName,
          phone: cleanPhone,
          parentPhone: cleanParent,
          role,
          preferredLang,
          nonBrokerDeclared: role === "tenant" ? true : nonBrokerDeclared,
          businessOrKitchenName: businessOrKitchenName.trim(),
          serviceArea: serviceArea.trim(),
          verificationProof: verificationProof.trim(),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        user?: { role?: string; verificationStatus?: string };
      };

      if (!res.ok) {
        setErrorMessage(data.error || copy.errAuth);
        setSubmitting(false);
        return;
      }

      window.dispatchEvent(new Event("sahithikana-auth-change"));

      if (role === "tenant") {
        router.push(nextPath);
      } else {
        router.push("/");
      }
    } catch {
      setErrorMessage(copy.errNetwork);
      setSubmitting(false);
    }
  }

  function openPlanCheckout(
    id: CheckoutPlanId,
    label: string,
    amount: number
  ) {
    setErrorMessage("");
    if (phone.replace(/\D/g, "").length !== 10 || name.trim().length < 2) {
      setErrorMessage(copy.errCheckoutProfile);
      return;
    }
    setCheckoutPlan({ id, label, amount });
    setCheckoutOpen(true);
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-8 sm:py-12 space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-stone-950 via-teal-950 to-emerald-950 text-white p-6 sm:p-8 shadow-xl border border-white/10 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
            {copy.badge}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleVoiceGuide}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold px-3 py-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              {copy.listen}
            </button>
            <button
              type="button"
              onClick={handleVoiceFill}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold px-3 py-1.5 cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              {listening ? copy.listening : copy.speak}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
            {copy.title}
          </h1>
          <p className="text-xs sm:text-sm text-stone-300">{copy.subtitle}</p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setRole("tenant")}
            className={`rounded-2xl p-3.5 text-left border transition cursor-pointer ${
              role === "tenant"
                ? "bg-white text-stone-950 border-white shadow-md"
                : "bg-white/5 text-stone-200 border-white/15 hover:bg-white/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-extrabold">
                {copy.tenant}
              </span>
              <UserCheck className="w-4 h-4 text-teal-700" />
            </div>
            <p
              className={`text-[11px] mt-1 ${
                role === "tenant" ? "text-stone-600" : "text-stone-300"
              }`}
            >
              {copy.tenantSub}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole("owner")}
            className={`rounded-2xl p-3.5 text-left border transition cursor-pointer ${
              role === "owner"
                ? "bg-white text-stone-950 border-white shadow-md"
                : "bg-white/5 text-stone-200 border-white/15 hover:bg-white/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-extrabold">
                {copy.owner}
              </span>
              <Building2 className="w-4 h-4 text-teal-700" />
            </div>
            <p
              className={`text-[11px] mt-1 ${
                role === "owner" ? "text-stone-600" : "text-stone-300"
              }`}
            >
              {copy.ownerSub}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole("tiffin")}
            className={`rounded-2xl p-3.5 text-left border transition cursor-pointer ${
              role === "tiffin"
                ? "bg-white text-stone-950 border-white shadow-md"
                : "bg-white/5 text-stone-200 border-white/15 hover:bg-white/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-extrabold">
                {copy.tiffin}
              </span>
              <UtensilsCrossed className="w-4 h-4 text-orange-600" />
            </div>
            <p
              className={`text-[11px] mt-1 ${
                role === "tiffin" ? "text-stone-600" : "text-stone-300"
              }`}
            >
              {copy.tiffinSub}
            </p>
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
        {statusMessage && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50 p-3.5 flex items-center gap-2 text-xs font-semibold text-teal-950">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-800">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {copy.fullName}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={copy.fullNamePlaceholder}
                className="w-full border border-stone-300 focus:border-teal-800 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {copy.mobileLabel}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full border border-stone-300 focus:border-teal-800 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {copy.guardianLabel}
              </label>
              <input
                type="tel"
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder={copy.guardianPlaceholder}
                className="w-full border border-stone-300 focus:border-teal-800 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {copy.langLabel}
              </label>
              <select
                value={preferredLang}
                onChange={(e) => {
                  const nextLang = resolveLang(e.target.value);
                  setPreferredLang(nextLang);
                  setLang(nextLang);
                }}
                className="w-full border border-stone-300 focus:border-teal-800 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-stone-900 bg-white"
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="mr">Marathi</option>
                <option value="bn">Bengali</option>
                <option value="ta">Tamil</option>
                <option value="te">Telugu</option>
                <option value="kn">Kannada</option>
              </select>
            </div>
          </div>

          {role !== "tenant" && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3.5">
              <div className="text-xs font-extrabold text-stone-900">
                {role === "owner"
                  ? copy.ownerVerifyTitle
                  : copy.kitchenVerifyTitle}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {role === "owner"
                      ? copy.ownerNameLabel
                      : copy.kitchenNameLabel}
                  </label>
                  <input
                    type="text"
                    value={businessOrKitchenName}
                    onChange={(e) => setBusinessOrKitchenName(e.target.value)}
                    placeholder={
                      role === "owner"
                        ? "e.g., Shukla Niwas"
                        : "e.g., Ghar Ki Rasoi Tiffin"
                    }
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm bg-white text-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {copy.areaLabel}
                  </label>
                  <input
                    type="text"
                    value={serviceArea}
                    onChange={(e) => setServiceArea(e.target.value)}
                    placeholder="e.g., Civil Lines, Prayagraj"
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm bg-white text-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {role === "owner"
                    ? copy.ownerProofLabel
                    : copy.kitchenProofLabel}
                </label>
                <input
                  type="text"
                  value={verificationProof}
                  onChange={(e) => setVerificationProof(e.target.value)}
                  placeholder="Electricity bill ref, property tax ref, or FSSAI/kitchen note"
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm bg-white text-stone-900"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs font-semibold text-stone-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nonBrokerDeclared}
                  onChange={(e) => setNonBrokerDeclared(e.target.checked)}
                  className="mt-0.5 rounded border-stone-300"
                />
                <span>
                  {role === "owner" ? copy.ownerDeclare : copy.kitchenDeclare}
                </span>
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-teal-900 hover:bg-teal-800 disabled:opacity-50 text-white font-extrabold text-sm px-6 py-3 transition cursor-pointer"
            >
              {submitting ? copy.savingSession : copy.continueWorkspace}
            </button>

            <Link
              href="/"
              className="text-xs font-bold text-stone-600 hover:text-stone-900"
            >
              {copy.backHome}
            </Link>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-stone-900">
              {copy.checkoutTitle}
            </h2>
            <p className="text-xs text-stone-600">{copy.checkoutDesc}</p>
          </div>
          <CreditCard className="w-5 h-5 text-teal-800 shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <button
            type="button"
            onClick={() =>
              openPlanCheckout(
                "tenant_vault_pro",
                copy.shieldPassLabel,
                199
              )
            }
            className="rounded-2xl border border-stone-200 hover:border-teal-700 p-4 text-left transition cursor-pointer"
          >
            <div className="font-extrabold text-stone-900">
              {copy.shieldPassCardTitle}
            </div>
            <div className="text-stone-600 mt-0.5">
              {copy.shieldPassCardSub}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              openPlanCheckout("tiffin_trial_3d", copy.trialPassLabel, 299)
            }
            className="rounded-2xl border border-stone-200 hover:border-orange-600 p-4 text-left transition cursor-pointer"
          >
            <div className="font-extrabold text-stone-900">
              {copy.trialPassCardTitle}
            </div>
            <div className="text-stone-600 mt-0.5">{copy.trialPassCardSub}</div>
          </button>
        </div>
      </section>

      <PaymentCheckoutModal
        isOpen={checkoutOpen}
        planId={checkoutPlan.id}
        planLabel={checkoutPlan.label}
        amountInr={checkoutPlan.amount}
        onClose={() => setCheckoutOpen(false)}
        onSuccess={(rec) =>
          setStatusMessage(
            `${copy.paidPrefix} ₹${rec.amountInr} • ${rec.planTitle} (${rec.receiptRef}).`
          )
        }
      />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="max-w-3xl mx-auto px-4 py-12 text-center text-sm text-stone-600">
          Loading sign-in...
        </main>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}