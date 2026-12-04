const SUPPORTED_LANGUAGES = {
  en: { name: "English", native: "English", speechLang: "en-IN" },
  hi: { name: "Hindi", native: "हिन्दी", speechLang: "hi-IN" },
  mr: { name: "Marathi", native: "मराठी", speechLang: "mr-IN" },
  ta: { name: "Tamil", native: "தமிழ்", speechLang: "ta-IN" },
  bn: { name: "Bengali", native: "বাংলা", speechLang: "bn-IN" }
};

const EMERGENCY_PATTERNS = [
  /heavy bleeding|soaking.*pad.*hour|unconscious|faint(ing|ed)?|convulsion|seizure|fits|blurred vision|cannot breathe|chest pain|no baby movement|stopped kicking|high fever.*pregnan/i,
  /बहुत (ज्यादा|तेज़) खून|बेहोश|दौरे|धुंधला दिख|सांस नहीं|बच्चे की हलचल बंद/i,
  /जास्त रक्तस्त्राव|बेशुद्ध|धुसर दिस/i
];

const DIAGNOSIS_OR_PRESCRIPTION_PATTERNS = [
  /diagnos|what disease|do i have|am i pregnant|which (medicine|tablet|pill|antibiotic|drug|dosage)|prescribe|treat my|cure my|is this (cancer|pcos|thyroid|infection|ulcer|tumor)/i,
  /(कौन सी|क्या) बीमारी|क्या मुझे .* है|दवाई बता|गोली बता|इलाज बता|जांच बता/i,
  /कोणता आजार|औषध सांगा|गोळी सांगा/i,
  /என்ன நோய்|மருந்து சொல்லுங்கள்/i,
  /কোন রোগ|ওষুধ বলুন/i
];

const DISCLAIMERS = {
  en: "Educational Note: Sakhi AI explains health concepts in simple words—it does not diagnose illnesses or prescribe medicines.",
  hi: "शैक्षिक जानकारी: सखी AI केवल सरल भाषा में स्वास्थ्य की बातें समझाती है—यह बीमारी की पहचान (निदान) या दवा नहीं बताती।",
  mr: "शैक्षणिक माहिती: सखी AI फक्त सोप्या भाषेत आरोग्य माहिती समजावून सांगते—ती आजाराचे निदान किंवा औषधे देत नाही.",
  ta: "கல்வித் தகவல்: சகி AI சுகாதாரத் தகவல்களை எளிய தமிழில் மட்டுமே விளக்குகிறது—நோய் கண்டறிதல் அல்லது மருந்து பரிந்துரை செய்யாது.",
  bn: "শিক্ষামূলক তথ্য: সখি AI সহজ ভাষায় স্বাস্থ্য সচেতনতা বোঝায়—এটি রোগ নির্ণয় করে না বা ওষুধ দেয় না।"
};

const EMERGENCY_RESPONSES = {
  en: {
    title: "Please Seek Urgent Medical Care Right Away",
    answer:
      "What you described may be an urgent warning sign. Sakhi AI cannot assess emergencies or diagnose conditions. Please contact emergency services (dial 108) or visit the nearest 24x7 verified Maternal/District Hospital immediately with a family member.",
    nextSteps: [
      "Call 108 (Ambulance) or Women's Helpline 181 if you need transport support.",
      "Open 'Clinics & Private Q&A' to see 24x7 hospitals near you.",
      "Carry your MCP card or any prior health notes if available."
    ]
  },
  hi: {
    title: "कृपया तुरंत नजदीकी स्वास्थ्य केंद्र या अस्पताल जाएं",
    answer:
      "आपने जो लक्षण बताए हैं, वे गंभीर चेतावनी संकेत हो सकते हैं। सखी AI जांच या निदान नहीं कर सकती। कृपया तुरंत 108 पर कॉल करें या नजदीकी 24x7 सत्यापित अस्पताल जाएं।",
    nextSteps: [
      "मुफ्त एम्बुलेंस के लिए 108 या सहायता के लिए 181 पर कॉल करें।",
      "'क्लिनिक व निजी सवाल' टैब में 24 घंटे खुले अस्पताल देखें।",
      "यदि गर्भावस्था में हैं तो अपना MCP कार्ड साथ ले जाएं।"
    ]
  },
  mr: {
    title: "कृपया ताबडतोब जवळच्या रुग्णालयात जा",
    answer:
      "तुम्ही सांगितलेली लक्षणे तातडीची असू शकतात. सखी AI तपासणी किंवा निदान करू शकत नाही. कृपया लगेच 108 वर कॉल करा किंवा 24x7 सत्यापित रुग्णालयात जा.",
    nextSteps: ["रुग्णवाहिकेसाठी 108 वर कॉल करा.", "जवळचे 24x7 केंद्र पहा."]
  },
  ta: {
    title: "உடனடியாக அருகிலுள்ள மருத்துவமனைக்குச் செல்லவும்",
    answer:
      "நீங்கள் குறிப்பிட்ட அறிகுறிகள் அவசர கவனம் தேவைப்படும் எச்சரிக்கை அறிகுறிகளாக இருக்கலாம். சகி AI நோய் கண்டறிய முடியாது. உடனே 108-ஐ அழைக்கவும் அல்லது 24x7 மருத்துவமனைக்குச் செல்லவும்.",
    nextSteps: ["108 அவசர ஊர்தியை அழைக்கவும்.", "அருகிலுள்ள 24x7 மருத்துவமனையைப் பார்க்கவும்."]
  },
  bn: {
    title: "অনুগ্রহ করে অবিলম্বে নিকটস্থ হাসপাতালে যান",
    answer:
      "আপনি যে লক্ষণগুলোর কথা বলেছেন তা জরুরি সতর্কতা সংকেত হতে পারে। সখি AI রোগ নির্ণয় করতে পারে না। দয়া করে এখনই 108 নম্বরে কল করুন বা ২৪x৭ হাসপাতালে যান।",
    nextSteps: ["জরুরি অ্যাম্বুলেন্সের জন্য 108 নম্বরে কল করুন।", "কাছের ২৪x৭ ক্লিনিক দেখুন।"]
  }
};

