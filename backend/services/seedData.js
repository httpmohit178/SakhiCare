const { hashPassword } = require("../middleware/auth");

const SEED_DATA = {
  users: [
    {
      userId: "user-priya",
      name: "Priya Sharma",
      email: "priya@sakhicare.org",
      passwordHash: hashPassword("SakhiDemo@123"),
      role: "member",
      gender: "women",
      preferredLanguage: "en",
      avatarEmoji: "🌸"
    },
    {
      userId: "user-arjun",
      name: "Arjun Verma",
      email: "arjun@sakhicare.org",
      passwordHash: hashPassword("SakhiDemo@123"),
      role: "member",
      gender: "men",
      preferredLanguage: "en",
      avatarEmoji: "🏃‍♂️"
    },
    {
      userId: "user-rohan",
      name: "Rohan Mehta",
      email: "rohan@sakhicare.org",
      passwordHash: hashPassword("SakhiDemo@123"),
      role: "member",
      gender: "men",
      preferredLanguage: "en",
      avatarEmoji: "🧘‍♂️"
    },
    {
      userId: "user-kavita",
      name: "Kavita Didi",
      email: "kavita@sakhicare.org",
      passwordHash: hashPassword("SakhiDemo@123"),
      role: "facilitator",
      gender: "women",
      preferredLanguage: "hi",
      avatarEmoji: "👩‍⚕️"
    },
    {
      userId: "user-admin",
      name: "Dr. Ananya Rao",
      email: "admin@sakhicare.org",
      passwordHash: hashPassword("SakhiDemo@123"),
      role: "admin",
      gender: "women",
      preferredLanguage: "en",
      avatarEmoji: "🛡️"
    }
  ],
  circles: [
    {
      circleId: "circle-moms",
      name: "New Moms & Pregnancy Circle",
      localName: "माँ और गर्भावस्था सखी समूह",
      category: "Maternal Health",
      description:
        "A warm peer circle for expectant mothers and new moms to share ANC checkup tips, breastfeeding support, and encouragement.",
      membersCount: 148,
      joined: true,
      facilitator: "Nurse Meera (ANM)",
      nextMeetup: "Saturday, 4:00 PM · Community Hall & Audio Room",
      tags: ["Pregnancy", "ANC Visits", "Postpartum"]
    },
    {
      circleId: "circle-period",
      name: "Adolescent & Cycle Wellness",
      localName: "किशोरी एवं मासिक धर्म स्वास्थ्य",
      category: "Menstrual Health",
      description:
        "Judgement-free space for teens and women to talk openly about periods, PCOS basics, cramps comfort, and safe hygiene.",
      membersCount: 212,
      joined: true,
      facilitator: "Kavita Didi (Sakhi Facilitator)",
      nextMeetup: "Wednesday, 5:30 PM · Online Voice Circle",
      tags: ["Menstrual Hygiene", "First Period", "PCOS Awareness"]
    },
    {
      circleId: "circle-nutrition",
      name: "Kitchen Garden & Iron Thali",
      localName: "पोषण और आयरन थाली समूह",
      category: "Nutrition",
      description:
        "Swap low-cost iron, calcium, and protein-rich recipes using local greens, millets, jaggery, moringa, and lentils.",
      membersCount: 184,
      joined: false,
      facilitator: "Anjali (Nutrition Volunteer)",
      nextMeetup: "Sunday, 11:00 AM · Recipe & Kitchen Demo",
      tags: ["Anemia Prevention", "Local Foods", "Maternal Diet"]
    },
    {
      circleId: "circle-shg",
      name: "Sakhi Self-Help & Livelihood",
      localName: "सखी स्वयं सहायता एवं कौशल समूह",
      category: "Community & Skills",
      description:
        "Women supporting women with digital literacy, micro-savings habits, sanitary pad micro-enterprises, and mutual support.",
      membersCount: 96,
      joined: false,
      facilitator: "Sunita Behn (SHG Coordinator)",
      nextMeetup: "Friday, 3:00 PM · Block Resource Center",
      tags: ["Self-Help Group", "Skills", "Peer Support"]
    },
    {
      circleId: "circle-mind",
      name: "Calm Mind & Postpartum Support",
      localName: "मन की बात और मानसिक स्वास्थ्य",
      category: "Mental Wellness",
      description:
        "Safe listening circle for stress, caregiver fatigue, postpartum emotions, and gentle breathing practices.",
      membersCount: 129,
      joined: true,
      facilitator: "Dr. Ritu (Counselor)",
      nextMeetup: "Thursday, 6:00 PM · Guided Audio Circle",
      tags: ["Stress Relief", "Postpartum Care", "Listening"]
    },
    {
      circleId: "circle-mens",
      name: "Men's Vitality, Heart & Mental Strength",
      localName: "पुरुष स्वास्थ्य, हृदय एवं मानसिक शक्ति समूह",
      category: "Men's Health",
      audience: "men",
      description:
        "Open, stigma-free circle for men to discuss heart & blood pressure fitness, work stress, sleep, prostate awareness, and supporting family health.",
      membersCount: 164,
      joined: true,
      facilitator: "Dr. Aarav (Community Physician)",
      nextMeetup: "Saturday, 6:30 PM · Fitness & Heart Q&A",
      tags: ["Heart & BP", "Stress Relief", "Men's Wellness"]
    },
    {
      circleId: "circle-partners",
      name: "Partners, Fathers & Family Support",
      localName: "परिवार, जीवनसाथी एवं पितृत्व सहयोग समूह",
      category: "Family & Partners",
      audience: "all",
      description:
        "Where men and women learn together—supporting pregnant partners, sharing household care, breaking period stigma, and building healthy homes.",
      membersCount: 192,
      joined: true,
      facilitator: "Nurse Meera & Dr. Aarav",
      nextMeetup: "Sunday, 5:00 PM · Together for Health",
      tags: ["Partner Care", "Fatherhood", "Stigma Free"]
    }
  ],

  posts: [
    {
      postId: "post-1",
      circleId: "circle-nutrition",
      author: "Rekha S.",
      isAnonymous: false,
      badge: "Iron Champion",
      timeAgo: "2 hours ago",
      title: "Easy drumstick (moringa) & lentil soup that helped my energy!",
      body: "Our ASHA didi reminded us to squeeze lemon juice on palak and dal so the body absorbs plant iron better—and avoid tea right after meals. My daughter actually loved this soup!",
      reactions: { helpful: 24, strength: 11, meToo: 6 },
      replies: [
        {
          replyId: "rep-1",
          author: "Anjali (Nutrition Volunteer)",
          text: "Great tip Rekha! Vitamin C (lemon, amla, guava) boosts non-heme iron absorption significantly, while tea/coffee tannins block it if taken within 1 hour of eating.",
          timeAgo: "1 hour ago"
        }
      ]
    },
    {
      postId: "post-2",
      circleId: "circle-period",
      author: "Sakhi-Rose (Anonymous)",
      isAnonymous: true,
      badge: "Verified Member",
      timeAgo: "5 hours ago",
      title: "Talking to my 12-year-old sister before her first period",
      body: "Used the menstrual guide cards in Hindi with my younger sister today. She felt so relieved knowing cramps and irregular early cycles are normal and nothing to be ashamed of.",
      reactions: { helpful: 38, strength: 29, meToo: 14 },
      replies: [
        {
          replyId: "rep-2",
          author: "Kavita Didi (Sakhi Facilitator)",
          text: "You gave her such a strong gift of confidence. Early honest conversations replace years of fear and myths.",
          timeAgo: "4 hours ago"
        }
      ]
    },
    {
      postId: "post-3",
      circleId: "circle-moms",
      author: "Pooja M.",
      isAnonymous: false,
      badge: "3rd Trimester",
      timeAgo: "Yesterday",
      title: "Checklist before going for my 3rd ANC checkup at the PHC",
      body: "Taking my Mother-Child Protection (MCP) card, writing down my questions about swelling and baby kicks, and going with my sister. Sharing in case it helps other first-time moms!",
      reactions: { helpful: 42, strength: 18, meToo: 19 },
      replies: []
    }
  ],

  events: [
    {
      eventId: "evt-1",
      circleId: "circle-moms",
      title: "Maternal Nutrition & Safe Delivery Q&A",
      date: "Sat · 4:00 PM",
      mode: "Audio + Local Hall",
      host: "Nurse Meera (ANM)",
      rsvpCount: 34,
      rsvped: false
    },
    {
      eventId: "evt-2",
      circleId: "circle-period",
      title: "Reusable Cloth Pad Care & Hygiene Workshop",
      date: "Wed · 5:30 PM",
      mode: "Live Audio Circle",
      host: "Kavita Didi",
      rsvpCount: 51,
      rsvped: true
    },
    {
      eventId: "evt-3",
      circleId: "circle-mind",
      title: "15-Minute Evening Breathwork for Busy Caregivers",
      date: "Thu · 6:00 PM",
      mode: "Audio Room",
      host: "Dr. Ritu (Counselor)",
      rsvpCount: 28,
      rsvped: false
    }
  ],

  clinics: [
    {
      clinicId: "clinic-1",
      name: "Janani Primary Health Centre (PHC)",
      type: "Government PHC",
      district: "Central Block",
      distanceKm: 1.4,
      verified: true,
      freeCare: true,
      open24x7: true,
      femaleStaff: true,
      hours: "Open 24 Hours (Maternity Wing)",
      phone: "011-2345-6701",
      services: ["Antenatal Checkups (ANC)", "Iron & Folic Acid Tablets", "Safe Delivery", "Immunization"],
      notes: "ASHA & ANM desk available every morning 9 AM – 2 PM."
    },
    {
      clinicId: "clinic-2",
      name: "Sakhi Mahila Swasthya Kendra",
      type: "Community Women's Clinic",
      district: "East Market",
      distanceKm: 2.8,
      verified: true,
      freeCare: false,
      open24x7: false,
      femaleStaff: true,
      hours: "Mon–Sat · 9:00 AM – 6:30 PM",
      phone: "011-2345-6782",
      services: ["Menstrual & PCOS Counseling", "Hemoglobin Testing", "Ultrasound Referral", "Breast & Cervical Screening"],
      notes: "Sliding-scale low fees for SHG members."
    },
    {
      clinicId: "clinic-3",
      name: "District Maternal & Child Hospital",
      type: "District Referral Hospital",
      district: "Civil Lines",
      distanceKm: 5.2,
      verified: true,
      freeCare: true,
      open24x7: true,
      femaleStaff: true,
      hours: "Open 24 Hours · Emergency Obstetric Care",
      phone: "108 / 011-2345-9900",
      services: ["Emergency Maternal Care", "C-Section & NICU", "Blood Bank", "Postpartum Care"],
      notes: "108 free ambulance drops directly at emergency gate."
    },
    {
      clinicId: "clinic-4",
      name: "Udaan Adolescent & Tele-Health Hub",
      type: "Youth & Counseling Center",
      district: "Station Road",
      distanceKm: 3.1,
      verified: true,
      freeCare: true,
      open24x7: false,
      femaleStaff: true,
      hours: "Tue–Sun · 10:00 AM – 5:00 PM",
      phone: "14416 / 011-2345-4411",
      services: ["Adolescent Health", "Mental Health Counseling", "Sanitary Pad Bank", "Confidential Guidance"],
      notes: "Private counseling rooms with female facilitators."
    }
  ],

  questions: [
    {
      questionId: "q-101",
      trackingCode: "SKH-4821",
      alias: "Lotus-19",
      category: "Menstrual Health",
      language: "hi",
      question: "Is it safe to bathe and wash hair during periods? My family says it stops the flow.",
      status: "answered",
      isPublicAnonymized: true,
      submittedAt: "2026-12-02",
      facilitatorName: "Kavita Didi (Trained Health Facilitator)",
      answer:
        "Yes, bathing and washing your hair with clean warm or normal water during your period is completely safe and healthy! Keeping clean actually prevents skin irritation and infections. Warm baths can even ease period cramps."
    },
    {
      questionId: "q-102",
      trackingCode: "SKH-7390",
      alias: "Asha-Mom",
      category: "Pregnancy & Maternal",
      language: "en",
      question: "I am 5 months pregnant and my ankles look slightly puffy in the evening. Should I mention it at my checkup?",
      status: "answered",
      isPublicAnonymized: true,
      submittedAt: "2026-12-03",
      facilitatorName: "Nurse Meera (ANM Facilitator)",
      answer:
        "Mild ankle puffiness late in the day can be common in pregnancy, especially if standing long hours. However, ALWAYS mention swelling to your doctor/ANM so they can check your blood pressure and urine. Go immediately to a clinic if swelling is sudden in your face/hands, or comes with severe headache or blurred vision."
    }
  ],

  guides: {
    menstrual: [
      {
        id: "m-1",
        title: "Understanding the 21–35 Day Cycle",
        summary: "A typical adult cycle ranges from 21 to 35 days (21–45 days in teens). Bleeding usually lasts 2–7 days.",
        keyPoints: [
          "Day 1 is the first day of bright red menstrual bleeding.",
          "Mild lower belly cramps happen because the uterus gently contracts to shed its lining.",
          "Change sanitary pads every 4–6 hours (or wash/dry cloth pads in direct sunlight)."
        ],
        redFlags: "Seek a verified clinic if bleeding lasts >7 days, soaks a pad every hour for 2+ hours, or causes dizziness."
      },
      {
        id: "m-2",
        title: "Breaking Period Myths Safely",
        summary: "Menstrual blood is natural and clean—not impure. Everyday activities remain safe.",
        keyPoints: [
          "Myth: You shouldn't bathe or touch plants/pickles. Fact: Regular bathing prevents infections.",
          "Myth: Exercise makes cramps worse. Fact: Gentle walking and stretching improve blood flow and reduce pain.",
          "Never use unwashed rags or ash; clean cotton cloth dried completely in sunlight or clean pads are safe."
        ],
        redFlags: "Foul-smelling discharge, fever, or severe pain not relieved by rest needs medical checkup."
      },
      {
        id: "m-3",
        title: "Comfort & Cramp Care at Home",
        summary: "Simple low-cost comfort steps alongside proper hydration.",
        keyPoints: [
          "Place a warm water bottle or warm cloth on the lower abdomen for 15–20 minutes.",
          "Drink warm water, fennel/ginger tea, and eat light iron-rich meals.",
          "Track your cycle dates to notice patterns and prepare supplies early."
        ],
        redFlags: "Pain so severe it stops daily movement or school/work every month should be evaluated by a gynecologist."
      }
    ],
    maternal: [
      {
        id: "p-1",
        title: "4 Essential Antenatal Care (ANC) Visits",
        summary: "Regular checkups protect both mother and baby by catching anemia or blood pressure changes early.",
        keyPoints: [
          "Register early at your nearest PHC or clinic to receive your Mother-Child Protection (MCP) card.",
          "Take prescribed Iron-Folic Acid (IFA) and Calcium tablets (take Iron and Calcium at different times of day!).",
          "Get blood pressure, weight, hemoglobin, and TT/Td vaccination checked as scheduled."
        ],
        redFlags: "Danger signs: vaginal bleeding, severe headache, blurred vision, high fever, sudden face/hand swelling, or reduced baby movements."
      },
      {
        id: "p-2",
        title: "Trimester-by-Trimester Snapshot",
        summary: "What changes naturally across the 9 months of pregnancy.",
        keyPoints: [
          "1st Trimester (Weeks 1–12): Morning nausea and tiredness are common; eat small frequent meals and take folic acid.",
          "2nd Trimester (Weeks 13–27): Baby kicks usually begin around 18–22 weeks; focus on extra protein and iron.",
          "3rd Trimester (Weeks 28–40): Plan safe transport to a verified facility, pack clean clothes and MCP card."
        ],
        redFlags: "Never ignore leaking watery fluid, persistent vomiting unable to keep fluids down, or convulsions."
      },
      {
        id: "p-3",
        title: "First 6 Weeks After Birth (Postpartum)",
        summary: "Mother's recovery and newborn warmth are just as important as delivery.",
        keyPoints: [
          "Start breastfeeding within the first hour of birth (colostrum gives vital immunity).",
          "Rest, drink plenty of fluids, and eat warm nutritious foods with extra calories and iron.",
          "Talk openly if feeling deeply sad, overwhelmed, or anxious beyond 2 weeks—postpartum support helps."
        ],
        redFlags: "Heavy bleeding soaking pads, foul discharge, high fever, or painful red breast swelling require prompt clinic care."
      }
    ],
    nutrition: [
      {
        id: "n-1",
        title: "Beating Anemia with Everyday Foods",
        summary: "More than half of women face low iron/hemoglobin; smart food pairing boosts absorption naturally.",
        keyPoints: [
          "Iron-rich foods: spinach, amaranth (chaulai), moringa leaves, black chana, rajma, ragi, dates, jaggery, eggs/fish.",
          "Vitamin C partner: Always pair plant iron with lemon, amla, orange, or tomato to multiply absorption.",
          "Timing rule: Avoid tea or coffee 1 hour before and after meals because tannins block iron uptake."
        ],
        redFlags: "Persistent extreme fatigue, pale inner eyelids, shortness of breath, or rapid heartbeat warrant a hemoglobin test."
      },
      {
        id: "n-2",
        title: "Calcium & Vitamin D for Strong Bones",
        summary: "Crucial for growing teens, pregnant/breastfeeding mothers, and preventing joint pain later in life.",
        keyPoints: [
          "Sources: ragi (finger millet), sesame seeds (til), milk, curd, paneer, small fish, and green leafy veggies.",
          "15–20 minutes of morning sunlight on arms/face helps the body make Vitamin D.",
          "Remember: Don't take calcium supplements at the exact same meal as iron tablets—space them by 2+ hours."
        ],
        redFlags: "Frequent muscle cramps or bone pain should be discussed with a health worker."
      }
    ],
    mens: [
      {
        id: "mn-1",
        title: "Heart, Blood Pressure & Metabolic Health",
        summary: "Indian men face earlier heart and blood-sugar risks—simple daily habits protect lifelong stamina.",
        keyPoints: [
          "Check blood pressure and fasting blood sugar at least once a year after age 25–30.",
          "Aim for 30 minutes of brisk walking/cycling 5 days a week and limit excess salt, fried snacks, and sugary tea.",
          "Swap refined carbs for whole grains like ragi, jowar, dal, and seasonal vegetables for steady energy."
        ],
        redFlags: "Chest tightness, jaw/arm pain, sudden shortness of breath, or dizziness require immediate 108 emergency care."
      },
      {
        id: "mn-2",
        title: "Men's Mental Health, Stress & Quality Sleep",
        summary: "Men often carry silent financial or work pressure—talking openly and resting well is real strength.",
        keyPoints: [
          "Aim for 7–8 hours of regular sleep; avoid heavy screen scrolling or late caffeine before bed.",
          "Use 4-7-8 calm breathing for 3 minutes when feeling irritable, tense, or burnt out.",
          "Avoid using tobacco or alcohol to cope with stress—connect in Men's Vitality Circle or call 14416 (Tele-MANAS)."
        ],
        redFlags: "Persistent hopelessness, panic, or sleep loss lasting >2 weeks deserves compassionate professional counseling."
      },
      {
        id: "mn-3",
        title: "Prostate, Reproductive & Preventive Literacy",
        summary: "Knowing normal body changes and early screening keeps men healthy across every decade.",
        keyPoints: [
          "Notice urinary changes (burning, frequent night waking, weak flow) early rather than ignoring discomfort.",
          "Stay hydrated with clean water and eat zinc/antioxidant-rich foods like pumpkin seeds, chana, and tomatoes.",
          "Discuss family history of diabetes, hypertension, or prostate issues during routine clinic checkups."
        ],
        redFlags: "Blood in urine, painful urination, testicular lumps/swelling, or fever should be evaluated by a clinician promptly."
      }
    ],
    shared: [
      {
        id: "sh-1",
        title: "Being a Supportive Partner & Father",
        summary: "Healthy families thrive when men and women share care—from menstrual dignity to pregnancy & child nutrition.",
        keyPoints: [
          "Learn basic menstrual & pregnancy warning signs so you can act fast and remove household stigma.",
          "Accompany your partner to ANC checkups, help organize MCP cards, and share lifting/chores.",
          "Encourage balanced iron-rich meals for daughters, sisters, and mothers alongside your own protein & heart goals."
        ],
        redFlags: "Never delay clinic travel if a family member shows pregnancy danger signs or chest pain."
      }
    ]
  },

  games: {
    mythQuiz: [
      {
        id: "mq-1",
        statement: "Taking a bath or washing hair during menstruation can harm the womb or stop bleeding.",
        isFact: false,
        category: "Menstrual Health",
        explanation: "MYTH! Warm baths and regular hygiene are completely safe during periods, prevent infections, and actually soothe cramps."
      },
      {
        id: "mq-2",
        statement: "Squeezing lemon juice over spinach or dal helps your body absorb more iron.",
        isFact: true,
        category: "Nutrition",
        explanation: "FACT! Vitamin C turns plant-based iron into a form your gut absorbs much more easily."
      },
      {
        id: "mq-3",
        statement: "Drinking tea immediately after an iron-rich meal improves iron absorption.",
        isFact: false,
        category: "Nutrition",
        explanation: "MYTH! Tannins in tea and coffee bind to iron and reduce absorption. Wait at least 1 hour before or after meals."
      },
      {
        id: "mq-4",
        statement: "A pregnant woman needs at least 4 regular Antenatal Care (ANC) checkups even if she feels completely fine.",
        isFact: true,
        category: "Maternal Health",
        explanation: "FACT! Conditions like high blood pressure or anemia can develop silently; regular checkups catch them early and safely."
      },
      {
        id: "mq-5",
        statement: "Severe sudden swelling of the face and hands with headache during pregnancy is a normal symptom you can wait out at home.",
        isFact: false,
        category: "Maternal Health",
        explanation: "MYTH! Sudden face/hand swelling with headache or blurred vision can signal pre-eclampsia and needs urgent clinic evaluation."
      },
      {
        id: "mq-6",
        statement: "Colostrum (the thick yellowish first breast milk) is the baby's first natural immunity shield.",
        isFact: true,
        category: "Maternal Health",
        explanation: "FACT! Colostrum is packed with protective antibodies and nutrients—it should never be discarded."
      },
      {
        id: "mq-7",
        statement: "Clean cotton cloth pads are safe if washed thoroughly with soap and dried completely in direct sunlight.",
        isFact: true,
        category: "Menstrual Health",
        explanation: "FACT! Sunlight acts as a natural disinfectant. Never wear damp cloth or dry pads hidden in dark, moist corners."
      },
      {
        id: "mq-8",
        statement: "Iron tablets and Calcium tablets should always be swallowed together in the same gulp.",
        isFact: false,
        category: "Nutrition",
        explanation: "MYTH! Calcium competes with iron absorption in the gut. Take them at separate times (for example, iron after lunch, calcium after dinner)."
      }
    ],

    thaliFoods: [
      { id: "f-ragi", name: "Ragi Roti (2 pcs)", icon: "🫓", iron: 4, calcium: 6, protein: 3, vitC: 0, note: "Rich in calcium & fiber" },
      { id: "f-palak", name: "Palak-Moringa Sabzi", icon: "🥬", iron: 6, calcium: 4, protein: 2, vitC: 3, note: "Leafy iron & folate powerhouse" },
      { id: "f-dal", name: "Moong / Masoor Dal", icon: "🍲", iron: 3, calcium: 1, protein: 6, vitC: 0, note: "Easy-to-digest plant protein" },
      { id: "f-lemon", name: "Fresh Lemon / Amla", icon: "🍋", iron: 0, calcium: 0, protein: 0, vitC: 7, note: "Supercharges iron absorption!" },
      { id: "f-curd", name: "Curd / Buttermilk", icon: "🥛", iron: 0, calcium: 6, protein: 4, vitC: 0, note: "Calcium & gut-friendly probiotics" },
      { id: "f-chana", name: "Sprouted Black Chana", icon: "🫘", iron: 5, calcium: 2, protein: 5, vitC: 2, note: "Iron + protein booster" },
      { id: "f-til", name: "Til-Jaggery Chikki", icon: "🍯", iron: 4, calcium: 5, protein: 2, vitC: 0, note: "Sesame calcium + jaggery iron" },
      { id: "f-guava", name: "Guava / Orange", icon: "🍐", iron: 1, calcium: 1, protein: 1, vitC: 8, note: "Very high Vitamin C" },
      { id: "f-tea", name: "Strong Milk Tea (With Meal)", icon: "☕", iron: -4, calcium: 1, protein: 1, vitC: 0, note: "Watch out! Blocks iron absorption if drunk with meals" }
    ],

    memoryPairs: [
      { id: "mp-1", left: "Lemon + Spinach", right: "Boosts Iron Absorption" },
      { id: "mp-2", left: "Sunlight Drying", right: "Disinfects Cloth Pads" },
      { id: "mp-3", left: "4+ ANC Visits", right: "Safe Pregnancy Tracking" },
      { id: "mp-4", left: "Warm Compress", right: "Eases Period Cramps" },
      { id: "mp-5", left: "Ragi & Sesame", right: "Strong Bones (Calcium)" },
      { id: "mp-6", left: "Colostrum Milk", right: "Newborn First Immunity" }
    ],

    spinChallenges: [
      {
        id: "sp-1",
        label: "Iron Power",
        color: "#d95f43",
        question: "Which everyday kitchen habit helps plant iron from spinach absorb up to 3x better?",
        options: ["Adding lemon or amla juice", "Drinking strong milk tea right after"],
        correctIndex: 0,
        tip: "Vitamin C converts plant iron into a form your gut absorbs easily—save tea for 1 hour later!"
      },
      {
        id: "sp-2",
        label: "Cycle Truth",
        color: "#6b214f",
        question: "How often should a sanitary pad or clean cloth pad be changed during a normal day?",
        options: ["Every 4 to 6 hours", "Once every 14 hours"],
        correctIndex: 0,
        tip: "Changing pads every 4–6 hours prevents skin irritation, odor, and infections."
      },
      {
        id: "sp-3",
        label: "ANC Safety",
        color: "#256858",
        question: "At least how many Antenatal Care (ANC) checkups are recommended during pregnancy?",
        options: ["At least 4 checkups", "Only if pain starts"],
        correctIndex: 0,
        tip: "4+ ANC checkups catch blood pressure or low hemoglobin early, keeping both mother and baby safe."
      },
      {
        id: "sp-4",
        label: "Bone Health",
        color: "#c98a18",
        question: "Why should Iron tablets and Calcium tablets be taken at separate times of day?",
        options: ["Calcium blocks iron absorption if taken together", "They taste bitter together"],
        correctIndex: 0,
        tip: "Take Iron after lunch with citrus/water, and Calcium after dinner—spaced by at least 2 hours."
      },
      {
        id: "sp-5",
        label: "First Milk",
        color: "#8b3a62",
        question: "When should breastfeeding ideally start after a safe delivery?",
        options: ["Within the first 1 hour (giving colostrum)", "After 3 days"],
        correctIndex: 0,
        tip: "Colostrum (first yellowish milk) is packed with antibodies—your baby's first natural immunity shield."
      },
      {
        id: "sp-6",
        label: "Calm Mind",
        color: "#3f7d6d",
        question: "What simple breathing rhythm helps soothe period cramps and caregiver anxiety?",
        options: ["Slow 4-second inhale, 7-second hold, 8-second exhale", "Holding breath tightly"],
        correctIndex: 0,
        tip: "Slow exhales signal the nervous system to relax tense abdominal and shoulder muscles."
      }
    ]
  },

  stories: [
    {
      storyId: "story-1",
      title: "How Our Village Girls Built a Sunlight Pad Drying Corner",
      speaker: "Kavita Didi · Sakhi Facilitator",
      topic: "Menstrual Dignity",
      durationLabel: "2 min audio story",
      summary: "Replacing shame with clean sunlight hygiene boosted school attendance for 40 adolescent girls.",
      script:
        "For years, girls in our block dried reusable cotton cloths under beds because they felt shy. Once our Adolescent Circle talked openly with mothers, three families set up a clean, breezy rooftop line in direct sunlight. Within two months, infections dropped and girls stopped missing school during periods.",
      applauseCount: 42
    },
    {
      storyId: "story-2",
      title: "From Tiredness to Energy: Meera's Kitchen Garden Thali",
      speaker: "Anjali · Nutrition Volunteer",
      topic: "Beating Anemia",
      durationLabel: "2 min audio story",
      summary: "Small tweaks—lemon on dal, moringa leaves, and spacing out evening tea—lifted daily stamina.",
      script:
        "When Meera felt dizzy climbing stairs, her PHC hemoglobin check showed mild anemia. Instead of expensive supplements alone, she grew two moringa saplings, added sprouted black chana twice a week, squeezed fresh lemon on dal, and shifted her chai to one hour after lunch. Within eight weeks her energy returned.",
      applauseCount: 37
    },
    {
      storyId: "story-3",
      title: "Why Asking One Question Early Protected My Sister",
      speaker: "Pooja · New Moms Circle",
      topic: "Maternal Safety",
      durationLabel: "2 min audio story",
      summary: "Recognizing sudden facial swelling and headache early led to timely clinic care at 8 months.",
      script:
        "During her eighth month, my sister noticed sudden puffiness around her eyes and a sharp headache. Because we had read the Pregnancy Warning Signs card in SakhiCare, we didn't wait for morning—we went straight to the 24x7 PHC. Early blood pressure care kept both mother and baby healthy.",
      applauseCount: 54
    }
  ],

  ancMilestones: [
    { id: "anc-1", phase: "Month 1–3 (1st Trimester)", task: "Early PHC registration, Mother-Child Protection (MCP) card & Folic Acid" },
    { id: "anc-2", phase: "Month 3–4", task: "1st ANC Checkup: BP, weight, hemoglobin & urine screening + Td-1 vaccine" },
    { id: "anc-3", phase: "Month 5–6 (2nd Trimester)", task: "2nd ANC Checkup: Start daily Iron-Folic Acid & Calcium (spaced 2+ hrs apart)" },
    { id: "anc-4", phase: "Month 7", task: "3rd ANC Checkup: Baby growth & position check + Td-2 / booster check" },
    { id: "anc-5", phase: "Month 8–9 (3rd Trimester)", task: "4th ANC Checkup: Birth preparedness plan, 108 contact & hospital bag ready" },
    { id: "anc-6", phase: "Within 1 Hour of Birth", task: "Early breastfeeding (colostrum) & skin-to-skin warmth" }
  ],

  cyclePhases: [
    {
      id: "phase-menstrual",
      days: "Days 1–5",
      name: "Menstrual Phase",
      emoji: "🌺",
      energy: "Restorative",
      whatHappens: "The uterus sheds its lining; estrogen & progesterone are at their lowest.",
      foods: "Warm dal/khichdi, spinach + lemon, jaggery, dates, ginger tea.",
      comfort: "Warm water bottle on lower belly, 4-7-8 calm breathing, extra sleep."
    },
    {
      id: "phase-follicular",
      days: "Days 6–13",
      name: "Follicular Phase",
      emoji: "🌱",
      energy: "Rising Energy",
      whatHappens: "Estrogen rises gently as the body prepares an egg; mood and stamina lift.",
      foods: "Sprouted black chana, seasonal fruits, curd/buttermilk, ragi.",
      comfort: "Great window for brisk walking, learning new skills, or SHG meetups."
    },
    {
      id: "phase-ovulation",
      days: "Around Day 14",
      name: "Ovulation Window",
      emoji: "☀️",
      energy: "Peak Vitality",
      whatHappens: "An egg is released; mild one-sided pelvic twinge or clear discharge can be normal.",
      foods: "Hydrating fluids, leafy greens, nuts/seeds, fresh guava or orange.",
      comfort: "Stay well hydrated and keep light movement steady."
    },
    {
      id: "phase-luteal",
      days: "Days 15–28",
      name: "Luteal Phase",
      emoji: "🌙",
      energy: "Winding Down",
      whatHappens: "Progesterone rises; mild bloating, breast tenderness, or mood shifts can appear before periods.",
      foods: "Til-jaggery chikki, banana, magnesium-rich greens, less salty fried snacks.",
      comfort: "Gentle stretching, reduce evening caffeine, talk openly in Calm Mind Circle."
    }
  ],

  polls: [
    {
      pollId: "poll-1",
      circleId: "circle-nutrition",
      question: "Which Sunday Kitchen Demo would help your family most?",
      options: [
        { optionId: "opt-1a", label: "🥬 Low-cost Iron & Moringa Thali", votes: 28 },
        { optionId: "opt-1b", label: "🤰 Pregnancy Calcium & Protein Snacks", votes: 19 },
        { optionId: "opt-1c", label: "🥣 Easy Baby Weaning Porridge (6m+)", votes: 14 }
      ]
    },
    {
      pollId: "poll-2",
      circleId: "circle-period",
      question: "What helped you most when learning about menstrual care?",
      options: [
        { optionId: "opt-2a", label: "🎧 Audio guides in local language", votes: 34 },
        { optionId: "opt-2b", label: "👩‍⚕️ Private Q&A with a female facilitator", votes: 41 },
        { optionId: "opt-2c", label: "🎮 Myth-busting games with friends", votes: 22 }
      ]
    }
  ],

  journalEntries: [
    {
      entryId: "j-1",
      profileKey: "default",
      dateLabel: "3 days ago",
      mood: "Tired",
      energy: 2,
      note: "Tried palak dal with fresh lemon juice instead of tea after lunch."
    },
    {
      entryId: "j-2",
      profileKey: "default",
      dateLabel: "Yesterday",
      mood: "Calm",
      energy: 4,
      note: "Did 2 cycles of 4-7-8 breathing before sleep—felt much lighter."
    },
    {
      entryId: "j-3",
      profileKey: "default",
      dateLabel: "Today",
      mood: "Energized",
      energy: 5,
      note: "Morning 15-min walk + attended Adolescent Circle meetup!"
    }
  ],

  scoreState: {
    profileKey: "default",
    sakhiPoints: 140,
    streakDays: 3,
    mythBestScore: 6,
    thaliCompleted: 1,
    memoryBestMoves: null,
    spinCompleted: 0,
    badges: ["Early Learner", "Circle Friend"]
  },

  screeningChecklists: {
    women: [
      { id: "sw-1", phase: "Annual (15–49 yrs)", task: "Hemoglobin (anemia) & blood pressure check at PHC/clinic" },
      { id: "sw-2", phase: "Monthly Self-Awareness", task: "Track cycle regularity & note unusually heavy/painful bleeding" },
      { id: "sw-3", phase: "Ages 21–65", task: "Regular cervical & breast wellness screening as guided by doctor" },
      { id: "sw-4", phase: "Bone & Energy", task: "Vitamin D morning sun (15–20 mins) + ragi/sesame/curd calcium" }
    ],
    men: [
      { id: "sm-1", phase: "Annual (25+ yrs)", task: "Blood Pressure, Fasting Blood Sugar & Lipid (Cholesterol) check" },
      { id: "sm-2", phase: "Weekly Fitness", task: "150 mins brisk walk / strength movement + waist & hydration check" },
      { id: "sm-3", phase: "Mental & Sleep", task: "7+ hours sleep & tobacco/alcohol-free stress habits" },
      { id: "sm-4", phase: "Ages 40–50+", task: "Discuss prostate & heart preventive screening with physician" }
    ]
  },

  communityLeaderboard: [
    { rank: 1, name: "Priya Sharma", avatar: "🌸", focus: "Women's Wellness", points: 320, badge: "Iron Champion" },
    { rank: 2, name: "Arjun Verma", avatar: "🏃‍♂️", focus: "Men's Heart & Partner Care", points: 285, badge: "Myth Buster" },
    { rank: 3, name: "Rekha S.", avatar: "🥬", focus: "Nutrition Thali", points: 240, badge: "Daily Tracker" },
    { rank: 4, name: "Rohan K.", avatar: "💪", focus: "Calm Mind Circle", points: 210, badge: "Wellness Explorer" }
  ]
};

module.exports = { SEED_DATA };
