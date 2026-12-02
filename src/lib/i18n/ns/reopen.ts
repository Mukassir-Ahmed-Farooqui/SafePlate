import type { Locale } from "../dictionaries";

/** Owner-uploaded suspension-revocation orders and the inspector/admin decision on them. */
const en = {
  ownerTitle: "Reopening after a suspension?",
  ownerLead:
    "Upload the authority's order revoking the suspension. An inspector or admin checks it against the official record; once approved, your profile shows the outlet as cleared, with the source.",
  descLabel: "Order details",
  descHint: "Order number, date and issuing officer, as written on the order.",
  fileLabel: "Revocation order (PDF or photo)",
  attach: "Attach the order as a PDF or photo.",
  submit: "Submit order",
  submitting: "Submitting…",
  sent: "Order received. An inspector or admin reviews it; the suspension badge stays until it is approved.",
  pending: "Revocation order under review",
  queueLabel: "Suspension-revocation order",
  sourceLabel: "Official source URL (required to approve)",
  approve: "Approve and clear",
  reject: "Reject",
  staffOnly: "Decided by an inspector or admin.",
  listTitle: "Suspension-revocation orders to check",
  listLead: "Owners' uploads of the authority's order lifting a suspension. Approving clears the outlet and records the source you enter.",
  listEmpty: "No orders waiting.",
  viewOrder: "View the order (link valid 5 minutes)",
  timelineRevoked: "Suspension revoked by the authority (order checked by SafePlate staff)",
};
export type ReopenDict = typeof en;

const hi: ReopenDict = {
  ownerTitle: "निलंबन के बाद फिर से खोल रहे हैं?",
  ownerLead:
    "निलंबन रद्द करने वाला प्राधिकरण का आदेश अपलोड करें। कोई निरीक्षक या व्यवस्थापक इसे आधिकारिक रिकॉर्ड से मिलाता है; मंज़ूरी के बाद आपकी प्रोफ़ाइल स्रोत के साथ जगह को मंज़ूर दिखाती है।",
  descLabel: "आदेश का विवरण",
  descHint: "आदेश संख्या, तारीख और जारी करने वाले अधिकारी, जैसा आदेश पर लिखा है।",
  fileLabel: "निलंबन रद्द करने का आदेश (PDF या फ़ोटो)",
  attach: "आदेश को PDF या फ़ोटो के रूप में जोड़ें।",
  submit: "आदेश भेजें",
  submitting: "भेजा जा रहा है…",
  sent: "आदेश मिल गया। कोई निरीक्षक या व्यवस्थापक इसकी समीक्षा करेगा; मंज़ूरी तक निलंबन का बैज बना रहेगा।",
  pending: "निलंबन रद्द करने का आदेश समीक्षा में",
  queueLabel: "निलंबन रद्द करने का आदेश",
  sourceLabel: "आधिकारिक स्रोत URL (मंज़ूरी के लिए ज़रूरी)",
  approve: "मंज़ूर करें और हटाएँ",
  reject: "अस्वीकार करें",
  staffOnly: "इसका निर्णय निरीक्षक या व्यवस्थापक करते हैं।",
  listTitle: "जाँचने के लिए निलंबन रद्द करने के आदेश",
  listLead: "मालिकों द्वारा अपलोड किए गए, निलंबन हटाने वाले प्राधिकरण के आदेश। मंज़ूरी देने पर जगह मंज़ूर हो जाती है और आपका दिया स्रोत दर्ज होता है।",
  listEmpty: "कोई आदेश प्रतीक्षा में नहीं।",
  viewOrder: "आदेश देखें (लिंक 5 मिनट तक मान्य)",
  timelineRevoked: "प्राधिकरण ने निलंबन रद्द किया (आदेश सेफ़प्लेट कर्मचारियों ने जाँचा)",
};