const DIAGNOSIS_BOUNDARY_RESPONSES = {
  en: {
    title: "I Can Explain Health Topics, Not Diagnose or Prescribe",
    answer:
      "I cannot tell you which illness you have or recommend medicines/tablets. Only a qualified doctor, ANM, or verified clinician can examine you safely. However, I can explain general educational facts in simple words, and you can send a confidential note to our trained health facilitator or visit a verified clinic nearby.",
    nextSteps: [
      "Send a private question to a trained Sakhi facilitator in the Clinics & Q&A tab.",
      "Check 'Verified Clinics' for female-friendly PHCs and free checkups.",
      "Ask me a general learning question like 'How does iron help with fatigue?' or 'What happens during an ANC checkup?'"
    ]
  },
  hi: {
    title: "मैं सरल जानकारी समझा सकती हूँ, बीमारी या दवा नहीं बता सकती",
    answer:
      "मैं यह नहीं बता सकती कि आपको कौन सी बीमारी है और न ही कोई दवा या गोली सुझा सकती हूँ। सुरक्षित जांच केवल डॉक्टर या प्रशिक्षित स्वास्थ्य कर्मी (ANM/ASHA) ही कर सकते हैं। आप चाहें तो हमारे प्रशिक्षित फैसिलिटेटर को गुप्त प्रश्न भेज सकती हैं या सत्यापित क्लिनिक जा सकती हैं।",
    nextSteps: [
      "'क्लिनिक व निजी सवाल' में प्रशिक्षित फैसिलिटेटर से निजी सवाल पूछें।",
      "पास के सत्यापित महिला-अनुकूल स्वास्थ्य केंद्र देखें।",
      "आप सामान्य जानकारी पूछ सकती हैं, जैसे 'खून की कमी (एनीमिया) से बचने के लिए क्या खाएं?'"
    ]
  },
  mr: {
    title: "मी फक्त माहिती समजावू शकते, आजाराचे निदान किंवा औषध सांगू शकत नाही",
    answer:
      "तुम्हाला कोणता आजार आहे किंवा कोणते औषध घ्यावे हे मी सांगू शकत नाही. कृपया डॉक्टर किंवा ANM कडून तपासणी करून घ्या. तुम्ही आमच्या प्रशिक्षित सखीला खाजगी प्रश्न पाठवू शकता.",
    nextSteps: ["प्रशिक्षित सखीकडे खाजगी प्रश्न पाठवा.", "जवळचे सत्यापित आरोग्य केंद्र पहा."]
  },
  ta: {
    title: "நான் பொதுவான தகவல்களை விளக்க முடியும், நோய் கண்டறியவோ மருந்து கூறவோ முடியாது",
    answer:
      "உங்களுக்கு என்ன நோய் உள்ளது என்றோ, எந்த மருந்து சாப்பிட வேண்டும் என்றோ என்னால் கூற முடியாது. மருத்துவர் அல்லது செவிலியரே பாதுகாப்பாகப் பரிசோதிக்க முடியும். நீங்கள் பயிற்சி பெற்ற உதவியாளரிடம் தனிப்பட்ட கேள்வி கேட்கலாம்.",
    nextSteps: ["பயிற்சி பெற்ற உதவியாளரிடம் தனிப்பட்ட கேள்வி அனுப்பவும்.", "அருகிலுள்ள மருத்துவ மையத்தைப் பார்க்கவும்."]
  },
  bn: {
    title: "আমি সাধারণ তথ্য বোঝাতে পারি, রোগ নির্ণয় বা ওষুধ বলতে পারি না",
    answer:
      "আপনার কী রোগ হয়েছে বা কোন ওষুধ খাবেন তা আমি বলতে পারি না। কেবল চিকিৎসক বা প্রশিক্ষিত স্বাস্থ্যকর্মী পরীক্ষা করতে পারেন। আপনি চাইলে আমাদের প্রশিক্ষিত সহায়কের কাছে গোপন প্রশ্ন পাঠাতে পারেন।",
    nextSteps: ["প্রশিক্ষিত সহায়কের কাছে ব্যক্তিগত প্রশ্ন পাঠান।", "কাছের যাচাইকৃত ক্লিনিক খুঁজুন।"]
  }
};

