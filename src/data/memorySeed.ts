import type { MemoryGameMeta, MemoryLesson } from '../types/memory';

export const INITIAL_MEMORY_GAMES: MemoryGameMeta[] = [
  {
    id: 'memory-match',
    title: 'Juftlik toping',
    emoji: '🃏',
    shortDesc: 'Emoji juftliklarini eng kam urinishda va tezkor toping',
    memoryType: 'visual',
    memoryTypeLabel: "Ko'rish",
    sortOrder: 1,
    active: true,
  },
  {
    id: 'number-memory',
    title: 'Raqamlar xotirasi',
    emoji: '🔢',
    shortDesc: 'Ketma-ket raqamlarni eslab qoling va tartib bilan kiriting',
    memoryType: 'numbers',
    memoryTypeLabel: 'Raqamlar',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'sequence-simon',
    title: 'Ketma-ketlik',
    emoji: '🎹',
    shortDesc: 'Shisha tugmalarning yonish tartibi va ohangini takrorlang',
    memoryType: 'working',
    memoryTypeLabel: 'Ish xotirasi',
    sortOrder: 3,
    active: true,
  },
  {
    id: 'grid-pattern',
    title: 'Joylashuvni eslang',
    emoji: '🧩',
    shortDesc: 'Setkada qisqa yongan kataklarning aniq o‘rnini toping',
    memoryType: 'visual',
    memoryTypeLabel: "Ko'rish",
    sortOrder: 4,
    active: true,
  },
  {
    id: 'word-memory',
    title: "So'zlar xotirasi",
    emoji: '🔤',
    shortDesc: "Ko'rsatilgan so'zlarni va dars lug'atingizdagi so'zlarni ajrating",
    memoryType: 'words',
    memoryTypeLabel: "So'zlar",
    sortOrder: 5,
    active: true,
  },
  {
    id: 'spot-change',
    title: "Nima o'zgardi?",
    emoji: '👁️',
    shortDesc: "Qisqa tanaffusdan so'ng qaysi belgi o'zgarganini aniqlang",
    memoryType: 'visual',
    memoryTypeLabel: "Ko'rish",
    sortOrder: 6,
    active: true,
  },
  {
    id: 'n-back',
    title: 'N-back',
    emoji: '🧠',
    shortDesc: 'N qadam oldingi belgi bilan bir xilligini tezkor tekshiring',
    memoryType: 'working',
    memoryTypeLabel: 'Ish xotirasi',
    sortOrder: 7,
    active: true,
  },
  {
    id: 'flash-count',
    title: "Tezkor ko'rish",
    emoji: '⚡',
    shortDesc: "1-2 soniya ichida ko'ringan obyektlar soni va turini toping",
    memoryType: 'visual',
    memoryTypeLabel: "Ko'rish",
    sortOrder: 8,
    active: true,
  },
  {
    id: 'auditory-memory',
    title: 'Eshitish xotirasi',
    emoji: '🎧',
    shortDesc: "O'qilgan so'zlar ketma-ketligini tinglab tartib bilan tanlang",
    memoryType: 'auditory',
    memoryTypeLabel: 'Eshitish',
    sortOrder: 9,
    active: true,
  },
  {
    id: 'memory-palace',
    title: 'Xotira saroyi',
    emoji: '🗺️',
    shortDesc: "5 ta xona va ularga bog'langan buyumlarni tasavvurda saqlang",
    memoryType: 'words',
    memoryTypeLabel: "So'zlar",
    sortOrder: 10,
    active: true,
  },
];

