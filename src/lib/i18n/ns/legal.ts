import type { Locale } from "../dictionaries";

/**
 * /methodology, /privacy and /terms. English shows the full text; other languages show translated headings with a
 * short summary per section, then the full English text (the authoritative version) in a disclosure.
 */
type Section = { h: string; s: string };
type Doc = { title: string; sections: Section[] };
type LegalDict = { legal: { lastUpdated: string; summaryNote: string; fullText: string; severityTitle: string; colFinding: string; colSeverity: string; methodology: Doc; privacy: Doc; terms: Doc } };

const en: LegalDict = {
  legal: {
    lastUpdated: "Last updated {date}",
    summaryNote: "This is a summary in your language. The full English text below is the authoritative version.",
    fullText: "Full text (English)",
    severityTitle: "Severity",
    colFinding: "Finding",
    colSeverity: "Severity",
    methodology: {
      title: "How the SafePlate score works",
      sections: [
        { h: "Signals and the formula", s: "Every piece of evidence is a signal with a category, a date, a trust tier and a source. The score starts at 100 and each signal deducts severity × trust weight × time decay × (1 − corrective recovery)." },
        { h: "Severity", s: "A licence suspension weighs most. For group actions we record only the action, never violations the source did not attribute to that outlet." },
        { h: "Trust tiers", s: "Verified (an official record) counts in full, Corroborated (two independent publishers or a geo-checked photo) counts partly, and Alleged (one unverified source) counts least and is not a finding of fact." },
        { h: "Time decay", s: "A signal loses about 63% of its weight after 90 days and 95% after 270 days." },
        { h: "Corrective action", s: "A reviewed fix recovers 30% of the deduction; a re-inspection that confirms it recovers 60%." },
        { h: "Bands", s: "85 and above: good record. 65 to 84: caution. Below 65, or a suspension in the last 180 days without a later inspection: high risk. No signals: no record yet." },
        { h: "Outbreak clusters", s: "Three or more illness reports within 2 km of each other inside 48 hours raise an alert. Clusters close 7 days after the last report." },
        { h: "Inspect-next ranking", s: "Authorities see places ranked by hygiene deficit, recent unverified and illness reports, open clusters, time since the last official record and live suspensions." },
        { h: "Demo data", s: "Names starting with [Demo] are fictional. Every signal against a real business cites a public source." },
        { h: "Map pins", s: "Most sources name only a locality, so those pins mark the locality, not the street address." },
      ],
    },
    privacy: {
      title: "Privacy notice",
      sections: [
        { h: "What we collect, and why", s: "Your email for sign-in and alerts, reports and photos for review, photo location only to check the premises (never published), your IP only as a salted hash, and a Telegram chat id if you link it." },
        { h: "Consent and notice", s: "You consent when you send a report, and you can withdraw by deleting the report or your account." },
        { h: "What is public", s: "Reports appear as Anonymous unless you choose a name. We never publish email addresses, IPs, raw photos or precise locations." },
        { h: "Your rights", s: "Access, correction, erasure, grievance redressal and nomination under the DPDP Act, 2023. Use the correction form; we acknowledge within 72 hours." },
        { h: "Processors", s: "Supabase, Vercel, Cloudflare Turnstile and Upstash, and optionally Resend and Telegram. Map tiles load from OpenStreetMap." },
        { h: "Security", s: "Row-level security, private storage for evidence, an append-only audit log, encrypted transport and rate limits." },
        { h: "Children", s: "Accounts are not intended for children under 18." },
      ],
    },
    terms: {
      title: "Terms of use and disclaimer",
      sections: [
        { h: "What SafePlate is", s: "A compilation of public food-safety information: official records, news reports and reviewed citizen reports. We do not inspect premises ourselves." },
        { h: "Disclaimer on accuracy and defamation", s: "Verified signals reproduce what an authority stated on the date shown. Alleged signals are unproven claims. The score is an opinion based on disclosed facts, not a certification. Businesses can reply and appeal." },
        { h: "Your reports", s: "Report only what you saw, in good faith, without other people's personal details. Knowingly false statements can carry legal liability." },
        { h: "Open data", s: "The compiled dataset is under CC BY 4.0. Source articles belong to their publishers." },
        { h: "Liability", s: "Information is provided as is. In suspected food poisoning, seek medical help and report to the Commissioner of Food Safety, Telangana." },
        { h: "Contact", s: "Use the correction form for grievances and corrections." },
      ],
    },
  },
};

