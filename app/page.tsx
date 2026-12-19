"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Video,
  ShieldCheck,
  UtensilsCrossed,
  FileCheck2,
  UserCheck,
  Building2,
  ArrowRight,
  Lock,
  LogIn,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  PlayCircle,
  X,
} from "lucide-react";
import { useLang } from "@/components/LangContext";

type SupportedLang = "en" | "hi" | "mr" | "bn" | "ta" | "te" | "kn";
type UserRole = "tenant" | "owner" | "tiffin";
type VerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected_broker";

interface SessionUser {
  _id?: string;
  name?: string;
  phone?: string;
  role?: UserRole | string;
  preferredLang?: string;
  nonBrokerDeclared?: boolean;
  verificationStatus?: VerificationStatus | string;
  verificationProof?: string;
  businessOrKitchenName?: string;
  serviceArea?: string;
}

interface PropertyItem {
  _id: string;
  title?: string;
  city?: string;
  locality?: string;
  rent?: number;
  isVerified?: boolean;
  isBoosted?: boolean;
  videoUrl?: string;
  walkthroughUrl?: string;
  videoVerified?: boolean;
  videoCaptureMode?: "live_camera" | "gallery" | string;
}

type BudgetTier = "all" | "local" | "plus" | "select";

interface HomeCopy {
  preparing: string;
  guestBadge: string;
  guestTitle: string;
  guestDesc: string;
  tenant: string;
  tenantDesc: string;
  continueTenant: string;
  owner: string;
  ownerDesc: string;
  continueOwner: string;
  tiffin: string;
  tiffinDesc: string;
  continueTiffin: string;
  signInBtn: string;
  installApp: string;
  ownerBadge: string;
  hey: string;
  directOwnerAcc: string;
  editProofSwitch: string;
  verification: string;
  ownerVerifiedDesc: string;
  ownerRejectedDesc: string;
  ownerPendingDesc: string;
  manageRooms: string;
  lockedUntilVerified: string;
  ownerSnapshot: string;
  nonBrokerPledge: string;
  confirmed: string;
  notConfirmed: string;
  ownershipRef: string;
  notProvided: string;
  roomPublishing: string;
  active: string;
  awaitingVerification: string;
  kitchenBadge: string;
  directKitchenAcc: string;
  editKitchenSwitch: string;
  kitchenStatus: string;
  kitchenVerifiedDesc: string;
  kitchenRejectedDesc: string;
  kitchenPendingDesc: string;
  openTiffinConsole: string;
  kitchenSnapshot: string;
  realKitchenPledge: string;
  hygieneRef: string;
  tiffinConsole: string;
  tenantSpace: string;
  member: string;
  tenantHeroTitle: string;
  tenantHeroDesc: string;
  switchRoleProfile: string;
  cityOrArea: string;
  searchPlaceholder: string;
  findRooms: string;
  budget: string;
  all: string;
  under6k: string;
  mid6k12k: string;
  above12k: string;
  spotlightOnly: string;
  verifiedFirst: string;
  rentLowHigh: string;
  matchingRooms: string;
  searching: string;
  found: string;
  checkingRooms: string;
  noRoomsTitle: string;
  noRoomsDesc: string;
  liveVideoVerified: string;
  verifiedRoom: string;
  listedRoom: string;
  tenantRoomFallback: string;
  locationOnRequest: string;
  watchWalkthrough: string;
  photosOnly: string;
  walkthroughTitle: string;
  noVideoTitle: string;
  noVideoDesc: string;
  closePreview: string;
  card1Title: string;
  card1Desc: string;
  card2Title: string;
  card2Desc: string;
  openShield: string;
  card3Title: string;
  card3Desc: string;
  browseTiffins: string;
}