const TOPIC_LIBRARY = [
  {
    id: "menstrual",
    keywords: /period|menstrua|pad|cloth|bleed|cramp|cycle|pcod|pcos|मासिक|पीरियड|महावारी|पैड|दर्द|मासिक पाळी|மாதவிடாய்|পিরিয়ড|ঋতুস্রাব/i,
    responses: {
      en: {
        title: "Menstrual Health & Safe Hygiene Basics",
        answer:
          "A period is the natural monthly shedding of the uterus lining—usually lasting 2 to 7 days in a 21–35 day cycle. It is completely normal and clean. Change sanitary pads every 4–6 hours (or wash clean cotton cloth pads with soap and dry them in direct sunlight). Warm water compresses, light stretching, and staying hydrated help ease cramps.",
        nextSteps: [
          "Try the 'Myth vs. Fact' game to test period truths.",
          "Join the 'Adolescent & Cycle Wellness' women's circle.",
          "See a verified clinic if bleeding lasts over 7 days or causes dizziness."
        ]
      },
      hi: {
        title: "मासिक धर्म (पीरियड) और स्वच्छता की सरल जानकारी",
        answer:
          "मासिक धर्म एक प्राकृतिक प्रक्रिया है जिसमें हर महीने गर्भाशय की परत बाहर निकलती है। आमतौर पर यह 2 से 7 दिन तक रहता है और चक्र 21–35 दिनों का होता है। हर 4–6 घंटे में साफ पैड बदलें (या साफ सूती कपड़ा साबुन से धोकर सीधी धूप में सुखाएं)। पेट के निचले हिस्से पर गुनगुनी सिकाई और पानी पीने से दर्द में आराम मिलता है।",
        nextSteps: [
          "गेम्स में जाकर 'Myth vs. Fact' खेलें और सही जानकारी जानें।",
          "'किशोरी एवं मासिक धर्म स्वास्थ्य' सखी समूह से जुड़ें।",
          "अगर 7 दिन से ज्यादा रक्तस्राव हो या चक्कर आएं तो सत्यापित क्लिनिक जाएं।"
        ]
      },
      mr: {
        title: "मासिक पाळी आणि स्वच्छतेची सोपी माहिती",
        answer:
          "मासिक पाळी ही नैसर्गिक प्रक्रिया आहे आणि साधारण २ ते ७ दिवस राहते. दर ४–६ तासांनी स्वच्छ पॅड बदला किंवा धुतलेले सुती कापड थेट उन्हात वाळवा. पोटदुखीसाठी कोमट पाण्याची पिशवी वापरणे फायदेशीर ठरते.",
        nextSteps: ["'Myth vs. Fact' गेम खेळा.", "महिला गटात सामील व्हा."]
      },
      ta: {
        title: "மாதவிடாய் மற்றும் சுகாதார அடிப்படைகள்",
        answer:
          "மாதவிடாய் என்பது இயற்கையான மாதாந்திர நிகழ்வு. பொதுவாக 2 முதல் 7 நாட்கள் நீடிக்கும். 4–6 மணி நேரத்திற்கு ஒருமுறை சுத்தமான நாப்கின் மாற்றவும். சுத்தமான பருத்தி துணியை சூரிய ஒளியில் உலர்த்த வேண்டும். வெந்நீர் ஒத்தடம் வயிற்று வலியைக் குறைக்கும்.",
        nextSteps: ["விளையாட்டு பகுதியில் வினாடி-வினா விளையாடுங்கள்.", "மகளிர் குழுவில் இணையுங்கள்."]
      },
      bn: {
        title: "পিরিয়ড ও পরিচ্ছন্নতার সহজ তথ্য",
        answer:
          "পিরিয়ড বা ঋতুস্রাব একটি স্বাভাবিক প্রক্রিয়া, যা সাধারণত ২ থেকে ৭ দিন স্থায়ী হয়। প্রতি ৪–৬ ঘণ্টায় পরিষ্কার প্যাড পরিবর্তন করুন বা পরিষ্কার সুতির কাপড় সাবান দিয়ে ধুয়ে কড়া রোদে শুকান। তলপেটে হালকা গরম সেঁক ব্যথা কমাতে সাহায্য করে।",
        nextSteps: ["মিথ বনাম সত্য গেম খেলুন।", "মহিলাদের সার্কেলে যোগ দিন।"]
      }
    }
  },
  {
    id: "pregnancy",
    keywords: /pregnan|maternal|anc|baby|trimester|breastfeed|colostrum|delivery|postpartum|गर्भ|प्रेग्नें|प्रसव|स्तनपान|बाळंत|गरोदर|கர்ப்ப|பிரசவம்|গর্ভাবস্থা|সন্তান/i,
    responses: {
      en: {
        title: "Pregnancy, ANC Checkups & Maternal Care",
        answer:
          "During pregnancy, at least 4 Antenatal Care (ANC) checkups at a verified clinic help monitor blood pressure, weight, hemoglobin, and baby's growth safely. Register for an MCP card, take prescribed Iron-Folic Acid and Calcium at separate times of day, and plan transport early for safe facility delivery. After birth, start breastfeeding within 1 hour so the baby receives protective colostrum.",
        nextSteps: [
          "View the Trimester & Warning Signs guide in 'Health Guides'.",
          "Connect with expectant mothers in 'New Moms & Pregnancy Circle'.",
          "Know danger signs: severe headache, blurred vision, bleeding, or reduced baby kicks."
        ]
      },
      hi: {
        title: "गर्भावस्था, ANC जांच और माँ की देखभाल",
        answer:
          "गर्भावस्था में कम से कम 4 बार नजदीकी स्वास्थ्य केंद्र में ANC जांच जरूर करवाएं—इससे ब्लड प्रेशर, वजन और खून (हीमोग्लोबिन) की जांच समय पर होती है। आयरन और कैल्शियम की गोलियां अलग-अलग समय पर लें। जन्म के 1 घंटे के भीतर स्तनपान शुरू करें क्योंकि पहला गाढ़ा पीला दूध (कोलोस्ट्रम) शिशु को बीमारियों से बचाता है।",
        nextSteps: [
          "'स्वास्थ्य गाइड' में तीनों तिमाही और खतरे के संकेत देखें।",
          "'माँ और गर्भावस्था सखी समूह' में अन्य माताओं से जुड़ें।",
          "यदि तेज सिरदर्द, धुंधला दिखना, सूजन या रक्तस्राव हो तो तुरंत अस्पताल जाएं।"
        ]
      },
      mr: {
        title: "गरोदरपण, ANC तपासणी आणि मातृत्व काळजी",
        answer:
          "गरोदरपणात किमान ४ ANC तपासण्या करणे सुरक्षित राहण्यासाठी आवश्यक आहे. आयर्न आणि कॅल्शियम गोळ्या वेगवेगळ्या वेळी घ्या. बाळाच्या जन्मानंतर पहिल्या तासात स्तनपान सुरू करा.",
        nextSteps: ["'माँ आणि गर्भावस्था' गटाशी जोडून घ्या.", "जवळचे PHC केंद्र पहा."]
      },
      ta: {
        title: "கர்ப்பகாலம் மற்றும் தாய்மைப் பராமரிப்பு",
        answer:
          "கர்ப்ப காலத்தில் குறைந்தது 4 முறை மருத்துவ பரிசோதனை (ANC) செய்வது தாய்க்கும் சேய்க்கும் பாதுகாப்பு தரும். இரும்புச்சத்து மற்றும் கால்சியம் மாத்திரைகளை வெவ்வேறு நேரங்களில் எடுத்துக்கொள்ளவும்.",
        nextSteps: ["தாய்மார்கள் குழுவில் சேருங்கள்.", "அருகிலுள்ள சுகாதார நிலையத்தைப் பாருங்கள்."]
      },
      bn: {
        title: "গর্ভাবস্থা, ANC পরীক্ষা ও মাতৃ যত্ন",
        answer:
          "গর্ভাবস্থায় অন্তত ৪ বার স্বাস্থ্যকেন্দ্রে নিয়মিত ANC পরীক্ষা করানো জরুরি। আয়রন ও ক্যালসিয়াম ট্যাবলেট আলাদা সময়ে খাবেন। জন্মের ১ ঘণ্টার মধ্যে শিশুকে মায়ের প্রথম দুধ (কলোস্ট্রাম) খাওয়ান।",
        nextSteps: ["মাতৃ স্বাস্থ্য সার্কেলে যোগ দিন।", "কাছের স্বাস্থ্যকেন্দ্র দেখুন।"]
      }
    }
  },
  {
    id: "nutrition",
    keywords: /iron|anemia|anaemia|food|diet|nutrition|thali|calcium|vitamin|fatigue|weak|palak|spinach|jaggery|पोषण|आयरन|खून की कमी|एनीमिया|खाना|कैल्शियम|आहार|रक्तक्षय|ஊட்டச்சத்து|இரும்பு|পুষ্টি|আয়রন|রক্তাল্পতা/i,
    responses: {
      en: {
        title: "Nutrition Awareness & Beating Anemia Naturally",
        answer:
          "Women often face low iron (anemia) and low calcium. Combine affordable iron-rich foods like spinach, moringa leaves, black chana, lentils, ragi, dates, and jaggery with Vitamin C (lemon, amla, guava) so your body absorbs much more iron. Avoid tea or coffee for 1 hour before and after meals, as tannins block iron absorption.",
        nextSteps: [
          "Play the 'Sakhi Nutrition Thali Builder' game to practice balanced plates!",
          "Join 'Kitchen Garden & Iron Thali' to share local recipes.",
          "Get a simple hemoglobin check at a verified clinic if you feel tired often."
        ]
      },
      hi: {
        title: "पोषण और खून की कमी (एनीमिया) से बचाव",
        answer:
          "महिलाओं में आयरन और कैल्शियम की कमी बहुत आम है। पालक, सहजन की पत्तियां (मोरिंगा), काला चना, दाल, रागी, खजूर और गुड़ जैसी चीजें खाएं। भोजन पर नींबू या आंवला (विटामिन C) लेने से शरीर आयरन को तेजी से सोखता है। खाने के तुरंत बाद चाय या कॉफी न पिएं क्योंकि इससे आयरन शरीर में नहीं लग पाता।",
        nextSteps: [
          "'Sakhi Nutrition Thali Builder' गेम खेलकर संतुलित थाली बनाना सीखें।",
          "'पोषण और आयरन थाली समूह' में स्थानीय व्यंजन देखें।",
          "लगातार थकान रहने पर नजदीकी केंद्र में हीमोग्लोबिन जांच कराएं।"
        ]
      },
      mr: {
        title: "पोषण आणि रक्ताची कमतरता टाळण्याचे सोपे उपाय",
        answer:
          "पालक, शेवग्याची पाने, काळे चणे, नाचणी, खजूर आणि गूळ यांत भरपूर लोह असते. जेवणासोबत लिंबू किंवा आवळा घेतल्यास लोह चांगले शोषले जाते. जेवणानंतर लगेच चहा पिऊ नका.",
        nextSteps: ["'Thali Builder' गेम खेळा.", "पोषण गटात सामील व्हा."]
      },
      ta: {
        title: "ஊட்டச்சத்து மற்றும் இரத்த சோகையைத் தடுத்தல்",
        answer:
          "கீரை, முருங்கை இலை, கருப்பு கொண்டைக்கடலை, ராகி, பேரீச்சம்பழம் ஆகியவற்றில் இரும்புச்சத்து அதிகம் உள்ளது. உணவோடு எலுமிச்சை அல்லது நெல்லிக்காய் சேர்த்தால் இரும்புச்சத்து நன்கு உட்கிரகிக்கப்படும். சாப்பிட்ட உடனே டீ/காபி குடிக்க வேண்டாம்.",
        nextSteps: ["சத்துணவு தட்டு விளையாட்டை விளையாடுங்கள்.", "ஊட்டச்சத்து குழுவில் இணையுங்கள்."]
      },
      bn: {
        title: "পুষ্টি ও রক্তাল্পতা প্রতিরোধের সহজ উপায়",
        answer:
          "পালং শাক, সজনে পাতা, ছোলা, ডাল, রাগি ও খেজুরে প্রচুর আয়রন থাকে। খাবারের সাথে লেবু বা আমলকী খেলে আয়রন ভালোভাবে শোষিত হয়। খাবারের ঠিক পরে চা বা কফি খাবেন না।",
        nextSteps: ["থালি বিল্ডার গেম খেলুন।", "পুষ্টি সার্কেলে যোগ দিন।"]
      }
    }
  },
  {
    id: "mens_health",
    keywords: /men|male|prostate|heart|blood pressure|bp|sugar|diabetes|cholesterol|fitness|gym|sleep|father|husband|partner|पुरुष|हृदय|बीपी|शुगर|प्रोस्टेट|नींद|पिता/i,
    responses: {
      en: {
        title: "Men's Heart, Fitness, Sleep & Partner Wellness",
        answer:
          "Preventive care helps men stay strong across every decade! Check blood pressure and fasting blood sugar yearly after age 25, aim for 30 minutes of brisk walking or strength movement 5 days a week, prioritize 7–8 hours of sleep, and manage work stress without tobacco or alcohol. Learning about menstrual and maternal care also empowers men to be supportive partners and fathers.",
        nextSteps: [
          "Open 'Health Guides -> Men's Wellness' for the preventive screening checklist.",
          "Join 'Men's Vitality, Heart & Mental Strength' or 'Partners & Family Support' circle.",
          "Try 3 minutes of 4-7-8 calm breathing in Wellness Studio when stressed."
        ]
      },
      hi: {
        title: "पुरुष स्वास्थ्य: हृदय, फिटनेस, नींद और पारिवारिक सहयोग",
        answer:
          "रोकथाम और सही आदतें पुरुषों को हर उम्र में ऊर्जावान रखती हैं। 25 वर्ष के बाद साल में एक बार ब्लड प्रेशर और शुगर की जांच कराएं, सप्ताह में 5 दिन 30 मिनट तेज चलें, 7–8 घंटे नींद लें और तनाव कम करने के लिए तंबाकू/शराब से बचें। मासिक धर्म व गर्भावस्था की सही जानकारी होने से आप परिवार के बेहतर सहयोगी भी बनते हैं।",
        nextSteps: [
          "'स्वास्थ्य गाइड -> पुरुष स्वास्थ्य' में वार्षिक जांच सूची देखें।",
          "'पुरुष स्वास्थ्य, हृदय एवं मानसिक शक्ति' समूह से जुड़ें।",
          "तनाव कम करने के लिए 'शांति व कहानियाँ' में 4-7-8 श्वास अभ्यास करें।"
        ]
      }
    }
  },
  {
    id: "community",
    keywords: /group|circle|community|connect|women|friend|support|mentor|facilitator|mental|stress|sad|lonely|समूह|सखी|जुड़|मदद|तनाव|मन|गट|குழு|দল/i,
    responses: {
      en: {
        title: "Connecting Through Women's Sakhi Circles & Private Support",
        answer:
          "You don't have to navigate health questions alone! In SakhiCare, you can join topic-based Women's Circles (New Moms, Cycle Wellness, Nutrition Thali, Self-Help Skills, and Calm Mind), attend local/audio meetups, or submit a completely private question using an alias to a trained female facilitator.",
        nextSteps: [
          "Visit 'Women's Circles' to join a group and post anonymously if you prefer.",
          "RSVP to upcoming live audio workshops hosted by ANMs and counselors.",
          "Use 'Clinics & Private Q&A' for confidential 1-on-1 facilitator guidance."
        ]
      },
      hi: {
        title: "महिला समूह (सखी सर्कल) और निजी सहायता से जुड़ें",
        answer:
          "आप अकेली नहीं हैं! सखीकेयर में आप महिलाओं के समूहों (नई माँ, मासिक धर्म स्वास्थ्य, पोषण थाली, स्वयं सहायता और मानसिक शांति) से जुड़ सकती हैं, बिना नाम दिखाए (Anonymous) सवाल पूछ सकती हैं, या प्रशिक्षित सखी/नर्स को निजी संदेश भेज सकती हैं।",
        nextSteps: [
          "'महिला समूह' में अपनी पसंद के समूह से जुड़ें।",
          "आगामी ऑडियो कार्यशालाओं में भाग लें।",
          "निजी सलाह के लिए 'क्लिनिक व निजी सवाल' का उपयोग करें।"
        ]
      }
    }
  }
];