const hi: LegalDict = {
  legal: {
    lastUpdated: "अंतिम अपडेट {date}",
    summaryNote: "यह आपकी भाषा में सारांश है। नीचे दिया गया पूरा अंग्रेज़ी पाठ ही मान्य संस्करण है।",
    fullText: "पूरा पाठ (अंग्रेज़ी)",
    severityTitle: "गंभीरता",
    colFinding: "निष्कर्ष",
    colSeverity: "गंभीरता",
    methodology: {
      title: "सेफ़प्लेट स्कोर कैसे काम करता है",
      sections: [
        { h: "संकेत और सूत्र", s: "हर सबूत एक संकेत है, जिसकी एक श्रेणी, तारीख़, भरोसे का स्तर और स्रोत होता है। स्कोर 100 से शुरू होता है और हर संकेत गंभीरता × भरोसे का वज़न × समय क्षय × (1 − सुधार से वापसी) घटाता है।" },
        { h: "गंभीरता", s: "लाइसेंस निलंबन का वज़न सबसे ज़्यादा है। सामूहिक कार्रवाई में हम सिर्फ़ कार्रवाई दर्ज करते हैं, ऐसे उल्लंघन कभी नहीं जो स्रोत ने उस आउटलेट से न जोड़े हों।" },
        { h: "भरोसे के स्तर", s: "सत्यापित (आधिकारिक रिकॉर्ड) पूरा गिना जाता है, पुष्ट (दो स्वतंत्र प्रकाशक या लोकेशन-जाँची फ़ोटो) आंशिक रूप से, और आरोपित (एक असत्यापित स्रोत) सबसे कम, और यह तथ्य का निष्कर्ष नहीं है।" },
        { h: "समय क्षय", s: "90 दिनों के बाद संकेत का लगभग 63% और 270 दिनों के बाद 95% वज़न घट जाता है।" },
        { h: "सुधारात्मक कार्रवाई", s: "जाँचा गया सुधार कटौती का 30% वापस लाता है; पुष्टि करने वाला पुनः निरीक्षण 60%।" },
        { h: "श्रेणियाँ", s: "85 और ऊपर: अच्छा रिकॉर्ड। 65 से 84: सावधानी। 65 से नीचे, या पिछले 180 दिनों में बिना बाद के निरीक्षण वाला निलंबन: उच्च जोखिम। कोई संकेत नहीं: अभी कोई रिकॉर्ड नहीं।" },
        { h: "बीमारी के समूह", s: "48 घंटे में 2 किमी के भीतर तीन या अधिक बीमारी की शिकायतें अलर्ट जगाती हैं। आख़िरी शिकायत के 7 दिन बाद समूह बंद हो जाते हैं।" },
        { h: "अगला निरीक्षण क्रम", s: "अधिकारियों को जगहें स्वच्छता की कमी, हाल की असत्यापित और बीमारी की शिकायतों, खुले समूहों, अंतिम आधिकारिक रिकॉर्ड के बाद के समय और चालू निलंबनों के आधार पर क्रम में दिखती हैं।" },
        { h: "डेमो डेटा", s: "[Demo] से शुरू होने वाले नाम काल्पनिक हैं। किसी असली व्यवसाय के ख़िलाफ़ हर संकेत एक सार्वजनिक स्रोत का हवाला देता है।" },
        { h: "नक्शे के पिन", s: "ज़्यादातर स्रोत सिर्फ़ इलाक़े का नाम देते हैं, इसलिए वे पिन इलाक़ा दिखाते हैं, गली का पता नहीं।" },
      ],
    },
    privacy: {
      title: "गोपनीयता सूचना",
      sections: [
        { h: "हम क्या लेते हैं और क्यों", s: "साइन-इन और अलर्ट के लिए आपका ईमेल, समीक्षा के लिए शिकायतें और फ़ोटो, फ़ोटो की लोकेशन सिर्फ़ परिसर जाँचने के लिए (कभी प्रकाशित नहीं), आपका IP सिर्फ़ नमकीन हैश के रूप में, और Telegram जोड़ने पर उसकी चैट id।" },
        { h: "सहमति और सूचना", s: "शिकायत भेजते समय आप सहमति देते हैं, और शिकायत या खाता हटाकर इसे वापस ले सकते हैं।" },
        { h: "क्या सार्वजनिक है", s: "शिकायतें गुमनाम दिखती हैं, जब तक आप नाम न चुनें। हम कभी ईमेल पते, IP, मूल फ़ोटो या सटीक लोकेशन प्रकाशित नहीं करते।" },
        { h: "आपके अधिकार", s: "DPDP अधिनियम, 2023 के तहत पहुँच, सुधार, मिटाना, शिकायत निवारण और नामांकन। सुधार फ़ॉर्म इस्तेमाल करें; हम 72 घंटे में पावती देते हैं।" },
        { h: "प्रोसेसर", s: "Supabase, Vercel, Cloudflare Turnstile और Upstash, और वैकल्पिक रूप से Resend और Telegram। नक्शे की टाइलें OpenStreetMap से आती हैं।" },
        { h: "सुरक्षा", s: "पंक्ति-स्तर सुरक्षा, सबूतों के लिए निजी भंडारण, केवल-जोड़ने वाला ऑडिट लॉग, एन्क्रिप्टेड कनेक्शन और दर सीमाएँ।" },
        { h: "बच्चे", s: "खाते 18 वर्ष से कम उम्र के बच्चों के लिए नहीं हैं।" },
      ],
    },
    terms: {
      title: "उपयोग की शर्तें और अस्वीकरण",
      sections: [
        { h: "सेफ़प्लेट क्या है", s: "सार्वजनिक खाद्य-सुरक्षा जानकारी का संकलन: आधिकारिक रिकॉर्ड, समाचार और समीक्षा की गई नागरिक शिकायतें। हम ख़ुद परिसरों का निरीक्षण नहीं करते।" },
        { h: "सटीकता और मानहानि पर अस्वीकरण", s: "सत्यापित संकेत वही दोहराते हैं जो प्राधिकरण ने दिखाई गई तारीख़ पर कहा। आरोपित संकेत अप्रमाणित दावे हैं। स्कोर बताए गए तथ्यों पर आधारित राय है, प्रमाणपत्र नहीं। व्यवसाय जवाब और अपील कर सकते हैं।" },
        { h: "आपकी शिकायतें", s: "सद्भाव से सिर्फ़ वही बताएँ जो आपने देखा, दूसरों की निजी जानकारी के बिना। जानबूझकर दिए गए झूठे बयान पर कानूनी ज़िम्मेदारी हो सकती है।" },
        { h: "ओपन डेटा", s: "संकलित डेटासेट CC BY 4.0 के तहत है। स्रोत लेख उनके प्रकाशकों के हैं।" },
        { h: "दायित्व", s: "जानकारी जैसी है वैसी दी जाती है। फ़ूड पॉइज़निंग का शक हो तो डॉक्टर की मदद लें और खाद्य सुरक्षा आयुक्त, तेलंगाना को सूचित करें।" },
        { h: "संपर्क", s: "शिकायतों और सुधारों के लिए सुधार फ़ॉर्म इस्तेमाल करें।" },
      ],
    },
  },
};