const HOME_COPY: Record<SupportedLang, HomeCopy> = {
  en: {
    preparing: "Preparing your workspace...",
    guestBadge: "Direct Owner Rooms & Real Kitchens • Zero Brokerage",
    guestTitle: "Pick your role to enter SahiThikana.",
    guestDesc:
      "Tenants get verified rooms, honest agreements, and home meals. Property Owners and Tiffin Kitchens go through anti-broker checks before going live.",
    tenant: "Tenant",
    tenantDesc:
      "Search rooms by city and budget, check agreements, and book home tiffins.",
    continueTenant: "Continue as Tenant",
    owner: "Property Owner",
    ownerDesc:
      "List your own rooms directly after ownership and anti-broker declaration.",
    continueOwner: "Continue as Owner",
    tiffin: "Tiffin Service",
    tiffinDesc:
      "Run a real home or mess kitchen with 3-day trials and clear monthly plans.",
    continueTiffin: "Continue as Tiffin",
    signInBtn: "Sign In / Sign Up Screen",
    installApp: "Add SahiThikana to Home Screen →",
    ownerBadge: "Owner Desk • Direct Property Management",
    hey: "Hey",
    directOwnerAcc: "Direct Owner Account",
    editProofSwitch: "Edit Proof / Switch Role",
    verification: "Verification",
    ownerVerifiedDesc:
      "Your owner profile is verified. You can add and update room listings.",
    ownerRejectedDesc:
      "This account was flagged during anti-broker review. Listing tools are disabled.",
    ownerPendingDesc:
      "Anti-broker and ownership details are queued for check. Room publishing opens once verified.",
    manageRooms: "Manage Rooms",
    lockedUntilVerified: "Locked Until Verified",
    ownerSnapshot: "Account & Proof Snapshot",
    nonBrokerPledge: "Non-Broker Pledge",
    confirmed: "Confirmed",
    notConfirmed: "Not Confirmed",
    ownershipRef: "Ownership / ID Ref",
    notProvided: "Not provided",
    roomPublishing: "Room Publishing",
    active: "Active",
    awaitingVerification: "Awaiting Verification",
    kitchenBadge: "Kitchen Desk • Direct Tiffin Service",
    directKitchenAcc: "Direct Kitchen Account",
    editKitchenSwitch: "Edit Kitchen Proof / Switch Role",
    kitchenStatus: "Kitchen Status",
    kitchenVerifiedDesc:
      "Kitchen verified. You can post and manage your tiffin plans.",
    kitchenRejectedDesc:
      "Account flagged during anti-broker check. Tiffin posting is restricted.",
    kitchenPendingDesc:
      "Kitchen and hygiene proof is under review. Listing creation unlocks once verified.",
    openTiffinConsole: "Open Tiffin Console",
    kitchenSnapshot: "Kitchen Verification Snapshot",
    realKitchenPledge: "Real Kitchen Pledge",
    hygieneRef: "Hygiene / FSSAI Ref",
    tiffinConsole: "Tiffin Console",
    tenantSpace: "Tenant Space",
    member: "Member",
    tenantHeroTitle: "Rooms straight from owners, no middlemen.",
    tenantHeroDesc:
      "Filter rooms by city and monthly budget, check rental terms in Deposit Shield, and try verified home tiffins before committing.",
    switchRoleProfile: "Switch Role / Profile",
    cityOrArea: "City or Area",
    searchPlaceholder: "Try Prayagraj, Sonbhadra, Varanasi, or Lucknow...",
    findRooms: "Find Rooms",
    budget: "Budget:",
    all: "All",
    under6k: "Under ₹6,000",
    mid6k12k: "₹6,000 – ₹12,000",
    above12k: "₹12,000+",
    spotlightOnly: "Spotlight only",
    verifiedFirst: "Verified first",
    rentLowHigh: "Rent: low to high",
    matchingRooms: "Matching Rooms",
    searching: "Searching...",
    found: "found",
    checkingRooms: "Checking available rooms...",
    noRoomsTitle: "No rooms matched this filter yet.",
    noRoomsDesc: "Try another city name or switch budget to All.",
    liveVideoVerified: "Live Video Verified",
    verifiedRoom: "Verified Room",
    listedRoom: "Listed Room",
    tenantRoomFallback: "Tenant Room",
    locationOnRequest: "Location shared on request",
    watchWalkthrough: "Watch Walkthrough",
    photosOnly: "Walkthrough pending",
    walkthroughTitle: "Room Video Walkthrough",
    noVideoTitle: "Walkthrough video not uploaded yet",
    noVideoDesc:
      "This listing does not have a playable video walkthrough yet. You can still review the room details or ask the owner directly.",
    closePreview: "Close Preview",
    card1Title: "Live Video Walkthroughs",
    card1Desc:
      "See room size, ventilation, and street approach before traveling or paying any token.",
    card2Title: "Deposit Shield & Lease Check",
    card2Desc:
      "Keep move-in photos on record and flag one-sided clauses before you sign.",
    openShield: "Open Deposit Shield",
    card3Title: "Ghar Ka Tiffin Nearby",
    card3Desc:
      "Pick local kitchens with 3-day trials so you taste the food before paying monthly.",
    browseTiffins: "Browse Tiffins",
  },
  hi: {
    preparing: "आपका वर्कस्पेस तैयार हो रहा है...",
    guestBadge: "सीधे मकान मालिक के कमरे और असली किचन • ज़ीरो ब्रोकरेज",
    guestTitle: "SahiThikana में प्रवेश के लिए अपना रोल चुनें।",
    guestDesc:
      "किरायेदारों को सत्यापित कमरे, साफ़ एग्रीमेंट और घर जैसा खाना मिलता है। मकान मालिक और टिफिन किचन लाइव होने से पहले एंटी-ब्रोकर जांच से गुजरते हैं।",
    tenant: "किरायेदार (Tenant)",
    tenantDesc:
      "शहर और बजट से कमरे खोजें, एग्रीमेंट जांचें और होम टिफिन बुक करें।",
    continueTenant: "किरायेदार के रूप में जारी रखें",
    owner: "मकान मालिक (Owner)",
    ownerDesc:
      "ओनरशिप और एंटी-ब्रोकर घोषणा के बाद सीधे अपने कमरे लिस्ट करें।",
    continueOwner: "ओनर के रूप में जारी रखें",
    tiffin: "टिफिन सेवा (Tiffin)",
    tiffinDesc:
      "3-दिन के ट्रायल और मासिक प्लान के साथ अपना असली होम किचन चलाएं।",
    continueTiffin: "टिफिन के रूप में जारी रखें",
    signInBtn: "लॉगिन / साइन अप स्क्रीन",
    installApp: "होम स्क्रीन पर SahiThikana जोड़ें →",
    ownerBadge: "ओनर डेस्क • सीधा प्रॉपर्टी प्रबंधन",
    hey: "नमस्ते",
    directOwnerAcc: "सीधा ओनर खाता",
    editProofSwitch: "प्रूफ बदलें / रोल बदलें",
    verification: "सत्यापन",
    ownerVerifiedDesc:
      "आपकी ओनर प्रोफाइल सत्यापित है। आप रूम लिस्टिंग जोड़ और अपडेट कर सकते हैं।",
    ownerRejectedDesc:
      "एंटी-ब्रोकर समीक्षा में यह खाता फ्लैग हुआ है। लिस्टिंग टूल बंद हैं।",
    ownerPendingDesc:
      "ओनरशिप और एंटी-ब्रोकर विवरण जांच में हैं। सत्यापन होते ही लिस्टिंग खुल जाएगी।",
    manageRooms: "कमरे मैनेज करें",
    lockedUntilVerified: "सत्यापन तक लॉक",
    ownerSnapshot: "खाता और प्रूफ विवरण",
    nonBrokerPledge: "नॉन-ब्रोकर शपथ",
    confirmed: "पुष्टि हुई",
    notConfirmed: "पुष्टि नहीं",
    ownershipRef: "ओनरशिप / आईडी संदर्भ",
    notProvided: "उपलब्ध नहीं",
    roomPublishing: "रूम पब्लिशिंग",
    active: "सक्रिय",
    awaitingVerification: "सत्यापन की प्रतीक्षा",
    kitchenBadge: "किचन डेस्क • सीधी टिफिन सेवा",
    directKitchenAcc: "सीधा किचन खाता",
    editKitchenSwitch: "किचन प्रूफ बदलें / रोल बदलें",
    kitchenStatus: "किचन स्थिति",
    kitchenVerifiedDesc:
      "किचन सत्यापित है। आप अपने टिफिन प्लान पोस्ट और मैनेज कर सकते हैं।",
    kitchenRejectedDesc:
      "एंटी-ब्रोकर जांच में खाता फ्लैग हुआ है। टिफिन पोस्टिंग सीमित है।",
    kitchenPendingDesc:
      "किचन और हाइजीन प्रूफ समीक्षा में है। सत्यापन के बाद लिस्टिंग खुल जाएगी।",
    openTiffinConsole: "टिफिन कंसोल खोलें",
    kitchenSnapshot: "किचन सत्यापन विवरण",
    realKitchenPledge: "असली किचन शपथ",
    hygieneRef: "हाइजीन / FSSAI संदर्भ",
    tiffinConsole: "टिफिन कंसोल",
    tenantSpace: "किरायेदार स्पेस",
    member: "सदस्य",
    tenantHeroTitle: "सीधे मकान मालिक से कमरे, बिना बिचौलिए के।",
    tenantHeroDesc:
      "शहर और मासिक बजट से कमरे फ़िल्टर करें, डिपॉज़िट सुरक्षा में किराये की शर्तें जांचें और पहले होम टिफिन ट्राय करें।",
    switchRoleProfile: "रोल / प्रोफाइल बदलें",
    cityOrArea: "शहर या इलाका",
    searchPlaceholder: "जैसे प्रयागराज, सोनभद्र, वाराणसी या लखनऊ...",
    findRooms: "कमरे खोजें",
    budget: "बजट:",
    all: "सभी",
    under6k: "₹6,000 से कम",
    mid6k12k: "₹6,000 – ₹12,000",
    above12k: "₹12,000+",
    spotlightOnly: "केवल स्पॉटलाइट",
    verifiedFirst: "पहले सत्यापित",
    rentLowHigh: "किराया: कम से अधिक",
    matchingRooms: "मिलते-जुलते कमरे",
    searching: "खोज जारी है...",
    found: "मिले",
    checkingRooms: "उपलब्ध कमरे देखे जा रहे हैं...",
    noRoomsTitle: "इस फ़िल्टर के लिए अभी कोई कमरा नहीं मिला।",
    noRoomsDesc: "कोई दूसरा शहर आज़माएं या बजट को 'सभी' पर रखें।",
    liveVideoVerified: "लाइव वीडियो सत्यापित",
    verifiedRoom: "सत्यापित कमरा",
    listedRoom: "लिस्टेड कमरा",
    tenantRoomFallback: "किराये का कमरा",
    locationOnRequest: "अनुरोध पर लोकेशन",
    watchWalkthrough: "वीडियो वॉकथ्रू देखें",
    photosOnly: "वॉकथ्रू अभी नहीं",
    walkthroughTitle: "कमरे का वीडियो वॉकथ्रू",
    noVideoTitle: "वॉकथ्रू वीडियो अभी अपलोड नहीं हुआ है",
    noVideoDesc:
      "इस लिस्टिंग के लिए अभी वीडियो वॉकथ्रू उपलब्ध नहीं है। आप विवरण देख सकते हैं या सीधे मालिक से पूछ सकते हैं।",
    closePreview: "प्रीव्यू बंद करें",
    card1Title: "लाइव वीडियो वॉकथ्रू",
    card1Desc:
      "टोकन देने या जाने से पहले कमरे का आकार, हवा-रोशनी और गली देखें।",
    card2Title: "डिपॉज़िट सुरक्षा और लीज़ जांच",
    card2Desc:
      "मूव-इन फोटो सुरक्षित रखें और साइन करने से पहले एकतरफ़ा शर्तें पकड़ें।",
    openShield: "डिपॉज़िट सुरक्षा खोलें",
    card3Title: "पास का घर जैसा टिफिन",
    card3Desc:
      "3-दिन के ट्रायल वाले किचन चुनें ताकि मासिक पेमेंट से पहले स्वाद जांच सकें।",
    browseTiffins: "टिफिन देखें",
  },
  mr: {
    preparing: "तुमचे वर्कस्पेस तयार होत आहे...",
    guestBadge: "थेट मालकांच्या रूम्स आणि खरे किचन • झिरो ब्रोकरेज",
    guestTitle: "SahiThikana मध्ये प्रवेशासाठी तुमची भूमिका निवडा.",
    guestDesc:
      "भाडेकरूंना सत्यापित रूम्स, स्पष्ट करार आणि घरगुती जेवण मिळते. मालक आणि टिफिन किचनची अँटी-ब्रोकर तपासणी केली जाते.",
    tenant: "भाडेकरू (Tenant)",
    tenantDesc: "शहर आणि बजेटनुसार रूम्स शोधा, करार तपासा आणि टिफिन बुक करा.",
    continueTenant: "भाडेकरू म्हणून पुढे जा",
    owner: "घरमालक (Owner)",
    ownerDesc: "मालकी हक्क आणि अँटी-ब्रोकर घोषणेनंतर थेट रूम्स लिस्ट करा.",
    continueOwner: "मालक म्हणून पुढे जा",
    tiffin: "टिफिन सेवा (Tiffin)",
    tiffinDesc: "३-दिवस ट्रायल आणि मासिक प्लॅनसह घरगुती किचन चालवा.",
    continueTiffin: "टिफिन म्हणून पुढे जा",
    signInBtn: "लॉगिन / साइन अप स्क्रीन",
    installApp: "होम स्क्रीनवर SahiThikana जोडा →",
    ownerBadge: "ओनर डेस्क • थेट प्रॉपर्टी व्यवस्थापन",
    hey: "नमस्कार",
    directOwnerAcc: "थेट मालक खाते",
    editProofSwitch: "पुरावा बदला / भूमिका बदला",
    verification: "पडताळणी",
    ownerVerifiedDesc:
      "तुमचे मालक प्रोफाइल सत्यापित आहे. तुम्ही रूम्स जोडू आणि अपडेट करू शकता.",
    ownerRejectedDesc:
      "अँटी-ब्रोकर तपासणीत हे खाते फ्लॅग झाले आहे. लिस्टिंग टूल्स बंद आहेत.",
    ownerPendingDesc:
      "तपशील तपासणीत आहेत. पडताळणीनंतर लिस्टिंग सुरू होईल.",
    manageRooms: "रूम्स व्यवस्थापित करा",
    lockedUntilVerified: "पडताळणीपर्यंत लॉक",
    ownerSnapshot: "खाते आणि पुरावा तपशील",
    nonBrokerPledge: "नॉन-ब्रोकर शपथ",
    confirmed: "निश्चित",
    notConfirmed: "निश्चित नाही",
    ownershipRef: "मालकी / आयडी संदर्भ",
    notProvided: "दिलेले नाही",
    roomPublishing: "रूम पब्लिशिंग",
    active: "सक्रिय",
    awaitingVerification: "पडताळणीची प्रतीक्षा",
    kitchenBadge: "किचन डेस्क • थेट टिफिन सेवा",
    directKitchenAcc: "थेट किचन खाते",
    editKitchenSwitch: "किचन पुरावा बदला / भूमिका बदला",
    kitchenStatus: "किचन स्थिती",
    kitchenVerifiedDesc: "किचन सत्यापित आहे. तुम्ही टिफिन प्लॅन व्यवस्थापित करू शकता.",
    kitchenRejectedDesc: "अँटी-ब्रोकर तपासणीत खाते फ्लॅग झाले आहे.",
    kitchenPendingDesc: "किचन पुरावा तपासणीत आहे.",
    openTiffinConsole: "टिफिन कन्सोल उघडा",
    kitchenSnapshot: "किचन पडताळणी तपशील",
    realKitchenPledge: "खरे किचन शपथ",
    hygieneRef: "स्वच्छता / FSSAI संदर्भ",
    tiffinConsole: "टिफिन कन्सोल",
    tenantSpace: "भाडेकरू स्पेस",
    member: "सदस्य",
    tenantHeroTitle: "थेट घरमालकाकडून रूम्स, मध्यस्थ नाहीत.",
    tenantHeroDesc:
      "शहर आणि मासिक बजेटनुसार रूम्स निवडा, डिपॉझिट सुरक्षा मध्ये करार तपासा आणि घरगुती टिफिन ट्राय करा.",
    switchRoleProfile: "भूमिका / प्रोफाइल बदला",
    cityOrArea: "शहर किंवा परिसर",
    searchPlaceholder: "उदा. प्रयागराज, सोनभद्र, वाराणसी किंवा लखनौ...",
    findRooms: "रूम्स शोधा",
    budget: "बजेट:",
    all: "सर्व",
    under6k: "₹6,000 पेक्षा कमी",
    mid6k12k: "₹6,000 – ₹12,000",
    above12k: "₹12,000+",
    spotlightOnly: "फक्त स्पॉटलाइट",
    verifiedFirst: "आधी सत्यापित",
    rentLowHigh: "भाडे: कमी ते जास्त",
    matchingRooms: "जुळणाऱ्या रूम्स",
    searching: "शोधत आहे...",
    found: "सापडले",
    checkingRooms: "उपलब्ध रूम्स तपासत आहे...",
    noRoomsTitle: "या फिल्टरसाठी अजून कोणतीही रूम सापडली नाही.",
    noRoomsDesc: "दुसरे शहर वापरून पहा किंवा बजेट 'सर्व' ठेवा.",
    liveVideoVerified: "लाइव्ह व्हिडिओ सत्यापित",
    verifiedRoom: "सत्यापित रूम",
    listedRoom: "लिस्टेड रूम",
    tenantRoomFallback: "भाड्याची रूम",
    locationOnRequest: "विनंतीनुसार ठिकाण",
    watchWalkthrough: "व्हिडिओ वॉकथ्रू पहा",
    photosOnly: "वॉकथ्रू बाकी",
    walkthroughTitle: "रूमचा व्हिडिओ वॉकथ्रू",
    noVideoTitle: "वॉकथ्रू व्हिडिओ अजून अपलोड केलेला नाही",
    noVideoDesc:
      "या रूमसाठी व्हिडिओ वॉकथ्रू अजून उपलब्ध नाही. तुम्ही इतर माहिती पाहू शकता किंवा थेट मालकाला विचारू शकता.",
    closePreview: "प्रीव्ह्यू बंद करा",
    card1Title: "लाइव्ह व्हिडिओ वॉकथ्रू",
    card1Desc: "प्रवास करण्यापूर्वी किंवा टोकन देण्यापूर्वी रूमचा आकार आणि परिसर पहा.",
    card2Title: "डिपॉझिट सुरक्षा आणि करार तपासणी",
    card2Desc: "मूव्ह-इन फोटो जतन करा आणि सही करण्यापूर्वी अटी तपासा.",
    openShield: "डिपॉझिट सुरक्षा उघडा",
    card3Title: "जवळचा घरगुती टिफिन",
    card3Desc: "मासिक पेमेंट करण्यापूर्वी ३-दिवसांच्या ट्रायलसह जेवण चाखून पहा.",
    browseTiffins: "टिफिन पहा",
  },
  bn: {
    preparing: "আপনার ওয়ার্কস্পেস প্রস্তুত হচ্ছে...",
    guestBadge: "সরাসরি মালিকের রুম ও আসল কিচেন • জিরো ব্রোকারেজ",
    guestTitle: "SahiThikana-এ প্রবেশ করতে আপনার রোল নির্বাচন করুন।",
    guestDesc:
      "ভাড়াটিয়ারা পান ভেরিফায়েড রুম, স্বচ্ছ চুক্তি ও ঘরের খাবার। মালিক ও টিফিন কিচেন লাইভ হওয়ার আগে অ্যান্টি-ব্রোকার যাচাই হয়।",
    tenant: "ভাড়াটিয়া (Tenant)",
    tenantDesc: "শহর ও বাজেট অনুযায়ী রুম খুঁজুন, চুক্তি দেখুন ও টিফিন বুক করুন।",
    continueTenant: "ভাড়াটিয়া হিসেবে চালিয়ে যান",
    owner: "বাড়ির মালিক (Owner)",
    ownerDesc: "মালিকানা ও অ্যান্টি-ব্রোকার ঘোষণার পর সরাসরি রুম লিস্ট করুন।",
    continueOwner: "মালিক হিসেবে চালিয়ে যান",
    tiffin: "টিফিন সার্ভিস (Tiffin)",
    tiffinDesc: "৩-দিনের ট্রায়াল ও মাসিক প্ল্যানে আপনার কিচেন চালান।",
    continueTiffin: "টিফিন হিসেবে চালিয়ে যান",
    signInBtn: "সাইন ইন / সাইন আপ স্ক্রিন",
    installApp: "হোম স্ক্রিনে SahiThikana যোগ করুন →",
    ownerBadge: "ওনার ডেস্ক • সরাসরি প্রপার্টি ম্যানেজমেন্ট",
    hey: "হ্যালো",
    directOwnerAcc: "সরাসরি মালিক অ্যাকাউন্ট",
    editProofSwitch: "প্রুফ বদলান / রোল বদলান",
    verification: "ভেরিফিকেশন",
    ownerVerifiedDesc: "আপনার প্রোফাইল ভেরিফায়েড। আপনি রুম লিস্ট করতে পারবেন।",
    ownerRejectedDesc: "অ্যান্টি-ব্রোকার যাচাইয়ে অ্যাকাউন্টটি ফ্ল্যাগ হয়েছে।",
    ownerPendingDesc: "তথ্য যাচাই চলছে। অনুমোদনের পর লিস্টিং চালু হবে।",
    manageRooms: "রুম পরিচালনা করুন",
    lockedUntilVerified: "ভেরিফাই না হওয়া পর্যন্ত লক",
    ownerSnapshot: "অ্যাকাউন্ট ও প্রুফ তথ্য",
    nonBrokerPledge: "নন-ব্রোকার অঙ্গীকার",
    confirmed: "নিশ্চিত",
    notConfirmed: "নিশ্চিত নয়",
    ownershipRef: "মালিকানা / আইডি তথ্য",
    notProvided: "দেওয়া হয়নি",
    roomPublishing: "রুম পাবলিশিং",
    active: "সক্রিয়",
    awaitingVerification: "যাচাইয়ের অপেক্ষায়",
    kitchenBadge: "কিচেন ডেস্ক • সরাসরি টিফিন সার্ভিস",
    directKitchenAcc: "সরাসরি কিচেন অ্যাকাউন্ট",
    editKitchenSwitch: "কিচেন প্রুফ বদলান / রোল বদলান",
    kitchenStatus: "কিচেন স্ট্যাটাস",
    kitchenVerifiedDesc: "কিচেন ভেরিফায়েড। আপনি টিফিন প্ল্যান পরিচালনা করতে পারেন।",
    kitchenRejectedDesc: "অ্যান্টি-ব্রোকার যাচাইয়ে অ্যাকাউন্টটি ফ্ল্যাগ হয়েছে।",
    kitchenPendingDesc: "কিচেন প্রুফ পর্যালোচনায় আছে।",
    openTiffinConsole: "টিফিন কনসোল খুলুন",
    kitchenSnapshot: "কিচেন ভেরিফিকেশন তথ্য",
    realKitchenPledge: "আসল কিচেন অঙ্গীকার",
    hygieneRef: "হাইজিন / FSSAI তথ্য",
    tiffinConsole: "টিফিন কনসোল",
    tenantSpace: "ভাড়াটিয়া স্পেস",
    member: "সদস্য",
    tenantHeroTitle: "সরাসরি মালিকের কাছ থেকে রুম, কোনো দালাল নেই।",
    tenantHeroDesc:
      "শহর ও মাসিক বাজেট অনুযায়ী রুম খুঁজুন, ডিপোজিট সুরক্ষায় শর্ত দেখুন এবং টিফিন ট্রাই করুন।",
    switchRoleProfile: "রোল / প্রোফাইল বদলান",
    cityOrArea: "শহর বা এলাকা",
    searchPlaceholder: "যেমন প্রয়াগরাজ, সোনভদ্র, বারাণসী বা লখনউ...",
    findRooms: "রুম খুঁজুন",
    budget: "বাজেট:",
    all: "সব",
    under6k: "₹6,000 এর নিচে",
    mid6k12k: "₹6,000 – ₹12,000",
    above12k: "₹12,000+",
    spotlightOnly: "শুধু স্পটলাইট",
    verifiedFirst: "আগে ভেরিফায়েড",
    rentLowHigh: "ভাড়া: কম থেকে বেশি",
    matchingRooms: "মিলে যাওয়া রুম",
    searching: "খোঁজা হচ্ছে...",
    found: "টি পাওয়া গেছে",
    checkingRooms: "উপলব্ধ রুম দেখা হচ্ছে...",
    noRoomsTitle: "এই ফিল্টারে এখনো কোনো রুম পাওয়া যায়নি।",
    noRoomsDesc: "অন্য শহর চেষ্টা করুন অথবা বাজেট 'সব' রাখুন।",
    liveVideoVerified: "লাইভ ভিডিও ভেরিফায়েড",
    verifiedRoom: "ভেরিফায়েড রুম",
    listedRoom: "লিস্টেড রুম",
    tenantRoomFallback: "ভাড়ার রুম",
    locationOnRequest: "অনুরোধে লোকেশন",
    watchWalkthrough: "ভিডিও ওয়াকথ্রু দেখুন",
    photosOnly: "ওয়াকথ্রু বাকি",
    walkthroughTitle: "রুম ভিডিও ওয়াকথ্রু",
    noVideoTitle: "ওয়াকথ্রু ভিডিও এখনো আপলোড হয়নি",
    noVideoDesc:
      "এই রুমের জন্য এখনো ভিডিও ওয়াকথ্রু নেই। আপনি বিবরণ দেখতে পারেন বা সরাসরি মালিককে জিজ্ঞেস করতে পারেন।",
    closePreview: "প্রিভিউ বন্ধ করুন",
    card1Title: "লাইভ ভিডিও ওয়াকথ্রু",
    card1Desc: "টোকেন দেওয়ার আগেই রুমের মাপ, আলো-বাতাস ও রাস্তা দেখে নিন।",
    card2Title: "ডিপোজিট সুরক্ষা ও লিজ চেক",
    card2Desc: "মুভ-ইন ছবি সংরক্ষণ করুন এবং সইয়ের আগেই একতরফা শর্ত ধরুন।",
    openShield: "ডিপোজিট সুরক্ষা খুলুন",
    card3Title: "কাছের ঘরের টিফিন",
    card3Desc: "মাসিক পেমেন্টের আগে ৩-দিনের ট্রায়াল নিয়ে খাবার পরখ করুন।",
    browseTiffins: "টিফিন দেখুন",
  },
  ta: {
    preparing: "உங்கள் பணிப்பக்கம் தயாராகிறது...",
    guestBadge: "நேரடி உரிமையாளர் அறைகள் & சமையலறைகள் • பூஜ்ஜிய தரகு",
    guestTitle: "SahiThikana-இல் நுழைய உங்கள் பங்கைத் தேர்ந்தெடுக்கவும்.",
    guestDesc:
      "வாடகைதாரர்களுக்கு சரிபார்க்கப்பட்ட அறைகள், நேர்மையான ஒப்பந்தங்கள் & வீட்டு உணவு கிடைக்கும்.",
    tenant: "வாடகைதாரர் (Tenant)",
    tenantDesc: "நகரம் மற்றும் பட்ஜெட் மூலம் அறைகளைத் தேடுங்கள், டிபன் பதிவு செய்யுங்கள்.",
    continueTenant: "வாடகைதாரராகத் தொடரவும்",
    owner: "உரிமையாளர் (Owner)",
    ownerDesc: "சரிபார்ப்பிற்குப் பிறகு உங்கள் அறைகளை நேரடியாகப் பட்டியலிடுங்கள்.",
    continueOwner: "உரிமையாளராகத் தொடரவும்",
    tiffin: "டிபன் சேவை (Tiffin)",
    tiffinDesc: "3-நாள் சோதனை மற்றும் மாதாந்திரத் திட்டங்களுடன் சமையலறையை நடத்துங்கள்.",
    continueTiffin: "டிபன் சேவையாகத் தொடரவும்",
    signInBtn: "உள்நுழைவு / பதிவு திரை",
    installApp: "முகப்புத் திரையில் SahiThikana சேர்க்கவும் →",
    ownerBadge: "உரிமையாளர் பிரிவு • நேரடி நிர்வாகம்",
    hey: "வணக்கம்",
    directOwnerAcc: "நேரடி உரிமையாளர் கணக்கு",
    editProofSwitch: "ஆதாரத்தை மாற்று / பங்கு மாற்று",
    verification: "சரிபார்ப்பு",
    ownerVerifiedDesc: "உங்கள் கணக்கு சரிபார்க்கப்பட்டது. அறைகளைச் சேர்க்கலாம்.",
    ownerRejectedDesc: "தரகு தடுப்பு ஆய்வில் கணக்கு நிறுத்தப்பட்டுள்ளது.",
    ownerPendingDesc: "ஆவணங்கள் ஆய்வில் உள்ளன.",
    manageRooms: "அறைகளை நிர்வகி",
    lockedUntilVerified: "சரிபார்க்கும் வரை பூட்டப்பட்டது",
    ownerSnapshot: "கணக்கு மற்றும் ஆதார விவரம்",
    nonBrokerPledge: "தரகு இல்லா உறுதிமொழி",
    confirmed: "உறுதி",
    notConfirmed: "உறுதி இல்லை",
    ownershipRef: "உரிமை / அடையாளக் குறிப்பு",
    notProvided: "வழங்கப்படவில்லை",
    roomPublishing: "அறை வெளியீடு",
    active: "செயலில்",
    awaitingVerification: "சரிபார்ப்பிற்காகக் காத்திருக்கிறது",
    kitchenBadge: "சமையலறை பிரிவு • நேரடி டிபன் சேவை",
    directKitchenAcc: "நேரடி சமையலறை கணக்கு",
    editKitchenSwitch: "ஆதாரம் மாற்று / பங்கு மாற்று",
    kitchenStatus: "சமையலறை நிலை",
    kitchenVerifiedDesc: "சமையலறை சரிபார்க்கப்பட்டது. திட்டங்களை நிர்வகிக்கலாம்.",
    kitchenRejectedDesc: "கணக்கு நிறுத்தப்பட்டுள்ளது.",
    kitchenPendingDesc: "சமையலறை ஆதாரம் ஆய்வில் உள்ளது.",
    openTiffinConsole: "டிபன் பிரிவைத் திற",
    kitchenSnapshot: "சமையலறை சரிபார்ப்பு விவரம்",
    realKitchenPledge: "உண்மையான சமையலறை உறுதி",
    hygieneRef: "சுகாதாரம் / FSSAI குறிப்பு",
    tiffinConsole: "டிபன் பிரிவு",
    tenantSpace: "வாடகைதாரர் இடம்",
    member: "உறுப்பினர்",
    tenantHeroTitle: "இடைத்தரகர்கள் இன்றி உரிமையாளர்களிடமிருந்து நேரடி அறைகள்.",
    tenantHeroDesc:
      "நகரம் மற்றும் பட்ஜெட் மூலம் அறைகளைத் தேடுங்கள், டெபாசிட் பாதுகாப்பில் விதிகளைச் சரிபாருங்கள்.",
    switchRoleProfile: "பங்கு / சுயவிவரத்தை மாற்று",
    cityOrArea: "நகரம் அல்லது பகுதி",
    searchPlaceholder: "உதா. பிரயாக்ராஜ், சோன்பத்ரா, வாரணாசி, லக்னோ...",
    findRooms: "அறைகளைத் தேடு",
    budget: "பட்ஜெட்:",
    all: "அனைத்தும்",
    under6k: "₹6,000 கீழ்",
    mid6k12k: "₹6,000 – ₹12,000",
    above12k: "₹12,000+",
    spotlightOnly: "ஸ்பாட்லைட் மட்டும்",
    verifiedFirst: "சரிபார்க்கப்பட்டவை முதலில்",
    rentLowHigh: "வாடகை: குறைவு முதல் அதிகம்",
    matchingRooms: "பொருந்தும் அறைகள்",
    searching: "தேடுகிறது...",
    found: "கிடைத்தன",
    checkingRooms: "அறைகளைச் சரிபார்க்கிறது...",
    noRoomsTitle: "இந்த வடிகட்டிக்கு அறைகள் எதுவும் இல்லை.",
    noRoomsDesc: "வேறு நகரத்தைத் தேடுங்கள் அல்லது பட்ஜெட்டை 'அனைத்தும்' என மாற்றவும்.",
    liveVideoVerified: "நேரடி வீடியோ சரிபார்க்கப்பட்டது",
    verifiedRoom: "சரிபார்க்கப்பட்ட அறை",
    listedRoom: "பட்டியலிடப்பட்ட அறை",
    tenantRoomFallback: "வாடகை அறை",
    locationOnRequest: "கோரிக்கையின் பேரில் இடம்",
    watchWalkthrough: "வீடியோ நடைப்பயணம் பார்க்க",
    photosOnly: "வீடியோ இல்லை",
    walkthroughTitle: "அறை வீடியோ நடைப்பயணம்",
    noVideoTitle: "வீடியோ இன்னும் பதிவேற்றப்படவில்லை",
    noVideoDesc:
      "இந்த அறைக்கான வீடியோ இன்னும் இல்லை. நீங்கள் மற்ற விவரங்களைப் பார்க்கலாம் அல்லது உரிமையாளரிடம் கேட்கலாம்.",
    closePreview: "மூடு",
    card1Title: "நேரடி வீடியோ நடைப்பயணம்",
    card1Desc: "பணம் செலுத்தும் முன் அறையின் அளவு மற்றும் சுற்றுப்புறத்தைப் பாருங்கள்.",
    card2Title: "டெபாசிட் பாதுகாப்பு & ஒப்பந்தச் சோதனை",
    card2Desc: "புகைப்படங்களைப் பாதுகாப்பாக வைத்து ஒப்பந்த விதிகளைச் சரிபாருங்கள்.",
    openShield: "டெபாசிட் பாதுகாப்பைத் திற",
    card3Title: "அருகிலுள்ள வீட்டு டிபன்",
    card3Desc: "மாதாந்திர கட்டணத்திற்கு முன் 3-நாள் சோதனையுடன் சுவைத்துப் பாருங்கள்.",
    browseTiffins: "டிபன் பார்க்க",
  },
  te: {
    preparing: "మీ వర్క్‌స్పేస్ సిద్ధమవుతోంది...",
    guestBadge: "నేరుగా యజమాని గదులు & నిజమైన వంటగదులు • జీరో బ్రోకరేజ్",
    guestTitle: "SahiThikana లోకి ప్రవేశించడానికి మీ పాత్రను ఎంచుకోండి.",
    guestDesc:
      "అద్దెదారులకు ధృవీకరించబడిన గదులు, స్పష్టమైన ఒప్పందాలు & ఇంటి భోజనం లభిస్తాయి.",
    tenant: "అద్దెదారు (Tenant)",
    tenantDesc: "నగరం & బడ్జెట్ ఆధారంగా గదులను వెతకండి, టిఫిన్ బుక్ చేయండి.",
    continueTenant: "అద్దెదారుగా కొనసాగండి",
    owner: "యజమాని (Owner)",
    ownerDesc: "ధృవీకరణ తర్వాత మీ గదులను నేరుగా జాబితా చేయండి.",
    continueOwner: "యజమానిగా కొనసాగండి",
    tiffin: "టిఫిన్ సర్వీస్ (Tiffin)",
    tiffinDesc: "3-రోజుల ట్రయల్ & నెలవారీ ప్లాన్‌లతో వంటగదిని నడపండి.",
    continueTiffin: "టిఫిన్‌గా కొనసాగండి",
    signInBtn: "సైన్ ఇన్ / సైన్ అప్ స్క్రీన్",
    installApp: "హోమ్ స్క్రీన్‌కు SahiThikana జోడించండి →",
    ownerBadge: "ఓనర్ డెస్క్ • నేరుగా ఆస్తి నిర్వహణ",
    hey: "నమస్కారం",
    directOwnerAcc: "నేరుగా యజమాని ఖాతా",
    editProofSwitch: "రుజువు మార్చు / పాత్ర మార్చు",
    verification: "ధృవీకరణ",
    ownerVerifiedDesc: "మీ ప్రొఫైల్ ధృవీకరించబడింది. గదులను జోడించవచ్చు.",
    ownerRejectedDesc: "యాంటీ-బ్రోకర్ తనిఖీలో ఖాతా ఫ్లాగ్ చేయబడింది.",
    ownerPendingDesc: "వివరాలు పరిశీలనలో ఉన్నాయి.",
    manageRooms: "గదులను నిర్వహించు",
    lockedUntilVerified: "ధృవీకరణ వరకు లాక్",
    ownerSnapshot: "ఖాతా & రుజువు వివరాలు",
    nonBrokerPledge: "నాన్-బ్రోకర్ ప్రతిజ్ఞ",
    confirmed: "ధృవీకరించబడింది",
    notConfirmed: "ధృవీకరించబడలేదు",
    ownershipRef: "యాజమాన్యం / ID సూచన",
    notProvided: "అందించబడలేదు",
    roomPublishing: "గది పబ్లిషింగ్",
    active: "యాక్టివ్",
    awaitingVerification: "ధృవీకరణ కోసం వేచి ఉంది",
    kitchenBadge: "కిచెన్ డెస్క్ • నేరుగా టిఫిన్ సర్వీస్",
    directKitchenAcc: "నేరుగా కిచెన్ ఖాతా",
    editKitchenSwitch: "కిచెన్ రుజువు మార్చు / పాత్ర మార్చు",
    kitchenStatus: "కిచెన్ స్థితి",
    kitchenVerifiedDesc: "వంటగది ధృవీకరించబడింది.",
    kitchenRejectedDesc: "ఖాతా ఫ్లాగ్ చేయబడింది.",
    kitchenPendingDesc: "వంటగది రుజువు పరిశీలనలో ఉంది.",
    openTiffinConsole: "టిఫిన్ కన్సోల్ తెరవండి",
    kitchenSnapshot: "కిచెన్ ధృవీకరణ వివరాలు",
    realKitchenPledge: "నిజమైన వంటగది ప్రతిజ్ఞ",
    hygieneRef: "పరిశుభ్రత / FSSAI సూచన",
    tiffinConsole: "టిఫిన్ కన్సోల్",
    tenantSpace: "అద్దెదారు స్పేస్",
    member: "సభ్యుడు",
    tenantHeroTitle: "మధ్యవర్తులు లేకుండా నేరుగా యజమానుల నుండి గదులు.",
    tenantHeroDesc:
      "నగరం & బడ్జెట్ ఆధారంగా గదులను వెతకండి, డిపాజిట్ రక్షణలో నిబంధనలు తనిఖీ చేయండి.",
    switchRoleProfile: "పాత్ర / ప్రొఫైల్ మార్చు",
    cityOrArea: "నగరం లేదా ప్రాంతం",
    searchPlaceholder: "ఉదా. ప్రయాగ్‌రాజ్, సోన్‌భద్ర, వారణాసి, లక్నో...",
    findRooms: "గదులను వెతకండి",
    budget: "బడ్జెట్:",
    all: "అన్నీ",
    under6k: "₹6,000 లోపు",
    mid6k12k: "₹6,000 – ₹12,000",
    above12k: "₹12,000+",
    spotlightOnly: "స్పాట్‌లైట్ మాత్రమే",
    verifiedFirst: "ధృవీకరించబడినవి ముందు",
    rentLowHigh: "అద్దె: తక్కువ నుండి ఎక్కువ",
    matchingRooms: "సరిపోలే గదులు",
    searching: "వెతుకుతోంది...",
    found: "దొరికాయి",
    checkingRooms: "గదులను తనిఖీ చేస్తోంది...",
    noRoomsTitle: "ఈ ఫిల్టర్‌కు గదులు దొరకలేదు.",
    noRoomsDesc: "మరొక నగరాన్ని ప్రయత్నించండి లేదా బడ్జెట్‌ను 'అన్నీ'కి మార్చండి.",
    liveVideoVerified: "లైవ్ వీడియో ధృవీకరించబడింది",
    verifiedRoom: "ధృవీకరించబడిన గది",
    listedRoom: "జాబితా చేసిన గది",
    tenantRoomFallback: "అద్దె గది",
    locationOnRequest: "అభ్యర్థనపై స్థానం",
    watchWalkthrough: "వీడియో వాక్‌త్రూ చూడండి",
    photosOnly: "వాక్‌త్రూ పెండింగ్",
    walkthroughTitle: "గది వీడియో వాక్‌త్రూ",
    noVideoTitle: "వాక్‌త్రూ వీడియో ఇంకా అప్‌లోడ్ చేయబడలేదు",
    noVideoDesc:
      "ఈ గదికి ఇంకా వీడియో లేదు. మీరు వివరాలను చూడవచ్చు లేదా యజమానిని నేరుగా అడగవచ్చు.",
    closePreview: "మూసివేయి",
    card1Title: "లైవ్ వీడియో వాక్‌త్రూలు",
    card1Desc: "డబ్బు చెల్లించే ముందు గది పరిమాణం & పరిసరాలను చూడండి.",
    card2Title: "డిపాజిట్ రక్షణ & లీజు చెక్",
    card2Desc: "మూవ్-ఇన్ ఫోటోలను భద్రపరచి ఒప్పంద నిబంధనలను తనిఖీ చేయండి.",
    openShield: "డిపాజిట్ రక్షణ తెరవండి",
    card3Title: "దగ్గరలోని ఇంటి టిఫిన్",
    card3Desc: "నెలవారీ చెల్లింపుకు ముందు 3-రోజుల ట్రయల్‌తో రుచి చూడండి.",
    browseTiffins: "టిఫిన్లు చూడండి",
  },
  kn: {
    preparing: "ನಿಮ್ಮ ವರ್ಕ್‌ಸ್ಪೇಸ್ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...",
    guestBadge: "ನೇರ ಮಾಲೀಕರ ರೂಮ್‌ಗಳು & ಅಡುಗೆಮನೆಗಳು • ಶೂನ್ಯ ಬ್ರೋಕರೇಜ್",
    guestTitle: "SahiThikana ಪ್ರವೇಶಿಸಲು ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆರಿಸಿ.",
    guestDesc:
      "ಬಾಡಿಗೆದಾರರಿಗೆ ದೃಢೀಕೃತ ರೂಮ್‌ಗಳು, ಸ್ಪಷ್ಟ ಒಪ್ಪಂದಗಳು & ಮನೆ ಊಟ ಸಿಗುತ್ತದೆ.",
    tenant: "ಬಾಡಿಗೆದಾರರು (Tenant)",
    tenantDesc: "ನಗರ & ಬಜೆಟ್ ಮೂಲಕ ರೂಮ್ ಹುಡುಕಿ, ಟಿಫಿನ್ ಬುಕ್ ಮಾಡಿ.",
    continueTenant: "ಬಾಡಿಗೆದಾರರಾಗಿ ಮುಂದುವರಿಯಿರಿ",
    owner: "ಮಾಲೀಕರು (Owner)",
    ownerDesc: "ಪರಿಶೀಲನೆಯ ನಂತರ ನಿಮ್ಮ ರೂಮ್‌ಗಳನ್ನು ನೇರವಾಗಿ ಸೇರಿಸಿ.",
    continueOwner: "ಮಾಲೀಕರಾಗಿ ಮುಂದುವರಿಯಿರಿ",
    tiffin: "ಟಿಫಿನ್ ಸೇವೆ (Tiffin)",
    tiffinDesc: "3-ದಿನದ ಟ್ರಯಲ್ & ಮಾಸಿಕ ಪ್ಲಾನ್‌ಗಳೊಂದಿಗೆ ಅಡುಗೆಮನೆ ನಡೆಸಿ.",
    continueTiffin: "ಟಿಫಿನ್ ಸೇವೆಯಾಗಿ ಮುಂದುವರಿಯಿರಿ",
    signInBtn: "ಸೈನ್ ಇನ್ / ಸೈನ್ ಅಪ್ ಪರದೆ",
    installApp: "ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ SahiThikana ಸೇರಿಸಿ →",
    ownerBadge: "ಮಾಲೀಕರ ಡೆಸ್ಕ್ • ನೇರ ಆಸ್ತಿ ನಿರ್ವಹಣೆ",
    hey: "ನಮಸ್ಕಾರ",
    directOwnerAcc: "ನೇರ ಮಾಲೀಕರ ಖಾತೆ",
    editProofSwitch: "ಪುರಾವೆ ಬದಲಾಯಿಸಿ / ಪಾತ್ರ ಬದಲಾಯಿಸಿ",
    verification: "ಪರಿಶೀಲನೆ",
    ownerVerifiedDesc: "ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ದೃಢೀಕರಿಸಲಾಗಿದೆ. ರೂಮ್ ಸೇರಿಸಬಹುದು.",
    ownerRejectedDesc: "ಖಾತೆಯನ್ನು ಫ್ಲ್ಯಾಗ್ ಮಾಡಲಾಗಿದೆ.",
    ownerPendingDesc: "ವಿವರಗಳು ಪರಿಶೀಲನೆಯಲ್ಲಿವೆ.",
    manageRooms: "ರೂಮ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
    lockedUntilVerified: "ಪರಿಶೀಲನೆವರೆಗೆ ಲಾಕ್",
    ownerSnapshot: "ಖಾತೆ & ಪುರಾವೆ ವಿವರ",
    nonBrokerPledge: "ನಾನ್-ಬ್ರೋಕರ್ ಪ್ರತಿಜ್ಞೆ",
    confirmed: "ದೃಢಪಟ್ಟಿದೆ",
    notConfirmed: "ದೃಢಪಟ್ಟಿಲ್ಲ",
    ownershipRef: "ಮಾಲೀಕತ್ವ / ID ಉಲ್ಲೇಖ",
    notProvided: "ನೀಡಿಲ್ಲ",
    roomPublishing: "ರೂಮ್ ಪಬ್ಲಿಶಿಂಗ್",
    active: "ಸಕ್ರಿಯ",
    awaitingVerification: "ಪರಿಶೀಲನೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ",
    kitchenBadge: "ಕಿಚನ್ ಡೆಸ್ಕ್ • ನೇರ ಟಿಫಿನ್ ಸೇವೆ",
    directKitchenAcc: "ನೇರ ಕಿಚನ್ ಖಾತೆ",
    editKitchenSwitch: "ಪುರಾವೆ ಬದಲಾಯಿಸಿ / ಪಾತ್ರ ಬದಲಾಯಿಸಿ",
    kitchenStatus: "ಕಿಚನ್ ಸ್ಥಿತಿ",
    kitchenVerifiedDesc: "ಅಡುಗೆಮನೆ ದೃಢೀಕರಿಸಲಾಗಿದೆ.",
    kitchenRejectedDesc: "ಖಾತೆಯನ್ನು ಫ್ಲ್ಯಾಗ್ ಮಾಡಲಾಗಿದೆ.",
    kitchenPendingDesc: "ಪುರಾವೆ ಪರಿಶೀಲನೆಯಲ್ಲಿ ಇದೆ.",
    openTiffinConsole: "ಟಿಫಿನ್ ಕನ್ಸೋಲ್ ತೆರೆಯಿರಿ",
    kitchenSnapshot: "ಕಿಚನ್ ಪರಿಶೀಲನೆ ವಿವರ",
    realKitchenPledge: "ನಿಜವಾದ ಕಿಚನ್ ಪ್ರತಿಜ್ಞೆ",
    hygieneRef: "ಸ್ವಚ್ಛತೆ / FSSAI ಉಲ್ಲೇಖ",
    tiffinConsole: "ಟಿಫಿನ್ ಕನ್ಸೋಲ್",
    tenantSpace: "ಬಾಡಿಗೆದಾರರ ಸ್ಪೇಸ್",
    member: "ಸದಸ್ಯ",
    tenantHeroTitle: "ಮಧ್ಯವರ್ತಿಗಳಿಲ್ಲದೆ ನೇರವಾಗಿ ಮಾಲೀಕರಿಂದ ರೂಮ್‌ಗಳು.",
    tenantHeroDesc:
      "ನಗರ & ಬಜೆಟ್ ಮೂಲಕ ರೂಮ್‌ಗಳನ್ನು ಹುಡುಕಿ, ಠೇವಣಿ ಸುರಕ್ಷತೆಯಲ್ಲಿ ನಿಯಮಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
    switchRoleProfile: "ಪಾತ್ರ / ಪ್ರೊಫೈಲ್ ಬದಲಾಯಿಸಿ",
    cityOrArea: "ನಗರ ಅಥವಾ ಪ್ರದೇಶ",
    searchPlaceholder: "ಉದಾ. ಪ್ರಯಾಗ್‌ರಾಜ್, ಸೋನ್‌ಭದ್ರ, ವಾರಣಾಸಿ, ಲಕ್ನೋ...",
    findRooms: "ರೂಮ್ ಹುಡುಕಿ",
    budget: "ಬಜೆಟ್:",
    all: "ಎಲ್ಲಾ",
    under6k: "₹6,000 ಒಳಗೆ",
    mid6k12k: "₹6,000 – ₹12,000",
    above12k: "₹12,000+",
    spotlightOnly: "ಸ್ಪಾಟ್‌ಲೈಟ್ ಮಾತ್ರ",
    verifiedFirst: "ದೃಢೀಕೃತ ಮೊದಲು",
    rentLowHigh: "ಬಾಡಿಗೆ: ಕಡಿಮೆಯಿಂದ ಹೆಚ್ಚು",
    matchingRooms: "ಹೊಂದಾಣಿಕೆಯ ರೂಮ್‌ಗಳು",
    searching: "ಹುಡುಕುತ್ತಿದೆ...",
    found: "ಸಿಕ್ಕಿವೆ",
    checkingRooms: "ಲಭ್ಯವಿರುವ ರೂಮ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
    noRoomsTitle: "ಈ ಫಿಲ್ಟರ್‌ಗೆ ಯಾವುದೇ ರೂಮ್ ಸಿಗಲಿಲ್ಲ.",
    noRoomsDesc: "ಬೇರೆ ನಗರ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಬಜೆಟ್ 'ಎಲ್ಲಾ' ಎಂದು ಬದಲಿಸಿ.",
    liveVideoVerified: "ಲೈವ್ ವೀಡಿಯೊ ದೃಢೀಕೃತ",
    verifiedRoom: "ದೃಢೀಕೃತ ರೂಮ್",
    listedRoom: "ಪಟ್ಟಿ ಮಾಡಿದ ರೂಮ್",
    tenantRoomFallback: "ಬಾಡಿಗೆ ರೂಮ್",
    locationOnRequest: "ವಿನಂತಿಯ ಮೇರೆಗೆ ಸ್ಥಳ",
    watchWalkthrough: "ವೀಡಿಯೊ ವಾಕ್‌ಥ್ರೂ ನೋಡಿ",
    photosOnly: "ವಾಕ್‌ಥ್ರೂ ಬಾಕಿ",
    walkthroughTitle: "ರೂಮ್ ವೀಡಿಯೊ ವಾಕ್‌ಥ್ರೂ",
    noVideoTitle: "ವಾಕ್‌ಥ್ರೂ ವೀಡಿಯೊ ಇನ್ನೂ ಅಪ್‌ಲೋಡ್ ಆಗಿಲ್ಲ",
    noVideoDesc:
      "ಈ ರೂಮ್‌ಗೆ ವೀಡಿಯೊ ಇನ್ನೂ ಲಭ್ಯವಿಲ್ಲ. ನೀವು ವಿವರಗಳನ್ನು ನೋಡಬಹುದು ಅಥವಾ ಮಾಲೀಕರನ್ನು ಕೇಳಬಹುದು.",
    closePreview: "ಮುಚ್ಚಿ",
    card1Title: "ಲೈವ್ ವೀಡಿಯೊ ವಾಕ್‌ಥ್ರೂ",
    card1Desc: "ಹಣ ನೀಡುವ ಮೊದಲು ರೂಮ್ ಗಾತ್ರ ಮತ್ತು ಪರಿಸರ ನೋಡಿ.",
    card2Title: "ಠೇವಣಿ ಸುರಕ್ಷತೆ & ಒಪ್ಪಂದ ಪರಿಶೀಲನೆ",
    card2Desc: "ಮೂವ್-ಇನ್ ಫೋಟೋಗಳನ್ನು ಉಳಿಸಿ ಮತ್ತು ನಿಯಮಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
    openShield: "ಠೇವಣಿ ಸುರಕ್ಷತೆ ತೆರೆಯಿರಿ",
    card3Title: "ಹತ್ತಿರದ ಮನೆ ಟಿಫಿನ್",
    card3Desc: "ಮಾಸಿಕ ಪಾವತಿಗೆ ಮೊದಲು 3-ದಿನದ ಟ್ರಯಲ್‌ನೊಂದಿಗೆ ರುಚಿ ನೋಡಿ.",
    browseTiffins: "ಟಿಫಿನ್ ನೋಡಿ",
  },
};