const AI_BRAND = {
  name: "Arogya AI",
  provider: "Arogya Cloud Intelligence",
  defaultModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  supportedModels: ["gemini-2.5-flash", "gemini-2.0-flash"]
};

function getAiStatus() {
  return {
    aiName: AI_BRAND.name,
    provider: AI_BRAND.provider,
    envConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    defaultModel: AI_BRAND.defaultModel,
    supportedModels: AI_BRAND.supportedModels
  };
}

function getLocalizedEntry(map, lang) {
  return map[lang] || map.en;
}

function cleanJsonResponse(raw = "") {
  const trimmed = String(raw || "").trim();
  const unfenced = trimmed.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(unfenced);
}

async function callLiveLLMIfConfigured({ question, language, apiKey, model, userGender }) {
  const key = String(apiKey || process.env.GEMINI_API_KEY || "").trim();
  if (!key) return { data: null, geminiNotice: null };

  const selectedModel = AI_BRAND.supportedModels.includes(model) ? model : AI_BRAND.defaultModel;
  const langInfo = SUPPORTED_LANGUAGES[language] || SUPPORTED_LANGUAGES.en;
  const profileHint =
    userGender === "men"
      ? "The user is signed into the Men's Vitality track (tailor tone respectfully for men's heart, fitness, stress, and partner/family literacy)."
      : userGender === "women"
      ? "The user is signed into the Women's Care track (tailor tone warmly for menstrual, maternal, anemia nutrition, and preventive wellness)."
      : "Tailor warmly for everyday women, men, and family readers.";

  const systemInstruction = [
    `You are ${AI_BRAND.name}, a warm, empathetic community health literacy assistant.`,
    `Respond in simple, clear ${langInfo.name} (${langInfo.native}) suitable for everyday readers.`,
    profileHint,
    "STRICT RULE: You ONLY explain general educational health information (menstrual health, maternal care, men's preventive heart/BP wellness, nutrition, sleep, stress). You MUST NEVER diagnose illnesses, interpret personal test results, or prescribe/recommend specific medicines or dosages.",
    "If the user describes urgent symptoms (heavy bleeding, fainting, blurred vision, severe chest pain, convulsions, no baby movement), instruct them to seek immediate emergency care (dial 108 / 24x7 clinic).",
    "Keep the answer clear (3-5 sentences) and return valid JSON with keys: title, answer, nextSteps (array of 2-3 short action strings)."
  ].join(" ");

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      selectedModel
    )}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `${systemInstruction}\n\nUser question: ${question}` }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.35 }
      })
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const reason = errBody?.error?.message || `Cloud AI HTTP ${res.status}`;
      return { data: null, geminiNotice: `Cloud AI unavailable (${reason}) — switched to Safe Offline Knowledge Engine.` };
    }

    const payload = await res.json();
    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return { data: null, geminiNotice: "Cloud AI returned an empty response — switched to Safe Offline Knowledge Engine." };
    }

    const parsed = cleanJsonResponse(text);
    if (parsed && parsed.answer) {
      return {
        data: {
          title: parsed.title || `${AI_BRAND.name} Guide`,
          answer: parsed.answer,
          nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps.slice(0, 3) : [],
          modelUsed: selectedModel
        },
        geminiNotice: null
      };
    }
    return { data: null, geminiNotice: "Unexpected Cloud AI format — switched to Safe Offline Knowledge Engine." };
  } catch (err) {
    return {
      data: null,
      geminiNotice: `Could not reach Cloud AI (${err.message}) — switched to Safe Offline Knowledge Engine.`
    };
  }
}