export const INITIAL_MEMORY_LESSONS: MemoryLesson[] = [
  {
    id: 'mem-lesson-palace',
    title: 'Xotira saroyi usuli (Loci)',
    emoji: '🏛️',
    summary: "Joylar bilan bog'lab o'nlab ma'lumotni bir umr eslab qolish texnikasi",
    durationMin: 4,
    sortOrder: 1,
    published: true,
    contentMd: `## Xotira saroyi nima?
Qadimgi yunon notiqlari uzun nutqlarni qog'ozsiz yodlash uchun **Loci (Joylar) usuli**dan foydalanishgan. Inson miyasi mavhum ro'yxatlardan ko'ra **makon va joylashuvni** 5 baravar yaxshi eslab qoladi.

### Qanday qo'llaniladi?
1. Yaxshi biladigan joyni tanlang: masalan, **o'z uyingiz** (kirish eshigi, mehmonxona, oshxona, ish stoli, balkon).
2. Har bir nuqtaga yodlamoqchi bo'lgan narsangizni **g'ayrioddiy va yorqin tasvir** bilan joylashtiring.
3. Eslamoqchi bo'lganda xayolan uy ichida yurib chiqing — har bir burchakda buyum o'zi ko'rinadi.

### Nega ishlaydi?
- Makon xotirasi miyadagi **gippokamp** bo'limini faollashtiradi.
- Oddiy takrorlashdan farqli o'laroq, buyumlar tartibini ham xatosiz saqlaydi.`,
    drill: {
      type: 'loci-pair',
      prompt: 'Kirish eshigi oldida katta qizil 🍎 olma turganini tasavvur qiling, so‘ngra oshxona stolida 🔑 kalit yotganini bog‘lang.',
      items: ['🚪 Kirish → 🍎 Olma', '🍽️ Oshxona → 🔑 Kalit', '🛋️ Divan → 📚 Kitob'],
      answerHint: "Joy qanchalik tanish va tasvir qanchalik g'ayrioddiy bo'lsa, shuncha tez esda qoladi.",
    },
    quiz: [
      {
        id: 'q1',
        question: 'Xotira saroyi usulida ma’lumot nimaga bog‘lanadi?',
        options: ['Tanish joylar va xonalarga', 'Faqat raqamlarga', 'Qayta-qayta yozishga'],
        correctIndex: 0,
        explanation: 'Loci usuli tanish makon va yo‘nalishlarga tayangan holda ishlaydi.',
      },
      {
        id: 'q2',
        question: 'Tasvirlar qanday bo‘lsa xotirada kuchliroq saqlanadi?',
        options: ['Oddiy va zerikarli', 'Yorqin, katta va g‘ayrioddiy', 'Faqat matn shaklida'],
        correctIndex: 1,
        explanation: 'Miya g‘ayrioddiy va hissiyot uyg‘otuvchi obrazlarni uzoq saqlaydi.',
      },
      {
        id: 'q3',
        question: 'Birinchi qadamda nimani tanlash eng to‘g‘ri?',
        options: ['Umuman ko‘rmagan shaharni', 'Yaxshi biladigan uy yoki yo‘lni', 'Tasodifiy so‘zlarni'],
        correctIndex: 1,
        explanation: 'O‘zingiz yaxshi biladigan joy marshrut yaratishni osonlashtiradi.',
      },
    ],
  },
  {
    id: 'mem-lesson-chunking',
    title: "Bo'laklarga bo'lish (Chunking)",
    emoji: '🧩',
    summary: 'Uzun raqam va ma’lumotlarni 3–4 talik guruhlarga ajratish siri',
    durationMin: 3,
    sortOrder: 2,
    published: true,
    contentMd: `## Ish xotirasining chegarasi
Insonning qisqa muddatli ish xotirasi bir vaqtning o'zida o'rtacha **4 dan 7 tagacha** birlikni ushlab tura oladi. 12 ta alohida raqamni eslash qiyin, lekin ularni **3–4 ta bo'lakka** ajratsak, miya buni osongina qabul qiladi.

### Amaliy misol
- Qiyin: \`9 9 8 9 0 1 2 3 4 5 6 7\`
- Oson: \`998 · 90 · 123 · 45 · 67\`

### Ingliz tilida qo'llash
So'zlarni alohida harf emas, **ildiz va qo'shimcha bo'laklari** bilan eslang:
- \`un-predict-able\` → 3 ta ma'noli bo'lak.`,
    drill: {
      type: 'chunking',
      prompt: '947281650 raqamini 3 talik bo‘laklarga bo‘lib o‘qing: 947 · 281 · 650',
      items: ['947', '281', '650'],
      answerHint: "9 ta birlik o'rniga atigi 3 ta blokni eslab qolish 3 baravar yengil.",
    },
    quiz: [
      {
        id: 'q1',
        question: 'Chunking usulining asosiy maqsadi nima?',
        options: [
          'Katta ma’lumotni kichik ma’noli bloklarga bo‘lish',
          'Hamma raqamlarni teskari yozish',
          'Matnni ovoz chiqarmay o‘qish',
        ],
        correctIndex: 0,
        explanation: 'Bloklash ish xotirasiga tushadigan yukni keskin kamaytiradi.',
      },
      {
        id: 'q2',
        question: 'Qisqa muddatli xotira odatda nechta birlikni ushlaydi?',
        options: ['4–7 ta', '40–50 ta', 'Faqat 1 ta'],
        correctIndex: 0,
        explanation: 'Miller qonuniga ko‘ra ish xotirasi o‘rtacha 4–7 birlikni saqlaydi.',
      },
      {
        id: 'q3',
        question: 'Telefon raqamini qanday yodlash eng qulay?',
        options: ['Barcha raqamlarni bitta qatorda', '2–3 raqamli guruhlarga bo‘lib', 'Faqat oxirgi raqamni yozib'],
        correctIndex: 1,
        explanation: 'Guruhlangan raqamlar ritm va naqsh hosil qiladi.',
      },
    ],
  },
  {
    id: 'mem-lesson-association',
    title: 'Assotsiatsiya va obrazlar',
    emoji: '🔗',
    summary: 'Yangi tushunchalarni tanish narsalar bilan kuchli bog‘lash',
    durationMin: 4,
    sortOrder: 3,
    published: true,
    contentMd: `## Yangi bilim eski bilimga tayanadi
Miya hech qachon bo'sh joyga yozmaydi — u yangi ma'lumotni **allaqachon biladigan narsangizga ilgaklab** qo'yadi.

### Qanday bog'lanadi?
- **Ovoz o'xshashligi**: Inglizcha *bridge* (ko'prik) → "bir ich" (ko'prik ustida choy ichish).
- **Shakliy bog'lash**: *8* raqami → qor odam yoki qum soati.
- **Hissiy aloqa**: kulgili yoki hayratlanarli bog'liqlik oddiy tarjimadan 4x mustahkam.`,
    drill: {
      type: 'association',
      prompt: 'Inglizcha "cloud" (bulut) so‘zini osmonda suzayotgan paxta bulut bilan bog‘lang.',
      items: ['☁️ Cloud = Bulut', '🌊 Ocean = Okean', '🔥 Spark = Uchqun'],
      answerHint: "So'z aytilishi bilan ko'z oldingizda darrov tasvir paydo bo'lishi kerak.",
    },
    quiz: [
      {
        id: 'q1',
        question: 'Assotsiatsiya usuli qanday ishlaydi?',
        options: [
          'Yangi ma’lumotni tanish obraz yoki tovushga bog‘laydi',
          'So‘zlarni alifbo tartibida yozadi',
          'Faqat uyqudan oldin takrorlaydi',
        ],
        correctIndex: 0,
        explanation: 'Bog‘lanish neyron tarmoqlarda tayyor yo‘lak orqali eslashni tezlashtiradi.',
      },
      {
        id: 'q2',
        question: 'Qaysi tasvir eng kuchli assotsiatsiya beradi?',
        options: ['Kulrang va oddiy', 'Hissiyotli, harakatli va aniq', 'Faqat ta’rif matni'],
        correctIndex: 1,
        explanation: 'Harakat va hissiyot eslab qolish signalini kuchaytiradi.',
      },
      {
        id: 'q3',
        question: 'Yangi chet el so‘zini yodlashda nima yordam beradi?',
        options: ['O‘zbekcha talaffuzga yaqin obraz topish', 'So‘zni 100 marta ko‘chirish', 'Tarjimasini yashirish'],
        correctIndex: 0,
        explanation: 'Fonetik va vizual ko‘prik so‘zni tez o‘zlashtirishga yordam beradi.',
      },
    ],
  },
  {
    id: 'mem-lesson-story',
    title: 'Hikoya usuli (Zanjir texnikasi)',
    emoji: '📖',
    summary: "Bog'liq bo'lmagan so'zlarni qisqa sarguzasht hikoyaga aylantirish",
    durationMin: 4,
    sortOrder: 4,
    published: true,
    contentMd: `## Ro'yxat o'rniga film yarating
Agar sizga \`olma, velosiped, oy, mushuk, kalit\` so'zlarini yodlash kerak bo'lsa, quruq ro'yxat o'rniga **10 soniyalik hikoya** tuzing:

> Kichkina **mushuk** katta qizil **olma**ni tishlab **velosiped**ga mindi va tungi **oy**ga qarab uchib, oltin **kalit**ni topib oldi.

### Qoidalar
- Har bir element keyingisiga **harakat** bilan ulansin.
- Qancha qisqa va kulgili bo'lsa, shuncha yaxshi.`,
    drill: {
      type: 'story-chain',
      prompt: '🍎 Olma → 🚲 Velosiped → 🌙 Oy → 🐱 Mushuk → 🔑 Kalit zanjirini xayolda jonlantiring.',
      items: ['🍎 Olma', '🚲 Velosiped', '🌙 Oy', '🐱 Mushuk', '🔑 Kalit'],
      answerHint: "Har bir buyumni keyingi buyum bilan to'qnashayotgandek tasavvur qiling.",
    },
    quiz: [
      {
        id: 'q1',
        question: 'Hikoya usuli ayniqsa qaysi vazifada samarali?',
        options: [
          'Ketma-ket so‘z va ro‘yxatlarni eslab qolishda',
          'Matematik formulalarni yechishda',
          'Tez yozishda',
        ],
        correctIndex: 0,
        explanation: 'Voqealar ketma-ketligi tartibni tabiiy ravishda saqlaydi.',
      },
      {
        id: 'q2',
        question: 'Zanjir uzilmasligi uchun elementlar qanday ulanishi kerak?',
        options: ['Faol harakat va o‘zaro ta’sir bilan', 'Alohida-alohida turishi kerak', 'Faqat raqam qo‘yish kerak'],
        correctIndex: 0,
        explanation: 'O‘zaro harakat birinchi elementdan ikkinchisiga avtomatik olib boradi.',
      },
      {
        id: 'q3',
        question: 'Hikoyani necha marta xayoldan o‘tkazish kifoya?',
        options: ['Yorqin tasavvur bilan 1–2 marta', 'Kamida 50 marta', 'Hech qachon'],
        correctIndex: 0,
        explanation: 'Aniq vizual sahna bir-ikki marta tasavvur qilinganda ham muhrlanadi.',
      },
    ],
  },
  {
    id: 'mem-lesson-spaced',
    title: 'Takrorlash oraliqlari (Spaced Repetition)',
    emoji: '⏳',
    summary: "Unutish egri chizig'ini yengib, bilimlarni uzoq muddatli xotiraga o'tkazish",
    durationMin: 4,
    sortOrder: 5,
    published: true,
    contentMd: `## Ebbinghaus unutish chizig'i
Bir kunda 2 soat o'tirib yodlashdan ko'ra, **bo'lib-bo'lib takrorlash** 3 baravar samarali. Ma'lumotni aynan unuta boshlagan paytda qayta eslash neyron aloqani mustahkamlaydi.

### Optimal jadval
- **1-takror**: 1 soatdan keyin
- **2-takror**: 1 kundan keyin
- **3-takror**: 3 kundan keyin
- **4-takror**: 7 kundan keyin
- **5-takror**: 21 kundan keyin`,
    drill: {
      type: 'spacing',
      prompt: 'Bugun yodlangan 5 ta so‘zni ertaga, 3 kundan keyin va 1 haftadan keyin tekshirish rejasini belgilang.',
      items: ['1 soat', '1 kun', '3 kun', '7 kun', '21 kun'],
      answerHint: "Qiyin so'zlarni qisqaroq oraliqda, osonlarini uzoqroq oraliqda takrorlang.",
    },
    quiz: [
      {
        id: 'q1',
        question: 'Takrorlash oraliqlari usulining siri nimada?',
        options: [
          'Har safar bir oz ko‘proq tanaffus bilan takrorlashda',
          'Bir kunda 10 marta ketma-ket o‘qishda',
          'Faqat oy oxirida o‘qishda',
        ],
        correctIndex: 0,
        explanation: 'Chuqurlashib boruvchi intervallar uzoq muddatli xotirani shakllantiradi.',
      },
      {
        id: 'q2',
        question: 'Qachon takrorlash eng foydali hisoblanadi?',
        options: [
          'Ma’lumot endi unutila boshlagan paytda',
          'Hali yodingizdan chiqmagan ilk soniyada',
          'Butunlay unutib bo‘lgandan 1 yil o‘tib',
        ],
        correctIndex: 0,
        explanation: 'Qiyinchilik bilan eslash miyaga “bu muhim” degan signal beradi.',
      },
      {
        id: 'q3',
        question: 'Bir kun ichida 2 soat yodlash va 4 kunda 15 daqiqadan takrorlashning qaysisi kuchli?',
        options: ['4 kunda 15 daqiqadan bo‘lib takrorlash', 'Ikkalasi bir xil', 'Bir kunda 2 soat'],
        correctIndex: 0,
        explanation: 'Intervalli mashg‘ulot konsolidatsiya jarayonini kuchaytiradi.',
      },
    ],
  },
  {
    id: 'mem-lesson-sleep',
    title: 'Uyqu va xotira konsolidatsiyasi',
    emoji: '🌙',
    summary: "Tungi uyqu paytida miya kunlik bilimlarni qanday saralashi va saqlashi",
    durationMin: 3,
    sortOrder: 6,
    published: true,
    contentMd: `## Uyqu — xotiraning tungi ustaxonasi
Kunduzi olingan bilimlar vaqtinchalik xotirada turadi. **Chuqur uyqu** bosqichida esa miya keraksiz shovqinlarni o'chirib, muhim bilimlarni **uzoq muddatli xotira**ga ko'chiradi.

### Ilmiy tavsiyalar
- Uxlashdan **20 daqiqa oldin** eng muhim 10 ta so'zni ko'zdan kechiring.
- 7–8 soatlik sifatli uyqu o'rganish tezligini **40% gacha** oshiradi.
- Kechasi ekrandan chiquvchi yorqin nur uyqu gormoni (melatonin)ni kamaytiradi.`,
    drill: {
      type: 'spacing',
      prompt: 'Uxlashdan oldin 10 daqiqa sokin takrorlash → 7-8 soat uyqu → tongda qisqa sinov.',
      items: ['🌙 Kecha takrori', '😴 7–8 soat uyqu', '☀️ Tonggi tekshiruv'],
      answerHint: 'Uyqu yetishmasa, yangi neyron aloqalar mustahkamlanmay qoladi.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Xotirani uzoq muddatga ko‘chirish (konsolidatsiya) qachon faol kechadi?',
        options: ['Sifatli tungi uyqu paytida', 'Ovqatlanish vaqtida', 'Shovqinli muhitda'],
        correctIndex: 0,
        explanation: 'Chuqur va REM uyqu bosqichlari bilimlarni mustahkamlaydi.',
      },
      {
        id: 'q2',
        question: 'Uyqusizlik o‘rganishga qanday ta’sir qiladi?',
        options: ['Yangi ma’lumot saqlanishini pasaytiradi', 'Xotirani tezlashtiradi', 'Ta’sir qilmaydi'],
        correctIndex: 0,
        explanation: 'Uyqusiz miya diqqatni jamlay olmaydi va eslab qolish keskin tushadi.',
      },
      {
        id: 'q3',
        question: 'Yodlangan materialni uxlashdan oldin ko‘rib chiqish foydalimi?',
        options: ['Ha, uyqu uni birinchi bo‘lib mustahkamlaydi', 'Yo‘q, zararli', 'Faqat kunduzi mumkin'],
        correctIndex: 0,
        explanation: 'Uyqu oldidan olingan bilimlar ustuvor tarzda qayta ishlanadi.',
      },
    ],
  },
  {
    id: 'mem-lesson-focus',
    title: 'Diqqat va chuqur fokus',
    emoji: '🎯',
    summary: "Chalg'ishlarni kamaytirib eslab qolish samaradorligini 2x oshirish",
    durationMin: 3,
    sortOrder: 7,
    published: true,
    contentMd: `## Xotira diqqatdan boshlanadi
Ko'pincha biz "xotiram yomon" deb o'ylaymiz, aslida esa **diqqat qilmaganimiz uchun** eslay olmaymiz. Bir vaqtning o'zida 3 ta ish qilish (multitasking) kodlash sifatini 50% ga tushiradi.

### Pomodoro + 100% Fokus qoidasi
1. **25 daqiqa** faqat bitta vazifa bilan shug'ullaning (bildirishnomalarni o'chiring).
2. Har bir ma'lumotni o'qiganda ichingizda *"Men buni hozir eslab qolaman"* deb niyat qiling.
3. **5 daqiqa** ko'zni yumib yoki yurib dam oling — bu paytda miya ma'lumotni joylaydi.`,
    drill: {
      type: 'focus-scan',
      prompt: 'Chuqur nafas oling: 4 soniya nafas → 4 soniya ushlash → 4 soniya chiqarish, so‘ng 1 narsaga diqqat qiling.',
      items: ['4s nafas', '4s pauza', '4s chiqarish', '🎯 1 ta vazifa'],
      answerHint: "Tinch va chalg'isiz 15 daqiqa — 1 soatlik chalg'igan o'qishdan ustun.",
    },
    quiz: [
      {
        id: 'q1',
        question: 'Bir vaqtning o‘zida telefon va darsga qarash xotiraga qanday ta’sir qiladi?',
        options: ['Ma’lumotni chuqur saqlashga xalaqit beradi', 'Ikkalasini ham tezlashtiradi', 'Foydali mashq bo‘ladi'],
        correctIndex: 0,
        explanation: 'Multitasking diqqatni bo‘lib yuboradi va kodlashni buzadi.',
      },
      {
        id: 'q2',
        question: 'Pomodoro usulida necha daqiqa chuqur fokus tavsiya etiladi?',
        options: ['25 daqiqa fokus + 5 daqiqa tanaffus', '3 soat tanaffussiz', '2 daqiqa'],
        correctIndex: 0,
        explanation: '25/5 sikli charchoqni oldini olib, diqqatni yuqori tutadi.',
      },
      {
        id: 'q3',
        question: 'Ko‘pchilik xotira muammosining asl sababi nima?',
        options: ['Ma’lumot kirayotganda yetarli diqqat bermaslik', 'Miya hajmi kichikligi', 'Ko‘p suv ichish'],
        correctIndex: 0,
        explanation: 'Diqqat kirmagan ma’lumotni miya saqlashga urinmaydi.',
      },
    ],
  },
  {
    id: 'mem-lesson-english',
    title: "Ingliz so'zlarini tez yodlash",
    emoji: '🔤',
    summary: "Kontekst, talaffuz va faol eslash orqali so'z boyligini oshirish",
    durationMin: 4,
    sortOrder: 8,
    published: true,
    contentMd: `## So'zlarni gap ichida yodlang
Yolg'iz so'z-tarjima juftligi tez unutiladi. So'zni **qisqa gap, ovozli talaffuz va tasvir** bilan birga yodlasangiz, u nutqingizga darrov ko'chadi.

### 4 bosqichli formulasi
1. **Eshiting**: \`speak\` talaffuzini tinglab takrorlang.
2. **Tasavvur qiling**: tarjimasini so'z sifatida emas, rasm sifatida ko'ring.
3. **Gap tuzing**: o'zingiz haqingizda 1 ta sodda gap tuzing.
4. **Faol eslash (Active Recall)**: daftarni yopib, tarjimasidan inglizchasini toping.`,
    drill: {
      type: 'association',
      prompt: '"Journey" (sayohat) so‘zini o‘zingiz istagan shahar nomi bilan qisqa gapga soling.',
      items: ['✈️ Journey = Sayohat', '🗣️ Talaffuz qiling', '✍️ 1 ta gap tuzing'],
      answerHint: 'O‘zingiz tuzgan shaxsiy misol tayyor lug‘at misolidan 2x yaxshi esda qoladi.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Ingliz so‘zini eng tez nutqqa olib kiradigan usul qaysi?',
        options: [
          'So‘zni qisqa gap va kontekst ichida ishlatish',
          'Lug‘atni boshidan oxirigacha o‘qib chiqish',
          'Talaffuzini o‘rganmaslik',
        ],
        correctIndex: 0,
        explanation: 'Kontekst so‘zning ma’nosi va grammatik o‘rnini birga o‘rgatadi.',
      },
      {
        id: 'q2',
        question: 'Active Recall (faol eslash) nima?',
        options: [
          'Javobga qaramasdan xotiradan qayta chiqarish mashqi',
          'Matnni rangli marker bilan belgilash',
          'So‘zni shunchaki ko‘rib o‘tish',
        ],
        correctIndex: 0,
        explanation: 'Xotiradan qayta chaqirish neyron bog‘lanishni eng kuchli mustahkamlaydi.',
      },
      {
        id: 'q3',
        question: 'Yangi so‘z bilan qanday gap tuzish foydaliroq?',
        options: ['O‘z hayotingizga bog‘liq sodda gap', 'Juda uzun ilmiy matn', 'Gap tuzmaslik'],
        correctIndex: 0,
        explanation: 'Shaxsiy aloqa (self-reference effect) xotirani sezilarli kuchaytiradi.',
      },
    ],
  },
  {
    id: 'mem-lesson-active-recall',
    title: 'Faol eslash (Active Recall) qoidasi',
    emoji: '⚡',
    summary: "Qayta o'qishdan voz kechib, miyani sinash orqali tez o'rganish",
    durationMin: 3,
    sortOrder: 9,
    published: true,
    contentMd: `## O'qish emas — eslash o'rgatadi
Matnni 4 marta o'qib chiqish miyaga "tanish" tuyg'usini beradi, lekin imtihon yoki suhbatda so'z chiqmay qoladi. Buning o'rniga matnni **1 marta o'qing va yopib, o'zingizga aytib bering**.

### Feynman texnikasi
- Mavzuni **10 yoshli bolaga tushuntirayotgandek** sodda tilda gapirib bering.
- Qayerda tutilib qolsangiz — aynan o'sha joyni yana bir bor tekshiring.`,
    drill: {
      type: 'focus-scan',
      prompt: 'Hozirgina o‘qigan 3 ta fikrni ekranga qaramasdan ichingizda sanab bering.',
      items: ['1. Kitobni yop', '2. Ovozda ayt', '3. Xatoni tekshir'],
      answerHint: "Eslashga qiynalgan joyingiz — miyangiz eng ko'p o'sadigan nuqta.",
    },
    quiz: [
      {
        id: 'q1',
        question: 'Qaysi usul xotirani ko‘proq mustahkamlaydi?',
        options: ['Kitobni yopib eslab ko‘rish (Active Recall)', 'Matnni 5 marta ko‘zdan kechirish', 'Faqat ostiga chizish'],
        correctIndex: 0,
        explanation: 'Sinov va qayta tiklash passiv o‘qishdan ancha samarali.',
      },
      {
        id: 'q2',
        question: 'Feynman texnikasining mohiyati nima?',
        options: ['Murakkab mavzuni juda sodda tilda tushuntira olish', 'Qiyin terminlarni yodlash', 'Tez o‘qish'],
        correctIndex: 0,
        explanation: 'Sodda tushuntirish tushunishdagi bo‘shliqlarni darhol ko‘rsatadi.',
      },
      {
        id: 'q3',
        question: 'Xato qilgan savolingizga qanday munosabatda bo‘lish kerak?',
        options: ['Uni qayta ko‘rib to‘g‘rilash — eng yaxshi o‘sish', 'Tashlab ketish', 'O‘yinni yopish'],
        correctIndex: 0,
        explanation: 'Xatoni tahlil qilish keyingi safar to‘g‘ri eslash ehtimolini keskin oshiradi.',
      },
    ],
  },
];