function resolveLang(raw: unknown): SupportedLang {
  if (typeof raw !== "string") return "en";
  const code = raw.trim().toLowerCase().slice(0, 2) as SupportedLang;
  return code in HOME_COPY ? code : "en";
}

function normalizeRole(raw: string | null | undefined): UserRole {
  if (raw === "owner" || raw === "tiffin" || raw === "tenant") {
    return raw;
  }
  return "tenant";
}

function normalizeVerification(
  raw: string | null | undefined,
  role: UserRole
): VerificationStatus {
  if (
    raw === "verified" ||
    raw === "rejected_broker" ||
    raw === "pending_verification"
  ) {
    return raw;
  }
  return role === "tenant" ? "verified" : "pending_verification";
}

function getPropertyVideoUrl(prop: PropertyItem): string {
  if (typeof prop.videoUrl === "string" && prop.videoUrl.trim()) {
    return prop.videoUrl.trim();
  }
  if (typeof prop.walkthroughUrl === "string" && prop.walkthroughUrl.trim()) {
    return prop.walkthroughUrl.trim();
  }
  return "";
}

function isLiveVideoVerified(prop: PropertyItem): boolean {
  if (prop.videoCaptureMode === "live_camera") {
    return true;
  }
  if (prop.videoCaptureMode === "gallery") {
    return false;
  }
  return Boolean(
    prop.videoVerified || getPropertyVideoUrl(prop) || prop.isVerified
  );
}