const te: ReopenDict = {
  ownerTitle: "సస్పెన్షన్ తర్వాత మళ్ళీ తెరుస్తున్నారా?",
  ownerLead:
    "సస్పెన్షన్ రద్దు చేసిన అధికారుల ఉత్తర్వును అప్‌లోడ్ చేయండి. తనిఖీదారు లేదా నిర్వాహకుడు దాన్ని అధికారిక రికార్డుతో సరిచూస్తారు; ఆమోదం తర్వాత మీ ప్రొఫైల్ మూలంతో సహా క్లియర్ అయినట్లు చూపుతుంది.",
  descLabel: "ఉత్తర్వు వివరాలు",
  descHint: "ఉత్తర్వుపై రాసినట్లుగా ఉత్తర్వు సంఖ్య, తేదీ, జారీ చేసిన అధికారి.",
  fileLabel: "రద్దు ఉత్తర్వు (PDF లేదా ఫోటో)",
  attach: "ఉత్తర్వును PDF లేదా ఫోటోగా జత చేయండి.",
  submit: "ఉత్తర్వు పంపండి",
  submitting: "పంపుతున్నాం…",
  sent: "ఉత్తర్వు అందింది. తనిఖీదారు లేదా నిర్వాహకుడు సమీక్షిస్తారు; ఆమోదం వరకు సస్పెన్షన్ బ్యాడ్జ్ ఉంటుంది.",
  pending: "రద్దు ఉత్తర్వు సమీక్షలో ఉంది",
  queueLabel: "సస్పెన్షన్ రద్దు ఉత్తర్వు",
  sourceLabel: "అధికారిక మూలం URL (ఆమోదానికి తప్పనిసరి)",
  approve: "ఆమోదించి క్లియర్ చేయండి",
  reject: "తిరస్కరించండి",
  staffOnly: "తనిఖీదారు లేదా నిర్వాహకుడు నిర్ణయిస్తారు.",
  listTitle: "తనిఖీ చేయాల్సిన సస్పెన్షన్ రద్దు ఉత్తర్వులు",
  listLead: "సస్పెన్షన్ ఎత్తివేసిన అధికారుల ఉత్తర్వులను యజమానులు అప్‌లోడ్ చేశారు. ఆమోదిస్తే దుకాణం క్లియర్ అవుతుంది, మీరు ఇచ్చిన మూలం నమోదవుతుంది.",
  listEmpty: "వేచి ఉన్న ఉత్తర్వులు లేవు.",
  viewOrder: "ఉత్తర్వు చూడండి (లింక్ 5 నిమిషాలు చెల్లుతుంది)",
  timelineRevoked: "అధికారులు సస్పెన్షన్ రద్దు చేశారు (ఉత్తర్వును సేఫ్‌ప్లేట్ సిబ్బంది తనిఖీ చేశారు)",
};

const ur: ReopenDict = {
  ownerTitle: "معطلی کے بعد دوبارہ کھول رہے ہیں؟",
  ownerLead:
    "معطلی منسوخ کرنے والا اتھارٹی کا حکم اپ لوڈ کریں۔ کوئی انسپکٹر یا منتظم اسے سرکاری ریکارڈ سے ملاتا ہے؛ منظوری کے بعد آپ کی پروفائل ذریعے کے ساتھ جگہ کو کلیئر دکھاتی ہے۔",
  descLabel: "حکم کی تفصیل",
  descHint: "حکم نمبر، تاریخ اور جاری کرنے والا افسر، جیسا حکم پر لکھا ہے۔",
  fileLabel: "منسوخی کا حکم (PDF یا تصویر)",
  attach: "حکم کو PDF یا تصویر کے طور پر منسلک کریں۔",
  submit: "حکم بھیجیں",
  submitting: "بھیجا جا رہا ہے…",
  sent: "حکم موصول ہوا۔ کوئی انسپکٹر یا منتظم اس کا جائزہ لے گا؛ منظوری تک معطلی کا بیج برقرار رہے گا۔",
  pending: "منسوخی کا حکم زیر جائزہ",
  queueLabel: "معطلی منسوخی کا حکم",
  sourceLabel: "سرکاری ذریعے کا URL (منظوری کے لیے ضروری)",
  approve: "منظور کریں اور کلیئر کریں",
  reject: "مسترد کریں",
  staffOnly: "اس کا فیصلہ انسپکٹر یا منتظم کرتے ہیں۔",
  listTitle: "جانچ کے لیے معطلی منسوخی کے احکامات",
  listLead: "مالکان کے اپ لوڈ کیے گئے، معطلی ختم کرنے والے اتھارٹی کے احکامات۔ منظوری سے جگہ کلیئر ہو جاتی ہے اور آپ کا دیا ذریعہ درج ہوتا ہے۔",
  listEmpty: "کوئی حکم منتظر نہیں۔",
  viewOrder: "حکم دیکھیں (لنک 5 منٹ کے لیے درست)",
  timelineRevoked: "اتھارٹی نے معطلی منسوخ کی (حکم سیف پلیٹ عملے نے جانچا)",
};

export const REOPEN: Record<Locale, ReopenDict> = { en, hi, te, ur };