const te: LegalDict = {
  legal: {
    lastUpdated: "చివరి నవీకరణ {date}",
    summaryNote: "ఇది మీ భాషలో సారాంశం. కింద ఉన్న పూర్తి ఆంగ్ల పాఠమే అధికారిక సంస్కరణ.",
    fullText: "పూర్తి పాఠం (ఆంగ్లం)",
    severityTitle: "తీవ్రత",
    colFinding: "నిర్ధారణ",
    colSeverity: "తీవ్రత",
    methodology: {
      title: "సేఫ్‌ప్లేట్ స్కోర్ ఎలా పనిచేస్తుంది",
      sections: [
        { h: "సంకేతాలు మరియు సూత్రం", s: "ప్రతి ఆధారం ఒక సంకేతం, దానికి వర్గం, తేదీ, విశ్వసనీయత స్థాయి, మూలం ఉంటాయి. స్కోర్ 100 నుండి మొదలవుతుంది; ప్రతి సంకేతం తీవ్రత × విశ్వసనీయత బరువు × కాల క్షీణత × (1 − దిద్దుబాటు రికవరీ) తగ్గిస్తుంది." },
        { h: "తీవ్రత", s: "లైసెన్స్ సస్పెన్షన్‌కు అత్యధిక బరువు. సామూహిక చర్యలలో చర్యను మాత్రమే నమోదు చేస్తాం, మూలం ఆ అవుట్‌లెట్‌కు ఆపాదించని ఉల్లంఘనలను ఎప్పుడూ కాదు." },
        { h: "విశ్వసనీయత స్థాయిలు", s: "ధృవీకరించబడింది (అధికారిక రికార్డు) పూర్తిగా, ధృవీకృతం (రెండు స్వతంత్ర ప్రచురణకర్తలు లేదా లొకేషన్ తనిఖీ చేసిన ఫోటో) పాక్షికంగా, ఆరోపిత (ఒక ధృవీకరించని మూలం) అతి తక్కువగా లెక్కించబడుతుంది; అది వాస్తవ నిర్ధారణ కాదు." },
        { h: "కాల క్షీణత", s: "90 రోజుల తర్వాత సంకేతం బరువులో సుమారు 63%, 270 రోజుల తర్వాత 95% తగ్గుతుంది." },
        { h: "దిద్దుబాటు చర్య", s: "పరిశీలించిన దిద్దుబాటు తగ్గింపులో 30% తిరిగి ఇస్తుంది; దాన్ని ధృవీకరించే పునఃతనిఖీ 60% ఇస్తుంది." },
        { h: "శ్రేణులు", s: "85 మరియు పైన: మంచి రికార్డు. 65 నుండి 84: జాగ్రత్త. 65 కంటే తక్కువ, లేదా తర్వాతి తనిఖీ లేని గత 180 రోజుల సస్పెన్షన్: అధిక ప్రమాదం. సంకేతాలు లేవు: ఇంకా రికార్డు లేదు." },
        { h: "అనారోగ్య సమూహాలు", s: "48 గంటల్లో 2 కి.మీ. పరిధిలో మూడు లేదా అంతకంటే ఎక్కువ అనారోగ్య ఫిర్యాదులు హెచ్చరికను ప్రేరేపిస్తాయి. చివరి ఫిర్యాదు తర్వాత 7 రోజులకు సమూహాలు మూసుకుంటాయి." },
        { h: "తదుపరి తనిఖీ ర్యాంకింగ్", s: "అధికారులకు ప్రదేశాలు పరిశుభ్రత లోటు, ఇటీవలి ధృవీకరించని మరియు అనారోగ్య ఫిర్యాదులు, తెరిచి ఉన్న సమూహాలు, చివరి అధికారిక రికార్డు నుండి గడిచిన సమయం, ప్రస్తుత సస్పెన్షన్ల ఆధారంగా ర్యాంక్ చేయబడి కనిపిస్తాయి." },
        { h: "డెమో డేటా", s: "[Demo]తో మొదలయ్యే పేర్లు కల్పితం. నిజమైన వ్యాపారంపై ప్రతి సంకేతం ఒక బహిరంగ మూలాన్ని ఉదహరిస్తుంది." },
        { h: "మ్యాప్ పిన్‌లు", s: "చాలా మూలాలు ప్రాంతం పేరు మాత్రమే ఇస్తాయి, కాబట్టి ఆ పిన్‌లు ప్రాంతాన్ని సూచిస్తాయి, వీధి చిరునామాను కాదు." },
      ],
    },
    privacy: {
      title: "గోప్యతా ప్రకటన",
      sections: [
        { h: "మేము ఏమి సేకరిస్తాం, ఎందుకు", s: "సైన్-ఇన్ మరియు హెచ్చరికల కోసం మీ ఈమెయిల్, పరిశీలన కోసం ఫిర్యాదులు మరియు ఫోటోలు, ప్రాంగణం తనిఖీకి మాత్రమే ఫోటో లొకేషన్ (ఎప్పుడూ ప్రచురించబడదు), మీ IP సాల్టెడ్ హాష్‌గా మాత్రమే, మీరు లింక్ చేస్తే Telegram చాట్ id." },
        { h: "సమ్మతి మరియు ప్రకటన", s: "ఫిర్యాదు పంపినప్పుడు మీరు సమ్మతిస్తారు; ఫిర్యాదు లేదా ఖాతాను తొలగించి ఉపసంహరించుకోవచ్చు." },
        { h: "ఏది బహిరంగం", s: "మీరు పేరు ఎంచుకోకపోతే ఫిర్యాదులు అనామకంగా కనిపిస్తాయి. ఈమెయిల్ చిరునామాలు, IPలు, అసలు ఫోటోలు లేదా ఖచ్చితమైన లొకేషన్లను ఎప్పుడూ ప్రచురించం." },
        { h: "మీ హక్కులు", s: "DPDP చట్టం, 2023 కింద యాక్సెస్, సవరణ, తొలగింపు, ఫిర్యాదు పరిష్కారం మరియు నామినేషన్. సవరణ ఫారం ఉపయోగించండి; 72 గంటల్లో అందినట్లు తెలియజేస్తాం." },
        { h: "ప్రాసెసర్లు", s: "Supabase, Vercel, Cloudflare Turnstile మరియు Upstash, ఐచ్ఛికంగా Resend మరియు Telegram. మ్యాప్ టైల్స్ OpenStreetMap నుండి లోడ్ అవుతాయి." },
        { h: "భద్రత", s: "రో-లెవల్ భద్రత, ఆధారాల కోసం ప్రైవేట్ నిల్వ, జోడించడానికి మాత్రమే వీలైన ఆడిట్ లాగ్, ఎన్‌క్రిప్టెడ్ కనెక్షన్ మరియు రేట్ పరిమితులు." },
        { h: "పిల్లలు", s: "ఖాతాలు 18 ఏళ్ల లోపు పిల్లల కోసం కాదు." },
      ],
    },
    terms: {
      title: "వినియోగ నిబంధనలు మరియు నిరాకరణ",
      sections: [
        { h: "సేఫ్‌ప్లేట్ అంటే ఏమిటి", s: "బహిరంగ ఆహార భద్రతా సమాచార సంకలనం: అధికారిక రికార్డులు, వార్తా కథనాలు, పరిశీలించిన పౌర ఫిర్యాదులు. మేము స్వయంగా ప్రాంగణాలను తనిఖీ చేయం." },
        { h: "ఖచ్చితత్వం మరియు పరువు నష్టంపై నిరాకరణ", s: "ధృవీకరించిన సంకేతాలు చూపిన తేదీన అధికారులు చెప్పినదాన్ని పునరుత్పత్తి చేస్తాయి. ఆరోపిత సంకేతాలు నిరూపించని వాదనలు. స్కోర్ వెల్లడించిన వాస్తవాలపై ఆధారపడిన అభిప్రాయం, ధృవపత్రం కాదు. వ్యాపారాలు జవాబు ఇవ్వవచ్చు, అప్పీల్ చేయవచ్చు." },
        { h: "మీ ఫిర్యాదులు", s: "మంచి ఉద్దేశంతో మీరు చూసినదే, ఇతరుల వ్యక్తిగత వివరాలు లేకుండా నివేదించండి. తెలిసి చేసే తప్పుడు ప్రకటనలకు చట్టపరమైన బాధ్యత ఉండవచ్చు." },
        { h: "ఓపెన్ డేటా", s: "సంకలనం చేసిన డేటాసెట్ CC BY 4.0 కింద ఉంది. మూల వ్యాసాలు వాటి ప్రచురణకర్తలవి." },
        { h: "బాధ్యత", s: "సమాచారం ఉన్నది ఉన్నట్లుగా అందించబడుతుంది. ఫుడ్ పాయిజనింగ్ అనుమానం ఉంటే వైద్య సహాయం తీసుకుని, ఆహార భద్రతా కమిషనర్, తెలంగాణకు నివేదించండి." },
        { h: "సంప్రదింపు", s: "ఫిర్యాదులు, సవరణల కోసం సవరణ ఫారం ఉపయోగించండి." },
      ],
    },
  },
};