export default function HomePage() {
  const { lang } = useLang();
  const copy = HOME_COPY[resolveLang(lang)];

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [cityQuery, setCityQuery] = useState("");
  const [budgetTier, setBudgetTier] = useState<BudgetTier>("all");
  const [boostedOnly, setBoostedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<"verified" | "rent_asc">(
    "verified"
  );

  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [loadingProps, setLoadingProps] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [previewProp, setPreviewProp] = useState<PropertyItem | null>(null);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const res = await fetch("/api/auth", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json()) as { user?: SessionUser | null };
        if (!active) return;
        if (data.user && data.user.phone) {
          setSessionUser(data.user);
        } else {
          setSessionUser(null);
        }
      } catch {
        if (active) setSessionUser(null);
      } finally {
        if (active) setAuthChecked(true);
      }
    }

    void checkSession();

    const onAuthChange = () => {
      void checkSession();
    };
    window.addEventListener("sahithikana-auth-change", onAuthChange);
    return () => {
      active = false;
      window.removeEventListener("sahithikana-auth-change", onAuthChange);
    };
  }, []);

  async function runPropertySearch(
    e?: React.FormEvent,
    overrides?: { budget?: BudgetTier }
  ) {
    if (e) e.preventDefault();
    setLoadingProps(true);
    setHasSearched(true);

    const activeBudget = overrides?.budget ?? budgetTier;

    try {
      const params = new URLSearchParams();
      if (cityQuery.trim()) params.set("city", cityQuery.trim());
      if (activeBudget !== "all") params.set("budget", activeBudget);
      if (boostedOnly) params.set("boosted", "true");
      params.set("sort", sortOrder);
      params.set("limit", "20");

      const res = await fetch(`/api/properties?${params.toString()}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        setProperties([]);
        setLoadingProps(false);
        return;
      }
      const data = (await res.json()) as {
        properties?: PropertyItem[];
        items?: PropertyItem[];
      };
      const rows = Array.isArray(data.properties)
        ? data.properties
        : Array.isArray(data.items)
        ? data.items
        : [];
      setProperties(rows);
    } catch {
      setProperties([]);
    } finally {
      setLoadingProps(false);
    }
  }

  const isLoggedIn = Boolean(sessionUser && sessionUser.phone);
  const activeRole: UserRole = normalizeRole(sessionUser?.role);
  const verificationStatus: VerificationStatus = normalizeVerification(
    sessionUser?.verificationStatus,
    activeRole
  );

  if (!authChecked) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-12">
        <div className="rounded-3xl border border-stone-200 bg-white/90 p-8 text-center text-sm font-medium text-stone-600 shadow-xs">
          {copy.preparing}
        </div>
      </main>
    );
  }

  // 1. Guest Entry: Clean 3-Role Sign-In / Sign-Up Before Workspace
  if (!isLoggedIn) {
    return (
      <main className="max-w-6xl mx-auto px-4 py-6 sm:py-12 space-y-6">
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-teal-950 to-emerald-950 text-white p-6 sm:p-11 shadow-2xl border border-white/10 space-y-8">
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />

          <div className="relative space-y-3.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold bg-emerald-400/15 border border-emerald-300/25 px-3.5 py-1.5 rounded-full text-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              {copy.guestBadge}
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              {copy.guestTitle}
            </h1>
            <p className="text-xs sm:text-base text-slate-300 leading-relaxed">
              {copy.guestDesc}
            </p>
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/login?role=tenant"
              className="group rounded-2xl bg-white text-slate-900 hover:-translate-y-1 hover:shadow-2xl p-5 transition-all space-y-2.5 ring-1 ring-white/20"
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold">{copy.tenant}</span>
                <span className="w-9 h-9 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center group-hover:bg-teal-900 group-hover:text-white transition">
                  <UserCheck className="w-4 h-4" />
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {copy.tenantDesc}
              </p>
              <div className="inline-flex items-center gap-1 text-xs font-extrabold text-teal-800 pt-1">
                {copy.continueTenant}{" "}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>

            <Link
              href="/login?role=owner"
              className="group rounded-2xl bg-white text-slate-900 hover:-translate-y-1 hover:shadow-2xl p-5 transition-all space-y-2.5 ring-1 ring-white/20"
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold">{copy.owner}</span>
                <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center group-hover:bg-emerald-900 group-hover:text-white transition">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {copy.ownerDesc}
              </p>
              <div className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 pt-1">
                {copy.continueOwner}{" "}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>

            <Link
              href="/login?role=tiffin"
              className="group rounded-2xl bg-white text-slate-900 hover:-translate-y-1 hover:shadow-2xl p-5 transition-all space-y-2.5 ring-1 ring-white/20"
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold">{copy.tiffin}</span>
                <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-700 flex items-center justify-center group-hover:bg-orange-600 group-hover:text-white transition">
                  <UtensilsCrossed className="w-4 h-4" />
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {copy.tiffinDesc}
              </p>
              <div className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-700 pt-1">
                {copy.continueTiffin}{" "}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </div>

          <div className="relative flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-white/15">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 shadow-lg shadow-amber-500/20 transition"
              >
                <LogIn className="w-4 h-4" />
                {copy.signInBtn}
              </Link>
              <span className="text-[11px] font-semibold text-emerald-200/90">
                0% Brokerage • Live Geo-Camera • Deposit Shield
              </span>
            </div>
            <Link
              href="/install"
              className="text-xs font-bold text-emerald-200 hover:text-white underline underline-offset-4"
            >
              {copy.installApp}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // 2. Property Owner Workspace (Role-Isolated)
  if (activeRole === "owner") {
    const canListRooms = verificationStatus === "verified";
    return (
      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-stone-950 via-teal-950 to-emerald-950 text-white p-6 sm:p-8 shadow-lg border border-white/10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-emerald-200">
                <Building2 className="w-3.5 h-3.5 text-emerald-300" />
                {copy.ownerBadge}
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
                {copy.hey} {sessionUser?.name || copy.owner}
              </h1>
              <p className="text-xs sm:text-sm text-stone-300">
                {sessionUser?.businessOrKitchenName
                  ? `${sessionUser.businessOrKitchenName}`
                  : copy.directOwnerAcc}{" "}
                {sessionUser?.serviceArea ? `• ${sessionUser.serviceArea}` : ""}
              </p>
            </div>

            <Link
              href="/login?role=owner"
              className="inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-3.5 py-2 self-start transition"
            >
              {copy.editProofSwitch}
            </Link>
          </div>

          <div
            className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              verificationStatus === "verified"
                ? "bg-emerald-950/60 border-emerald-400/35 text-emerald-100"
                : verificationStatus === "rejected_broker"
                ? "bg-red-950/65 border-red-400/35 text-red-100"
                : "bg-amber-950/55 border-amber-400/35 text-amber-100"
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              {verificationStatus === "verified" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              )}
              <div>
                <span className="font-extrabold uppercase tracking-wide">
                  {copy.verification}: {verificationStatus}
                </span>
                <p className="text-xs opacity-90 mt-0.5">
                  {verificationStatus === "verified"
                    ? copy.ownerVerifiedDesc
                    : verificationStatus === "rejected_broker"
                    ? copy.ownerRejectedDesc
                    : copy.ownerPendingDesc}
                </p>
              </div>
            </div>

            {canListRooms ? (
              <Link
                href="/owner/list"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs px-4 py-2.5 shrink-0 transition"
              >
                {copy.manageRooms} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold px-3.5 py-2 shrink-0">
                <Lock className="w-3.5 h-3.5" />
                {copy.lockedUntilVerified}
              </span>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3 shadow-xs">
          <h2 className="text-base font-extrabold text-stone-900">
            {copy.ownerSnapshot}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                {copy.nonBrokerPledge}
              </div>
              <div className="text-stone-900 font-extrabold mt-1">
                {sessionUser?.nonBrokerDeclared
                  ? copy.confirmed
                  : copy.notConfirmed}
              </div>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                {copy.ownershipRef}
              </div>
              <div className="text-stone-900 font-extrabold mt-1 truncate">
                {sessionUser?.verificationProof || copy.notProvided}
              </div>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                {copy.roomPublishing}
              </div>
              <div className="text-stone-900 font-extrabold mt-1">
                {canListRooms ? copy.active : copy.awaitingVerification}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // 3. Tiffin Service Workspace (Role-Isolated)
  if (activeRole === "tiffin") {
    const canManageTiffin = verificationStatus === "verified";
    return (
      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-stone-950 via-orange-950 to-amber-950 text-white p-6 sm:p-8 shadow-lg border border-white/10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-amber-200">
                <UtensilsCrossed className="w-3.5 h-3.5 text-amber-300" />
                {copy.kitchenBadge}
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
                {copy.hey} {sessionUser?.name || copy.tiffin}
              </h1>
              <p className="text-xs sm:text-sm text-stone-300">
                {sessionUser?.businessOrKitchenName
                  ? `${sessionUser.businessOrKitchenName}`
                  : copy.directKitchenAcc}{" "}
                {sessionUser?.serviceArea ? `• ${sessionUser.serviceArea}` : ""}
              </p>
            </div>

            <Link
              href="/login?role=tiffin"
              className="inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-3.5 py-2 self-start transition"
            >
              {copy.editKitchenSwitch}
            </Link>
          </div>

          <div
            className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              verificationStatus === "verified"
                ? "bg-emerald-950/55 border-emerald-400/35 text-emerald-100"
                : verificationStatus === "rejected_broker"
                ? "bg-red-950/65 border-red-400/35 text-red-100"
                : "bg-amber-950/55 border-amber-400/35 text-amber-100"
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              {verificationStatus === "verified" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              )}
              <div>
                <span className="font-extrabold uppercase tracking-wide">
                  {copy.kitchenStatus}: {verificationStatus}
                </span>
                <p className="text-xs opacity-90 mt-0.5">
                  {verificationStatus === "verified"
                    ? copy.kitchenVerifiedDesc
                    : verificationStatus === "rejected_broker"
                    ? copy.kitchenRejectedDesc
                    : copy.kitchenPendingDesc}
                </p>
              </div>
            </div>

            {canManageTiffin ? (
              <Link
                href="/tiffin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs px-4 py-2.5 shrink-0 transition"
              >
                {copy.openTiffinConsole} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold px-3.5 py-2 shrink-0">
                <Lock className="w-3.5 h-3.5" />
                {copy.lockedUntilVerified}
              </span>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3 shadow-xs">
          <h2 className="text-base font-extrabold text-stone-900">
            {copy.kitchenSnapshot}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                {copy.realKitchenPledge}
              </div>
              <div className="text-stone-900 font-extrabold mt-1">
                {sessionUser?.nonBrokerDeclared
                  ? copy.confirmed
                  : copy.notConfirmed}
              </div>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                {copy.hygieneRef}
              </div>
              <div className="text-stone-900 font-extrabold mt-1 truncate">
                {sessionUser?.verificationProof || copy.notProvided}
              </div>
            </div>
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div className="text-stone-500 font-semibold">
                {copy.tiffinConsole}
              </div>
              <div className="text-stone-900 font-extrabold mt-1">
                {canManageTiffin ? copy.active : copy.awaitingVerification}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // 4. Tenant Workspace (Role-Isolated)
  const previewVideoUrl = previewProp ? getPropertyVideoUrl(previewProp) : "";

  return (
    <main className="max-w-6xl mx-auto px-4 py-5 sm:py-9 space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-teal-950 to-emerald-950 text-white p-5 sm:p-10 shadow-2xl border border-white/10 space-y-6">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold bg-white/10 border border-white/15 px-3.5 py-1.5 rounded-full text-emerald-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              {copy.tenantSpace} • {sessionUser?.name || copy.member}
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              {copy.tenantHeroTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {copy.tenantHeroDesc}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold text-emerald-200">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 border border-emerald-300/20 px-2.5 py-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                0% Brokerage
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 border border-emerald-300/20 px-2.5 py-1">
                <Video className="w-3.5 h-3.5 text-emerald-300" />
                Live Geo-Camera
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 border border-emerald-300/20 px-2.5 py-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                Direct Verified Owners
              </span>
            </div>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold px-3.5 py-2 self-start backdrop-blur-xs transition"
          >
            {copy.switchRoleProfile}
          </Link>
        </div>

        <form
          onSubmit={runPropertySearch}
          className="relative rounded-2xl bg-white/95 backdrop-blur-md text-slate-900 p-4 sm:p-6 shadow-2xl ring-1 ring-black/5 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-9 relative">
              <label
                htmlFor="home-city-search"
                className="block text-xs font-extrabold text-slate-700 mb-1.5"
              >
                {copy.cityOrArea}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-teal-800 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="home-city-search"
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15 focus:outline-none rounded-xl pl-10 pr-4 py-3 text-sm font-medium text-slate-900 transition"
                />
              </div>
            </div>

            <div className="md:col-span-3 md:self-end">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-extrabold text-sm py-3 px-5 shadow-md shadow-orange-600/20 transition cursor-pointer"
              >
                <Search className="w-4 h-4" />
                {copy.findRooms}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-extrabold text-slate-600 mr-1">{copy.budget}</span>
              {(
                [
                  { id: "all", label: copy.all },
                  { id: "local", label: copy.under6k },
                  { id: "plus", label: copy.mid6k12k },
                  { id: "select", label: copy.above12k },
                ] as { id: BudgetTier; label: string }[]
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => {
                    setBudgetTier(tier.id);
                    void runPropertySearch(undefined, { budget: tier.id });
                  }}
                  className={`rounded-full px-3.5 py-1.5 font-extrabold transition cursor-pointer ${
                    budgetTier === tier.id
                      ? "bg-teal-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/80 px-3 py-1.5 font-bold text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={boostedOnly}
                  onChange={(e) => setBoostedOnly(e.target.checked)}
                  className="rounded border-amber-400 text-amber-600"
                />
                {copy.spotlightOnly}
              </label>

              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) =>
                    prev === "verified" ? "rent_asc" : "verified"
                  )
                }
                className="rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-1.5 font-extrabold text-slate-700 transition cursor-pointer"
              >
                {sortOrder === "verified"
                  ? copy.verifiedFirst
                  : copy.rentLowHigh}
              </button>
            </div>
          </div>
        </form>
      </section>

      {hasSearched && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-extrabold text-stone-900">
              {copy.matchingRooms}{" "}
              {cityQuery.trim() ? `"${cityQuery.trim()}"` : ""}
            </h2>
            <span className="text-xs font-bold text-stone-500">
              {loadingProps
                ? copy.searching
                : `${properties.length} ${copy.found}`}
            </span>
          </div>

          {loadingProps ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
              {copy.checkingRooms}
            </div>
          ) : properties.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center space-y-2">
              <p className="text-sm font-bold text-stone-800">
                {copy.noRoomsTitle}
              </p>
              <p className="text-xs text-stone-600">{copy.noRoomsDesc}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties.map((prop) => {
                const videoVerified = isLiveVideoVerified(prop);
                const cardVideoUrl = getPropertyVideoUrl(prop);
                const hasPlayableVideo = Boolean(cardVideoUrl);
                return (
                  <article
                    key={prop._id}
                    className="group overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm hover:-translate-y-1 hover:shadow-xl hover:border-teal-600/40 transition-all duration-300 flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950">
                        {cardVideoUrl ? (
                          <video
                            src={cardVideoUrl}
                            preload="metadata"
                            muted
                            playsInline
                            className="h-full w-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500 pointer-events-none"
                          />
                        ) : (
                          <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 text-slate-300">
                            <Video className="w-8 h-8 text-emerald-300/80" />
                            <span className="text-[11px] font-bold tracking-wide uppercase text-slate-300/80">
                              {copy.photosOnly}
                            </span>
                          </div>
                        )}

                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-slate-950/35" />

                        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center gap-1.5">
                          {prop.isBoosted && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-slate-950 bg-amber-400 px-2.5 py-0.5 rounded-full shadow-xs">
                              Spotlight
                            </span>
                          )}
                          <span className="text-[11px] font-extrabold text-teal-950 bg-white/95 backdrop-blur-xs px-2.5 py-0.5 rounded-full shadow-xs">
                            {prop.isVerified
                              ? copy.verifiedRoom
                              : copy.listedRoom}
                          </span>
                        </div>

                        {hasPlayableVideo && (
                          <button
                            type="button"
                            onClick={() => setPreviewProp(prop)}
                            aria-label={copy.watchWalkthrough}
                            className="absolute inset-0 flex items-center justify-center cursor-pointer"
                          >
                            <span className="h-12 w-12 rounded-full bg-white/95 text-teal-900 shadow-xl ring-4 ring-black/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <PlayCircle className="w-6 h-6 text-teal-800" />
                            </span>
                          </button>
                        )}

                        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 pointer-events-none">
                          <div>
                            {videoVerified && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-white bg-emerald-600/95 backdrop-blur-xs px-2.5 py-1 rounded-full shadow-xs">
                                <Video className="w-3 h-3" />
                                {prop.videoCaptureMode === "live_camera"
                                  ? "Live Geo-Camera"
                                  : copy.liveVideoVerified}
                              </span>
                            )}
                          </div>
                          {typeof prop.rent === "number" && (
                            <span className="rounded-xl bg-slate-950/90 backdrop-blur-md border border-white/15 px-3 py-1 text-sm font-black text-white shadow-lg">
                              ₹{prop.rent.toLocaleString("en-IN")}
                              <span className="text-[11px] font-semibold text-slate-300">/mo</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-5 pb-3 space-y-1.5">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-teal-800">
                          0% Brokerage • Direct Owner
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 line-clamp-1">
                          <Link href={`/property/${prop._id}`} className="hover:text-teal-800 transition">
                            {prop.title || copy.tenantRoomFallback}
                          </Link>
                        </h3>
                        <p className="text-xs font-medium text-slate-600 line-clamp-1">
                          {[prop.locality, prop.city].filter(Boolean).join(", ") ||
                            copy.locationOnRequest}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPreviewProp(prop)}
                        className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-xl transition cursor-pointer ${
                          hasPlayableVideo
                            ? "bg-teal-900 text-white hover:bg-teal-800 shadow-xs"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        {hasPlayableVideo
                          ? copy.watchWalkthrough
                          : copy.photosOnly}
                      </button>
                      <Link
                        href={`/property/${prop._id}`}
                        className="inline-flex items-center gap-1 text-xs font-extrabold px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100 transition"
                      >
                        View Details
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 space-y-3 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-100 text-teal-900 flex items-center justify-center border border-teal-200/60">
            <Video className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">
            {copy.card1Title}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {copy.card1Desc}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 space-y-3 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-50 to-yellow-100 text-amber-800 flex items-center justify-center border border-amber-200/60">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">
            {copy.card2Title}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {copy.card2Desc}
          </p>
          <Link
            href="/vault"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-teal-900 hover:underline pt-1"
          >
            {copy.openShield} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 space-y-3 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-100 text-orange-700 flex items-center justify-center border border-orange-200/60">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">
            {copy.card3Title}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {copy.card3Desc}
          </p>
          <Link
            href="/tiffin"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-700 hover:underline pt-1"
          >
            {copy.browseTiffins} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {previewProp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-stone-200 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-stone-900">
                  {copy.walkthroughTitle}
                </h3>
                <p className="text-xs text-stone-500">
                  {previewProp.title || copy.tenantRoomFallback}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProp(null)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                aria-label={copy.closePreview}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5">
              {previewVideoUrl ? (
                <video
                  src={previewVideoUrl}
                  controls
                  playsInline
                  className="w-full rounded-xl bg-black max-h-80"
                />
              ) : (
                <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-8 text-center space-y-2">
                  <Video className="w-8 h-8 text-stone-400 mx-auto" />
                  <p className="text-sm font-bold text-stone-800">
                    {copy.noVideoTitle}
                  </p>
                  <p className="text-xs text-stone-600">{copy.noVideoDesc}</p>
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewProp(null)}
                  className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 cursor-pointer"
                >
                  {copy.closePreview}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}