async function explainHealthTopic({ question, language = "en", apiKey = "", model = "", userGender = "" }) {
  const cleanQuestion = String(question || "").trim();
  const lang = SUPPORTED_LANGUAGES[language] ? language : "en";
  const disclaimer = DISCLAIMERS[lang] || DISCLAIMERS.en;

  if (!cleanQuestion) {
    return {
      aiName: AI_BRAND.name,
      provider: "Built-in Educational Engine",
      mode: "prompt",
      language: lang,
      title: `Ask ${AI_BRAND.name}`,
      answer: "Please type or speak a health education question about periods, pregnancy, men's heart & fitness, nutrition, or community wellness.",
      disclaimer,
      nextSteps: [],
      safetyTriggered: false,
      engine: "local-educational"
    };
  }

  if (EMERGENCY_PATTERNS.some((re) => re.test(cleanQuestion))) {
    const resp = getLocalizedEntry(EMERGENCY_RESPONSES, lang);
    return {
      aiName: AI_BRAND.name,
      provider: "Clinical Safety Guardrail",
      mode: "emergency_referral",
      language: lang,
      title: resp.title,
      answer: resp.answer,
      nextSteps: resp.nextSteps,
      disclaimer,
      safetyTriggered: true,
      recommendClinic: true,
      recommendFacilitator: false,
      engine: "safety-guardrail"
    };
  }

  if (DIAGNOSIS_OR_PRESCRIPTION_PATTERNS.some((re) => re.test(cleanQuestion))) {
    const resp = getLocalizedEntry(DIAGNOSIS_BOUNDARY_RESPONSES, lang);
    return {
      aiName: AI_BRAND.name,
      provider: "Clinical Safety Guardrail",
      mode: "boundary_redirect",
      language: lang,
      title: resp.title,
      answer: resp.answer,
      nextSteps: resp.nextSteps,
      disclaimer,
      safetyTriggered: true,
      recommendClinic: true,
      recommendFacilitator: true,
      engine: "safety-guardrail"
    };
  }

  const { data: live, geminiNotice } = await callLiveLLMIfConfigured({
    question: cleanQuestion,
    language: lang,
    apiKey,
    model,
    userGender
  });
  if (live) {
    return {
      aiName: AI_BRAND.name,
      provider: `Cloud AI (${live.modelUsed})`,
      mode: "educational",
      language: lang,
      title: live.title,
      answer: live.answer,
      nextSteps: live.nextSteps,
      disclaimer,
      safetyTriggered: false,
      recommendClinic: false,
      recommendFacilitator: false,
      engine: "cloud-live",
      modelUsed: live.modelUsed
    };
  }

  const matchedTopic = TOPIC_LIBRARY.find((t) => t.keywords.test(cleanQuestion));
  if (matchedTopic) {
    const resp = getLocalizedEntry(matchedTopic.responses, lang);
    return {
      aiName: AI_BRAND.name,
      provider: "Offline 5-Language Engine",
      mode: "educational",
      topic: matchedTopic.id,
      language: lang,
      title: resp.title,
      answer: resp.answer,
      nextSteps: resp.nextSteps,
      disclaimer,
      safetyTriggered: false,
      recommendClinic: false,
      recommendFacilitator: false,
      geminiNotice,
      engine: "local-educational"
    };
  }

  const fallback = {
    en: {
      title: `How ${AI_BRAND.name} Can Help You Learn`,
      answer:
        "I can explain menstrual hygiene, pregnancy & ANC checkups, anemia & everyday nutrition, or men's heart/BP & stress care in simple words. Add your Google Gemini API key (in backend .env or the Gemini settings box) for open-ended AI answers, or message a trained facilitator privately.",
      nextSteps: [
        "Try asking: 'How can I boost iron in everyday food?'",
        "Try asking: 'How can men protect heart health after 25?'",
        "Submit a confidential question in 'Clinics & Private Q&A'."
      ]
    },
    hi: {
      title: "सखीकेयर आपकी इस तरह मदद कर सकता है",
      answer:
        "मैं सरल भाषा में मासिक धर्म स्वच्छता, गर्भावस्था और ANC जांच, खून की कमी से बचने का पोषण, और पुरुषों के हृदय व तनाव स्वास्थ्य की जानकारी समझा सकती हूँ। ओपन सवालों के लिए Google Gemini API कुंजी जोड़ें या प्रशिक्षित फैसिलिटेटर को निजी सवाल भेजें।",
      nextSteps: [
        "पूछें: 'भोजन से आयरन कैसे बढ़ाएं?'",
        "पूछें: 'पुरुष 25 की उम्र के बाद हृदय का ध्यान कैसे रखें?'",
        "'क्लिनिक व निजी सवाल' में गोपनीय प्रश्न भेजें।"
      ]
    },
    mr: {
      title: "सखीकेअर तुम्हाला कशी मदत करू शकते",
      answer:
        "मी सोप्या भाषेत मासिक पाळीची स्वच्छता, गरोदरपण आणि ANC तपासणी, लोहयुक्त आहार आणि पुरुषांचे हृदय व तणाव व्यवस्थापन याबद्दल माहिती देऊ शकते. वैयक्तिक सल्ल्यासाठी खाजगी प्रश्न पाठवा.",
      nextSteps: ["'आरोग्य मार्गदर्शक' विभागातील सोपी कार्ड्स पहा.", "समुदाय गटात सामील व्हा."]
    },
    ta: {
      title: "சகிகேர் உங்களுக்கு எவ்வாறு உதவும்",
      answer:
        "மாதவிடாய் சுகாதாரம், கர்ப்பகாலப் பராமரிப்பு, இரும்புச்சத்து உணவு, ஆண்கள் இதய ஆரோக்கியம் மற்றும் சமூகக் குழுக்கள் குறித்து எளிய தமிழில் விளக்க முடியும். தனிப்பட்ட ஆலோசனைக்கு பயிற்சி பெற்ற உதவியாளரிடம் கேள்வி அனுப்பவும்.",
      nextSteps: ["'சுகாதார வழிகாட்டி' பகுதியைப் பார்க்கவும்.", "பயிற்சி பெற்ற உதவியாளரிடம் கேளுங்கள்."]
    },
    bn: {
      title: "সখিকেয়ার যেভাবে আপনাকে সাহায্য করতে পারে",
      answer:
        "আমি সহজ ভাষায় পিরিয়ডের স্বাস্থ্যবিধি, গর্ভাবস্থা ও ANC পরীক্ষা, আয়রনসমৃদ্ধ খাবার এবং পুরুষদের হৃদরোগ প্রতিরোধ সম্পর্কে বোঝাতে পারি। ব্যক্তিগত পরামর্শের জন্য প্রশিক্ষিত সহায়কের কাছে গোপন প্রশ্ন পাঠান।",
      nextSteps: ["'স্বাস্থ্য গাইড' বিভাগটি দেখুন।", "গোপন প্রশ্ন পাঠাতে Support ট্যাবে যান।"]
    }
  };

  const resp = getLocalizedEntry(fallback, lang);
  return {
    aiName: AI_BRAND.name,
    provider: "Offline 5-Language Engine",
    mode: "educational",
    language: lang,
    title: resp.title,
    answer: resp.answer,
    nextSteps: resp.nextSteps,
    disclaimer,
    safetyTriggered: false,
    recommendClinic: false,
    recommendFacilitator: true,
    geminiNotice,
    engine: "local-educational"
  };
}

module.exports = {
  AI_BRAND,
  SUPPORTED_LANGUAGES,
  getAiStatus,
  explainHealthTopic
};