const ur: LegalDict = {
  legal: {
    lastUpdated: "آخری اپ ڈیٹ {date}",
    summaryNote: "یہ آپ کی زبان میں خلاصہ ہے۔ نیچے دیا گیا مکمل انگریزی متن ہی مستند نسخہ ہے۔",
    fullText: "مکمل متن (انگریزی)",
    severityTitle: "سنگینی",
    colFinding: "نتیجہ",
    colSeverity: "سنگینی",
    methodology: {
      title: "سیف پلیٹ اسکور کیسے کام کرتا ہے",
      sections: [
        { h: "سگنلز اور فارمولا", s: "ہر ثبوت ایک سگنل ہے جس کی ایک قسم، تاریخ، اعتماد کا درجہ اور ذریعہ ہوتا ہے۔ اسکور 100 سے شروع ہوتا ہے اور ہر سگنل سنگینی × اعتماد کا وزن × وقت کا زوال × (1 − اصلاح سے واپسی) گھٹاتا ہے۔" },
        { h: "سنگینی", s: "لائسنس معطلی کا وزن سب سے زیادہ ہے۔ اجتماعی کارروائیوں میں ہم صرف کارروائی درج کرتے ہیں، کبھی وہ خلاف ورزیاں نہیں جو ذریعے نے اس آؤٹ لیٹ سے منسوب نہ کی ہوں۔" },
        { h: "اعتماد کے درجے", s: "تصدیق شدہ (سرکاری ریکارڈ) پورا شمار ہوتا ہے، مصدقہ (دو آزاد ناشر یا لوکیشن جانچی تصویر) جزوی طور پر، اور الزام (ایک غیر تصدیق شدہ ذریعہ) سب سے کم، اور یہ حقیقت کا نتیجہ نہیں۔" },
        { h: "وقت کا زوال", s: "90 دن بعد سگنل کا تقریباً 63% اور 270 دن بعد 95% وزن کم ہو جاتا ہے۔" },
        { h: "اصلاحی کارروائی", s: "جانچی گئی اصلاح کٹوتی کا 30% واپس لاتی ہے؛ تصدیق کرنے والا دوبارہ معائنہ 60%۔" },
        { h: "درجہ بندی", s: "85 اور اوپر: اچھا ریکارڈ۔ 65 سے 84: احتیاط۔ 65 سے نیچے، یا پچھلے 180 دن میں بعد کے معائنے کے بغیر معطلی: زیادہ خطرہ۔ کوئی سگنل نہیں: ابھی کوئی ریکارڈ نہیں۔" },
        { h: "بیماری کے جھرمٹ", s: "48 گھنٹے میں 2 کلومیٹر کے اندر تین یا زیادہ بیماری کی شکایات الرٹ جاری کرتی ہیں۔ آخری شکایت کے 7 دن بعد جھرمٹ بند ہو جاتے ہیں۔" },
        { h: "اگلے معائنے کی ترتیب", s: "حکام کو جگہیں صفائی کی کمی، حالیہ غیر تصدیق شدہ اور بیماری کی شکایات، کھلے جھرمٹ، آخری سرکاری ریکارڈ کے بعد کے وقت اور جاری معطلیوں کی بنیاد پر ترتیب میں دکھتی ہیں۔" },
        { h: "ڈیمو ڈیٹا", s: "[Demo] سے شروع ہونے والے نام فرضی ہیں۔ کسی اصل کاروبار کے خلاف ہر سگنل ایک عوامی ذریعے کا حوالہ دیتا ہے۔" },
        { h: "نقشے کی پنیں", s: "زیادہ تر ذرائع صرف علاقے کا نام دیتے ہیں، اس لیے وہ پنیں علاقہ دکھاتی ہیں، گلی کا پتہ نہیں۔" },
      ],
    },
    privacy: {
      title: "رازداری کا نوٹس",
      sections: [
        { h: "ہم کیا جمع کرتے ہیں اور کیوں", s: "سائن اِن اور الرٹس کے لیے آپ کا ای میل، جائزے کے لیے شکایات اور تصاویر، تصویر کی لوکیشن صرف احاطے کی جانچ کے لیے (کبھی شائع نہیں)، آپ کا IP صرف نمکین ہیش کے طور پر، اور Telegram جوڑنے پر اس کی چیٹ id۔" },
        { h: "رضامندی اور نوٹس", s: "شکایت بھیجتے وقت آپ رضامندی دیتے ہیں، اور شکایت یا اکاؤنٹ حذف کر کے اسے واپس لے سکتے ہیں۔" },
        { h: "کیا عوامی ہے", s: "شکایات گمنام دکھتی ہیں جب تک آپ نام نہ چنیں۔ ہم کبھی ای میل پتے، IP، اصل تصاویر یا درست لوکیشن شائع نہیں کرتے۔" },
        { h: "آپ کے حقوق", s: "DPDP ایکٹ، 2023 کے تحت رسائی، درستی، حذف، شکایت کا ازالہ اور نامزدگی۔ درستی کا فارم استعمال کریں؛ ہم 72 گھنٹے میں وصولی کی تصدیق کرتے ہیں۔" },
        { h: "پروسیسرز", s: "Supabase، Vercel، Cloudflare Turnstile اور Upstash، اور اختیاری طور پر Resend اور Telegram۔ نقشے کی ٹائلیں OpenStreetMap سے آتی ہیں۔" },
        { h: "سکیورٹی", s: "قطار کی سطح کی سکیورٹی، ثبوت کے لیے نجی ذخیرہ، صرف اضافے والا آڈٹ لاگ، خفیہ کنکشن اور شرح کی حدیں۔" },
        { h: "بچے", s: "اکاؤنٹس 18 سال سے کم عمر بچوں کے لیے نہیں ہیں۔" },
      ],
    },
    terms: {
      title: "استعمال کی شرائط اور دستبرداری",
      sections: [
        { h: "سیف پلیٹ کیا ہے", s: "عوامی فوڈ سیفٹی معلومات کا مجموعہ: سرکاری ریکارڈ، خبریں اور جانچی گئی شہری شکایات۔ ہم خود احاطوں کا معائنہ نہیں کرتے۔" },
        { h: "درستی اور ہتکِ عزت پر دستبرداری", s: "تصدیق شدہ سگنلز وہی دہراتے ہیں جو حکام نے دکھائی گئی تاریخ پر کہا۔ الزامی سگنلز غیر ثابت دعوے ہیں۔ اسکور ظاہر کیے گئے حقائق پر مبنی رائے ہے، سرٹیفکیٹ نہیں۔ کاروبار جواب اور اپیل کر سکتے ہیں۔" },
        { h: "آپ کی شکایات", s: "نیک نیتی سے صرف وہی بتائیں جو آپ نے دیکھا، دوسروں کی ذاتی معلومات کے بغیر۔ جان بوجھ کر جھوٹے بیانات پر قانونی ذمہ داری ہو سکتی ہے۔" },
        { h: "اوپن ڈیٹا", s: "مرتب شدہ ڈیٹا سیٹ CC BY 4.0 کے تحت ہے۔ ماخذ مضامین ان کے ناشرین کے ہیں۔" },
        { h: "ذمہ داری", s: "معلومات جیسی ہیں ویسی فراہم کی جاتی ہیں۔ فوڈ پوائزننگ کا شبہ ہو تو طبی مدد لیں اور کمشنر برائے فوڈ سیفٹی، تلنگانہ کو اطلاع دیں۔" },
        { h: "رابطہ", s: "شکایات اور درستیوں کے لیے درستی کا فارم استعمال کریں۔" },
      ],
    },
  },
};

export const LEGAL: Record<Locale, LegalDict> = { en, hi, te, ur };
