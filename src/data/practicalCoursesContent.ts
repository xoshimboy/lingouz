import type { PracticalLessonSpec } from './courseContentHelpers';

export const CAPCUT_SPECS: Record<number, PracticalLessonSpec> = {
  1: {
    goal: "CapCut dasturi interfeysi bilan tanishish va birinchi video loyihani yaratish.",
    steps: [
      "Ilovani ochib 'New Project' tugmasini bosing va galereyadan asosiy klipingizni tanlang.",
      "Pastki vaqt chizig'ida (timeline) videoni oldinga-orqaga surib kerakli kadrlarni ko'zdan kechiring.",
      "Tahrir oxirida yuqori o'ng burchakdan kerakli sifatni (1080p) tanlab eksport qiling.",
    ],
    tips: [
      "Ilk loyihada qisqa (15-30 soniyalik) videolardan mashq qilish tez o'rganishga yordam beradi.",
      "Montajdan oldin ortiqcha shovqinli qismlarni kesib tashlang.",
    ],
    questions: [
      { q: "CapCut da yangi loyiha boshlash uchun qaysi tugma bosiladi?", correct: "New Project", wrongs: ["Delete All", "Export Draft", "Voice Memo"] },
      { q: "Kadrlar ketma-ket joylashadigan asosiy maydon nima deb ataladi?", correct: "Timeline (vaqt chizig'i)", wrongs: ["Filter bar", "Sticker tab", "Resolution"] },
      { q: "Tayyor videoni telefon xotirasiga saqlash amali qaysi?", correct: "Export", wrongs: ["Split", "Reverse", "Mute"] },
      { q: "Full HD video uchun odatda qaysi ruxsat (resolution) tanlanadi?", correct: "1080p", wrongs: ["240p", "360p", "144p"] },
    ],
  },
  2: {
    goal: "Edit bo'limidagi asosiy funksiyalar: kesish (Trim/Split), tezlik va kadrlarni boshqarish.",
    steps: [
      "Klip ustiga bosib 'Split' yordamida keraksiz pauzalarni ikkiga bo'lib o'chiring.",
      "Chetlarini surish (Trim) orqali klipning boshlanish va tugash nuqtasini aniq sozlang.",
      "Tezlik (Speed) tugmasi orqali sekinlashtirish yoki tezlashtirish effektini bering.",
    ],
    tips: [
      "Suhbat videolarida nafas olish pauzalarini olib tashlasangiz video dinamikasi oshadi.",
      "Kesish chog'ida harakatning o'rtasida emas, tabiiy pauzada kesing.",
    ],
    questions: [
      { q: "Klipni belgilangan nuqtadan ikki qismga bo'lish qaysi funksiya?", correct: "Split", wrongs: ["Overlay", "Mask", "Freeze"] },
      { q: "Klipning bosh yoki oxirgi ortiqcha qismini qisqartirish nima deyiladi?", correct: "Trim", wrongs: ["Zoom", "Voiceover", "Audio"] },
      { q: "Videoni sekinlashtirish yoki tezlashtirish qaysi bo'limda?", correct: "Speed", wrongs: ["Text", "Sticker", "Filter"] },
      { q: "Suhbatli videolarda pauzalarni olib tashlash nima beradi?", correct: "Videoni jonli va dinamik qiladi", wrongs: ["Ovozni o'chiradi", "Sifatni tushiradi", "Faylni buzadi"] },
    ],
  },
  3: {
    goal: "Kontent uchun mualliflik huquqidan xoli sifatli videolar va fon lavhalarini topish.",
    steps: [
      "CapCut ichidagi 'Stock Videos' kutubxonasidan mavzuga mos bepul kadrlarni qidiring.",
      "Shuningdek Pexels va Pixabay kabi royalty-free manbalardan vertikal kadrlar yuklab oling.",
      "Yuklangan videolarni asosiy suhbat kadri ustiga qo'shimcha lavha (B-roll) qilib joylashtiring.",
    ],
    tips: [
      "Barcha kadrlar o'lchami (masalan, 9:16 Reels formati) bir xil bo'lishiga e'tibor bering.",
      "Logotip yoki suv belgisi (watermark) bor videolardan foydalanmang.",
    ],
    questions: [
      { q: "Suv belgisisiz (watermark) bepul fon videolari qayerdan olinadi?", correct: "Stock Videos va royalty-free kutubxonalardan", wrongs: ["Har qanday tasodifiy reklama ekranidan", "Faqat shaxsiy parollar arxividan", "Tizim fayllaridan"] },
      { q: "Reels va Shorts uchun asosiy kadr nisbati qaysi?", correct: "9:16 (vertikal)", wrongs: ['16:9 (keng ekran)', '4:3 (eski TV)', '21:9 (kino)'] },
      { q: "Asosiy kadr ustiga qo'yiladigan qo'shimcha video lavha nima deyiladi?", correct: "Overlay / B-roll", wrongs: ["Reverse", "Chroma key", "Mask off"] },
      { q: "Bepul kontent tanlashda nimaga e'tibor berish kerak?", correct: "Sifatli bo'lishi va suv belgisi bo'lmasligiga", wrongs: ['Eng past o\'lchamda bo\'lishiga', 'Ovoz juda baland bo\'lishiga', 'Kadr qora bo\'lishiga'] },
    ],
  },
  4: {
    goal: "Videoga mos fon musiqasini qo'shish, kesish va beat (ritm) bo'yicha montaj qilish.",
    steps: [
      "Audio -> Sounds bo'limidan kayfiyatga mos trekni tanlang yoki qurilmadan yuklang.",
      "Ritmga mos tushishi uchun 'Beats' belgilash funksiyasidan foydalaning.",
      "Musiqa nutqqa xalaqit bermasligi uchun ovozini 10-20% gacha pasaytiring.",
    ],
    tips: [
      "Video oxirida musiqa keskin uzilib qolmasligi uchun 'Fade out' qo'shing.",
      "Nutq bilan musiqaning balandligini quloqchin orqali tekshiring.",
    ],
    questions: [
      { q: "Fon musiqasi gapirayotgan odam ovozini bosib ketmasligi uchun nima qilinadi?", correct: "Musiqa ovozini 10–20% gacha pasaytiriladi", wrongs: ["Nutqni o'chirib qo'yiladi", 'Musiqani 200% ga ko\'tariladi', 'Tezlikni 5x qilinadi'] },
      { q: "Musiqa ritmiga qarab kadr almashtirish uchun qaysi vosita yordam beradi?", correct: "Beats (ritm belgilash)", wrongs: ['Freeze frame', 'Chroma key', 'Text template'] },
      { q: "Musiqa oxirida silliq pasayib tugashi qaysi effekt?", correct: "Fade out", wrongs: ['Reverse', 'Mirror', 'Sharpen'] },
      { q: "Fon musiqasi atamasi inglizchada nima?", correct: "Background music", wrongs: ['Voiceover', 'Subtitle', 'Caption'] },
    ],
  },
  5: {
    goal: "Videodagi asosiy ovozni tozalash, shovqinni kamaytirish va balansni sozlash.",
    steps: [
      "Ovozli klipni tanlab 'Reduce Noise' (Shovqinni kamaytirish) funksiyasini yoqing.",
      "'Volume' orqali nutq darajasini aniq va tekis qilib sozlang.",
      "Muhim joylarni ajratish uchun 'Voice effects' yoki ekvalayzerdan ehtiyotkorona foydalaning.",
    ],
    tips: [
      "Ovoz sifati ko'pincha tasvir sifatidan ham muhimroq — tomoshabin xirillagan ovozni tez yopib qo'yadi.",
      "Kesilgan qismlar orasidagi chertishni yo'qotish uchun qisqa Fade ishlating.",
    ],
    questions: [
      { q: "Yozuvdagi fon shovqinini kamaytirish funksiyasi qaysi?", correct: "Reduce Noise", wrongs: ['Increase Speed', 'Add Sticker', 'Flip Video'] },
      { q: "Ovoz balandligini boshqarish tugmasi qaysi?", correct: "Volume", wrongs: ['Adjust', 'Mask', 'Opacity'] },
      { q: "Nima uchun ovoz sifati montajda hal qiluvchi rol o'ynaydi?", correct: "Yomon ovoz tomoshabinni videodan tez chalg'itadi", wrongs: ["Ovoz kadr o'lchamini belgilaydi", 'Ovoz faqat rasm uchun kerak', "Musiqasiz eksport bo'lmaydi"] },
      { q: "Klip ichidan ovozni alohida yo'lakka ajratish nima beradi?", correct: "Ovozni kadrlardan mustaqil tahrirlash imkonini", wrongs: ['Videoni qoraytirishni', 'Rasmni kattalashtirishni', 'Eksportni to\'xtatishni'] },
    ],
  },
  6: {
    goal: "Matndan avtomatik audio (Text-to-Speech) va ovoz yozish (Voiceover) yaratish.",
    steps: [
      "Matn qatlamini qo'shib, ichiga kerakli ssenariyni yozing.",
      "'Text-to-Speech' tugmasi orqali mos ovoz tembrini tanlab audio hosil qiling.",
      "Shaxsiy ovoz yozish uchun Audio -> Record (Voiceover) orqali mikrofon bilan yozib oling.",
    ],
    tips: [
      "Avtomatik ovozda tinish belgilarini (vergul, nuqta) to'g'ri qo'ysangiz pauzalar tabiiy chiqadi.",
      "Voiceover yozayotganda tinch xonada mikrofonga yaqin gapiring.",
    ],
    questions: [
      { q: "Yozilgan matndan ovoz hosil qilish funksiyasi nima deb ataladi?", correct: "Text-to-Speech", wrongs: ['Reduce Noise', 'Freeze Frame', 'Chroma Key'] },
      { q: "Kadr ortidan o'z ovozingizni yozish atamasi qaysi?", correct: "Voiceover", wrongs: ['Transition', 'Overlay', 'Filter'] },
      { q: "Text-to-Speech tabiiy chiqishi uchun matnda nima muhim?", correct: "To'g'ri tinish belgilari (vergul, nuqta)", wrongs: ['Faqat bosh harflar', 'Bo\'sh qoldirish', 'Emoji qo\'shish'] },
      { q: "Ovoz yozishdan oldin xonada nima bo'lishi kerak?", correct: "Tinchlik va aks-sado kamligi", wrongs: ['Baland musiqa', 'Kuchli shamol', 'Chiroqlarni o\'chirish'] },
    ],
  },
};

export function getCapcutSpec(num: number, title: string): PracticalLessonSpec {
  if (CAPCUT_SPECS[num]) return CAPCUT_SPECS[num];
  const lower = title.toLowerCase();
  if (lower.includes('keyframe') || lower.includes('harakat')) {
    return {
      goal: `${title} — Keyframe (kalit kadr) yordamida silliq animatsiya yaratish.`,
      steps: [
        "Klip yoki matnning boshlang'ich nuqtasiga birinchi Keyframe belgisini qo'ying.",
        "Vaqt chizig'ini oldinga surib o'lcham, joylashuv yoki burilishni o'zgartiring — ikkinchi Keyframe avtomatik qo'shiladi.",
        "Harakat tabiiy ko'rinishi uchun 'Graphs' (tezlanish egri chizig'i) bilan silliqlang.",
      ],
      tips: [
        "Keyframe lar orasidagi masofa qancha qisqa bo'lsa, harakat shuncha tez bo'ladi.",
        "Haddan tashqari ko'p harakat tomoshabin ko'zini charchatishi mumkin — me'yorni saqlang.",
      ],
      questions: [
        { q: "Kadr yoki elementga vaqt davomida silliq harakat beruvchi vosita nima?", correct: "Keyframe (kalit kadr)", wrongs: ['Freeze Frame', 'Mute Audio', 'Export'] },
        { q: "Keyframe lar orasidagi masofa qisqarsa nima sodir bo'ladi?", correct: "Animatsiya tezroq bajariladi", wrongs: ['Video o\'chadi', 'Ovoz pasayadi', 'Sifat 4K bo\'ladi'] },
        { q: "Harakat tezlanishini silliq qilish uchun nima ishlatiladi?", correct: "Graphs (egri chiziq)", wrongs: ['Chroma key', 'Sticker', 'Crop'] },
        { q: "Ikkinchi Keyframe qo'shish uchun nima qilish kerak?", correct: "Vaqt chizig'ini surib element holatini o'zgartirish", wrongs: ['Loyihani yopish', 'Musiqa o\'chirish', 'Klipni teskari qilish'] },
      ],
    };
  }
  if (lower.includes('transition') || lower.includes("o'tish")) {
    return {
      goal: `${title} — Ikki kadr orasida zamonaviy va tabiiy o'tishlar (Transition) qo'llash.`,
      steps: [
        "Ikki klip orasidagi oq kvadrat (ulanish) belgisini bosing.",
        "Mavzuga mos o'tish turini tanlang va davomiyligini (0.3–0.6 soniya) sozlang.",
        "Agar zarur bo'lsa 'Apply to all' emas, faqat mos joylarga qo'llang.",
      ],
      tips: [
        "Ko'p hollarda oddiy kesish (Hard cut) murakkab o'tishdan ko'ra professional ko'rinadi.",
        "O'tish bilan birga qisqa 'Whoosh' tovush effekti qo'shsangiz ta'siri kuchayadi.",
      ],
      questions: [
        { q: "CapCut da o'tish effekti (Transition) qayerga qo'yiladi?", correct: "Ikki klip orasidagi ulanish nuqtasiga", wrongs: ['Faqat audio ustiga', 'Video eksport oynasiga', 'Sarlavha tashqarisiga'] },
        { q: "Ko'pchilik videolar uchun eng optimal o'tish davomiyligi qancha?", correct: "0.3 – 0.6 soniya", wrongs: ['5 – 8 soniya', '12 soniya', '0.01 soniya'] },
        { q: "O'tish effektini kuchaytirish uchun qaysi audio qo'shiladi?", correct: "Qisqa Whoosh / SFX tovushi", wrongs: ['3 daqiqalik suhbat', 'Shovqin', 'Jimlik'] },
        { q: "Professional montajda har bir kadr orasiga murakkab effekt qo'yish to'g'rimi?", correct: "Yo'q, ko'p joyda oddiy kesish (cut) afzal", wrongs: ['Ha, har sekundga effekt shart', 'Faqat qora ekran qo\'yish kerak', 'Ovozni o\'chirish shart'] },
      ],
    };
  }
  if (lower.includes('mask') || lower.includes('remove background') || lower.includes('clone') || lower.includes('blur')) {
    return {
      goal: `${title} — Niqoblar (Mask), fonni ajratish va qatlamlar bilan ijodiy effektlar yasash.`,
      steps: [
        "Ikkinchi videoni 'Overlay' sifatida asosiy qatlam ustiga qo'ying.",
        "'Mask' yoki 'Remove BG' vositasini tanlab kerakli hududni ajrating yoki fonni tozalang.",
        "Chegaralar keskin bo'lmasligi uchun 'Feather' (yumshatish) qiymatini biroz oshiring.",
      ],
      tips: [
        "Clone effektida kamera shtativda qimirlamay turishi juda muhim.",
        "Fonni tozalashda obyekt va fon orasidagi yorug'lik kontrasti yaxshi bo'lishi kerak.",
      ],
      questions: [
        { q: "Asosiy klip ustiga ikkinchi videoni joylash qaysi funksiya?", correct: "Overlay (ustma qatlam)", wrongs: ['Speed', 'Export', 'Reverse'] },
        { q: "Klonlash yoki yuzni yashirish uchun qaysi vosita qo'llanadi?", correct: "Mask (niqob)", wrongs: ['Beat', 'Font', 'Fade out'] },
        { q: "Niqob chetlarini silliq va tabiiy qilish uchun qaysi parametr oshiriladi?", correct: "Feather", wrongs: ['Volume', 'Speed', 'Framerate'] },
        { q: "Bitta kadrda ikkita obyekt (Clone) olishda kamera qanday turishi shart?", correct: "Shtativda qimirlamasdan", wrongs: ['Tez yugurib', 'Qorong\'ida', 'Zoom qilib'] },
      ],
    };
  }
  if (lower.includes('filtr') || lower.includes('adjust') || lower.includes('rang')) {
    return {
      goal: `${title} — Video ranglarini sozlash (Adjust) va filtrlar yordamida kino sifatiga keltirish.`,
      steps: [
        "'Adjust' bo'limida avval Exposure, Contrast va Highlights ni balansga keltiring.",
        "'Saturation' va 'Temperature' yordamida rang haroratini tabiiy holatga sozlang.",
        "Filtr (Filter) qo'llaganda uning kuchini 25–45% atrofida qoldiring.",
      ],
      tips: [
        "Hech qachon filtrni 100% ga qo'ymang — teri rangi sun'iy ko'rinib qoladi.",
        "Butun video bo'ylab rang bir xil chiqishi uchun sozlamani barcha kliplarga nusxalang.",
      ],
      questions: [
        { q: "Ranglarni qo'lda nozik sozlash bo'limi CapCut da nima deyiladi?", correct: "Adjust", wrongs: ['Sticker', 'Audio', 'Record'] },
        { q: "Videoga tayyor filtr berganda odatda qancha foiz tavsiya etiladi?", correct: "25% – 45% (tabiiy ko'rinish uchun)", wrongs: ['100% har doim', '0%', '200%'] },
        { q: "Kadr yorug'ligini o'zgartiruvchi asosiy parametr qaysi?", correct: "Brightness / Exposure", wrongs: ['Subtitle', 'Mask', 'Reverse'] },
        { q: "Ranglarning to'yinganligini boshqaruvchi atama:',", correct: "Saturation", wrongs: ['Split', 'Voiceover', 'Crop'] },
      ],
    };
  }
  return {
    goal: `${title} — Zamonaviy CapCut vositalaridan foydalanib jozibali video montaj qilish.`,
    steps: [
      "Kerakli klip va materiallarni vaqt chizig'iga tartib bilan joylashtiring.",
      "Darsda ko'rsatilgan maxsus effekt, matn, stiker yoki animatsiya vositasini qo'llang.",
      "Tayyor natijani to'liq ko'rib chiqing va yuqori sifatda eksport qiling.",
    ],
    tips: [
      "Har bir effekt video g'oyasiga xizmat qilishi kerak — ortiqcha bezakdan saqlaning.",
      "Trend formatlarni ko'r-ko'rona emas, o'z auditoriyangizga moslab qo'llang.",
    ],
    questions: [
      { q: `"${title}" mavzusida eng muhim montaj qoidasi qaysi?`, correct: "Kadrlar, matn va ovozni ritmga mos uyg'unlashtirish", wrongs: ['Barcha effektlarni bir vaqtda yoqish', 'Videoni ovozsiz qoldirish', 'Past sifatda saqlash'] },
      { q: "Matn va subtitrlar tomoshabinga qanday yordam beradi?", correct: "Videoni ovozsiz ham tushunarli qiladi va ushlab turadi", wrongs: ['Kadrni to\'sib qo\'yish uchun', 'Eksportni sekinlashtirish uchun', 'Hech qanday foydasi yo\'q'] },
      { q: "Video yakunida sifatli natija olish uchun oxirgi bosqich nima?", correct: "To'liq ko'rib chiqib 1080p/60fps da eksport qilish", wrongs: ['Loyihani o\'chirish', 'Kliplarni aralashtirish', 'Matnni yashirish'] },
      { q: "CapCut da tayyor shablon atamasi qaysi?", correct: "Template", wrongs: ['Mask', 'Reverse', 'Trim'] },
    ],
  };
}

export function getMobilografiyaSpec(num: number, title: string): PracticalLessonSpec {
  const lower = title.toLowerCase();
  if (lower.includes('ovoz') || lower.includes('mikrofon') || lower.includes('mikron') || lower.includes('sfx')) {
    return {
      goal: `${title} — Telefon orqali toza va tiniq ovoz yozish hamda SFX bilan boyitish.`,
      steps: [
        "Mikrofonni og'izdan 15–20 sm masofada, kiyimga ishqalanmaydigan joyga mahkamlang.",
        "Yozuvdan oldin 3 soniyalik sinov yozuv qilib fon shovqini yo'qligini tekshiring.",
        "Montajda kadr o'tishlariga mos yengil SFX (tovush effektlari) qo'shib ovoz balansini sozlang.",
      ],
      tips: [
        "Yumshoq mebel va parda bor xonada aks-sado (echo) bo'sh xonaga qaraganda ancha kam bo'ladi.",
        "Shamolda ko'chada yozganda albatta shamol qopqog'i (deadcat) ishlating.",
      ],
      questions: [
        { q: "Yoqa mikrofonini (petlichka) qayerga taqish to'g'ri?", correct: "Ko'krak qismiga, og'izdan ~15–20 sm pastga", wrongs: ['Polga qo\'yib', 'Telefon orqasiga yopishtirib', 'Cho\'ntak ichiga'] },
        { q: "Xonadagi aks-sadoni (echo) kamaytirish uchun qaysi muhit yaxshi?", correct: "Parda, gilam va yumshoq mebelli xona", wrongs: ['Bo\'sh kafelli hammom', 'Shovqinli ko\'cha', 'Temir garaj'] },
        { q: "Videoga realizm qo'shadigan qisqa tovush effektlari nima deyiladi?", correct: "SFX (Sound Effects)", wrongs: ['FPS', 'HDR', 'ISO'] },
        { q: "Telefon va tashqi diktofon ovozini birlashtirish jarayoni nima?", correct: "Sinxronizatsiya", wrongs: ['Stabilizatsiya', 'Zoom', 'Kadr kesish'] },
      ],
    };
  }
  if (lower.includes('chiroq') || lower.includes('rang') || lower.includes('quyosh') || lower.includes('sariqroq')) {
    return {
      goal: `${title} — Yorug'lik (Light), rang harorati (White Balance) va ekspozitsiyani to'g'ri boshqarish.`,
      steps: [
        "Yorug'lik manbasini (deraza yoki softbox) yuzingizga 45 gradus burchakda joylashtiring.",
        "Ekspozitsiya va fokusni ekran ustida bosib ushlab turish (AE/AF Lock) orqali qulflang.",
        "Video sariq yoki ko'k chiqib ketmasligi uchun oq balansini (White Balance) qo'lda moslang.",
      ],
      tips: [
        "Quyosh tik turgan tush paytida emas, 'oltin soat' (tong yoki shom) paytida suratga oling.",
        "Qattiq quyosh nurida ko'zlarni qisish va keskin soyalardan qochish uchun soyaga o'ting.",
      ],
      questions: [
        { q: "Kadr juda sariq yoki ko'k chiqmasligi uchun qaysi parametr sozlanadi?", correct: "White Balance (Oq balansi)", wrongs: ['FPS', 'Slow motion', 'Selfie timer'] },
        { q: "Telefon kamerasida yorug'lik darajasini qulflash nima deyiladi?", correct: "Exposure Lock (AE Lock)", wrongs: ['Portrait mode', 'Wide shot', 'Grid'] },
        { q: "Sifatli portret yorug'ligi uchun chiroq/deraza necha gradusda turgani ma'qul?", correct: "Taxminan 45 gradus burchakda", wrongs: ['Faqat orqadan to\'g\'ri', 'Pastdan poldan', 'Umuman yorug\'liksiz'] },
        { q: "Tashqarida video olish uchun eng yumshoq va chiroyli tabiiy yorug'lik payti:", correct: "Oltin soat (tong va quyosh botishi oldi)", wrongs: ['Soat 13:00 tik quyosh', 'Zulmat tun chiroqsiz', 'Faqat fleshka bilan'] },
      ],
    };
  }
  if (lower.includes('stabilizator') || lower.includes('shtativ') || lower.includes('kino')) {
    return {
      goal: `${title} — Silliq harakat, stabilizatsiya va kino kamerasi darajasidagi kadrlar olish.`,
      steps: [
        "Kino effekt uchun kamera sozlamasidan 24fps yoki 30fps, sekinlashtirish uchun esa 60fps tanlang.",
        "Shtativ yoki stabilizatorni gorizont chizig'iga (Grid) qarab tekislang.",
        "Yurganda tizzalarni biroz bukib 'ninja yurishi' bilan silliq harakatlaning.",
      ],
      tips: [
        "Raqamli zoom o'rniga obyektga o'zingiz yaqinlashing — sifat yo'qolmaydi.",
        "Kompozitsiyada 'Uchdan bir qoidasi' (Rule of thirds) chiziqlaridan foydalaning.",
      ],
      questions: [
        { q: "Kadr tebranishini yo'qotish va silliq harakat olish jarayoni:", correct: "Stabilization (barqarorlashtirish)", wrongs: ['Saturation', 'Compression', 'Pixelation'] },
        { q: "Sekinlashtirilgan (Slow-motion) video olish uchun kamida necha FPS kerak?", correct: "60 fps yoki undan yuqori", wrongs: ['12 fps', '24 fps', '10 fps'] },
        { q: "Telefonni qimirlatmay bitta nuqtada ushlab turuvchi uskuna:',", correct: "Tripod (shtativ)", wrongs: ['Lens', 'Flash', 'Filter'] },
        { q: "Kamera ekranidagi 3x3 katakli to'r qaysi qoida uchun?", correct: "Rule of thirds (uchdan bir qoidasi)", wrongs: ['White balance', 'Audio sync', 'Xotira tozalash'] },
      ],
    };
  }
  if (lower.includes('xotira')) {
    return {
      goal: `${title} — Mobilograf uchun telefon xotirasini to'g'ri boshqarish va fayllarni saqlash.`,
      steps: [
        "Video olishdan oldin telefon xotirasida kamida 15-20% bo'sh joy qoldiring.",
        "4K fayllar juda og'ir bo'lgani uchun ijtimoiy tarmoqlar uchun 1080p yetarli ekanini biling.",
        "Tugallangan xom kadrlarni bulutli xotira (Google Drive/iCloud) yoki tashqi SSD ga ko'chiring.",
      ],
      tips: [
        "Kesh (Cache) fayllarni muntazam tozalab turish tezkorlikni oshiradi.",
        "Muhim syomkalardan oldin quvvatni ham 80%+ ga to'ldirib oling.",
      ],
      questions: [
        { q: "4K va 1080p video o'rtasidagi asosiy xotira farqi nima?", correct: "4K fayl hajmi 3–4 barobar ko'p joy egallaydi", wrongs: ['1080p kattaroq joy oladi', 'Farqi yo\'q', '4K ovoz yozmaydi'] },
        { q: "Syomka paytida xotira to'lib qolmasligi uchun nima qilish kerak?", correct: "Oldindan keraksiz fayllarni tozalash va bulutga ko'chirish", wrongs: ['Kamerani o\'chirib yurish', 'Ekran yorqinligini pasaytirish', 'Wi-Fi ni yoqish'] },
        { q: "Soniyadagi kadrlar soni qaysi qisqartma bilan belgilanadi?", correct: "FPS", wrongs: ['HDR', 'LED', 'USB'] },
        { q: "Tasvir aniqligi va o'lchami atamasi qaysi?", correct: "Resolution", wrongs: ['Angle', 'Tripod', 'Background'] },
      ],
    };
  }
  return {
    goal: `${title} — Telefon kamerasining pro imkoniyatlarini ochib, professional kadrlar yaratish.`,
    steps: [
      "Syomkadan oldin kamera oynasini yumshoq mato bilan artib oling — tumanli dog' qolmasin.",
      "Kompozitsiya, fokus va rakursni (angle) obyektga moslab tanlang.",
      "Turli planlardan (umumiy, o'rta, yaqin — wide shot va close-up) kadrlar olib montajga tayyorlang.",
    ],
    tips: [
      "Oynani artish — bepul, lekin sifatni darhol 2 barobar oshiradigan odat.",
      "Doimo qo'shimcha 2–3 soniya oldin yozishni boshlab, 2–3 soniya keyin to'xtating.",
    ],
    questions: [
      { q: "Video olishni boshlashdan oldingi eng birinchi muhim harakat:',", correct: "Kamera obyektivini (lens) artib tozalash", wrongs: ['Fleshkani doim yoqish', 'Zoom ni oxirigacha tortish', 'Eng past sifatni tanlash'] },
      { q: "Obyektni yaqindan batafsil ko'rsatuvchi kadr turi:", correct: "Close-up (yaqin plan)", wrongs: ['Wide shot', 'Landscape', 'Grid'] },
      { q: "Keng manzarani ko'rsatadigan kadr turi qaysi?", correct: "Wide shot (umumiy plan)", wrongs: ['Close-up', 'Portrait mode', 'Flash'] },
      { q: "Kamera ko'rish burchagi inglizchada nima deyiladi?", correct: "Angle (rakurs)", wrongs: ['Exposure', 'Resolution', 'FPS'] },
    ],
  };
}

export const KOMPYUTER_SPECS: Record<number, PracticalLessonSpec> = {
  1: {
    goal: "Kompyuter bilan tanishuv, asosiy qurilmalar va fayl tizimi asoslarini tushunish.",
    steps: [
      "Kompyuterni quvvat tugmasi orqali yoqib, sichqoncha va klaviatura yordamida boshqarishni o'rganing.",
      "Ekran (monitor) da fayl va papkalarni ochish hamda yopishni mashq qiling.",
      "Yozish va kursorni boshqarish orqali kundalik ish jarayoniga moslashing.",
    ],
    tips: ["Kompyuterni to'g'ridan-to'g'ri elektrdan uzib o'chirmang — doim 'Shut down' ishlating."],
    questions: [
      { q: "Matn terish va buyruq kiritish qurilmasi qaysi?", correct: "Keyboard (klaviatura)", wrongs: ['Monitor', 'Hard disk', 'Webcam'] },
      { q: "Ma'lumot saqlanadigan alohida birlik nima deyiladi?", correct: "File (fayl)", wrongs: ['Mouse', 'Screen', 'Speaker'] },
    ],
  },
  2: {
    goal: "Kompyuterda yuzaga keladigan muammolar: qotib qolish, xatoliklar va viruslardan himoya.",
    steps: [
      "Dastur qotib qolsa Ctrl+Shift+Esc (Task Manager) orqali uni xavfsiz yoping.",
      "Tizim xatolari va sekinlashishda qayta ishga tushirish (Restart) va yangilashni (Update) bajaring.",
      "Shubhali fayllarni yuklamaslik va antivirusni faol saqlash orqali viruslardan himoyalaning.",
    ],
    tips: ["Har doim muhim fayllarni nusxalab (backup) qo'ying."],
    questions: [
      { q: "Kompyuter qotib qolganda birinchi xavfsiz qadam nima?", correct: "Task Manager orqali yopish yoki Restart berish", wrongs: ['Darhol simini sug\'urish', 'Ekranini o\'chirish', 'Barcha faylni o\'chirish'] },
      { q: "Tizim xavfsizligi va yangi funksiyalar uchun nima kerak?", correct: "Update (yangilash)", wrongs: ['Virus', 'Error', 'Freeze'] },
    ],
  },
  3: {
    goal: "Kompyuterning ichki tuzilishi: protsessor, operativ xotira (RAM), qattiq disk va ona plata.",
    steps: [
      "Protsessor (CPU) barcha hisob-kitoblarni bajaruvchi 'miya' ekanini tushuning.",
      "RAM — tezkor vaqtinchalik xotira, Hard Disk / SSD esa doimiy saqlash joyi ekanini farqlang.",
      "Ona plata (Motherboard) barcha qismlarni o'zaro bog'laydi.",
    ],
    tips: ["Ko'p dasturni birga ochish uchun RAM hajmi (8GB–16GB+) muhim."],
    questions: [
      { q: "Kompyuterning 'miyasi' hisoblangan qism qaysi?", correct: "Processor (CPU)", wrongs: ['Monitor', 'Keyboard', 'Mouse'] },
      { q: "Tezkor vaqtinchalik xotira qaysi qisqartma bilan yoziladi?", correct: "RAM", wrongs: ['SSD', 'USB', 'HTML'] },
    ],
  },
  4: {
    goal: "Vazifalar paneli (Taskbar), Start menyusi va ochiq oynalarni boshqarish.",
    steps: [
      "Ekran pastidagi Taskbar orqali ochiq dasturlar orasida tez almashing.",
      "Start Menu dan barcha o'rnatilgan dasturlarni toping.",
      "O'ng tarafdagi bildirishnomalar (Notification) va soat panelini sozlang.",
    ],
    tips: ["Tez-tez ishlatadigan dasturlarni Taskbar ga mahkamlab (Pin) qo'ying."],
    questions: [
      { q: "Dasturlar belgisi va soat joylashgan pastki panel nima deyiladi?", correct: "Taskbar (vazifalar paneli)", wrongs: ['Recycle bin', 'Folder', 'Spreadsheet'] },
      { q: "O'rnatilgan barcha dasturlar ro'yxati qayerdan ochiladi?", correct: "Start Menu", wrongs: ['Notification bell', 'Wallpaper', 'Bookmark'] },
    ],
  },
  5: {
    goal: "Ish stoli (Desktop), papkalar (Folder), yorliqlar (Shortcut) va Savat (Recycle Bin) bilan ishlash.",
    steps: [
      "Ish stolida tartibli papkalar yaratib hujjatlaringizni guruhlang.",
      "Yorliq (Shortcut) — faylning o'zi emas, unga tezkor havola ekanini unutmang.",
      "O'chirilgan fayllarni kerak bo'lsa Recycle Bin dan qayta tiklang.",
    ],
    tips: ["Ish stolini keraksiz fayllar bilan to'ldirib yubormang — kompyuter sekinlashishi mumkin."],
    questions: [
      { q: "Fayllarni tartiblab saqlash uchun yaratiladigan jild nima?", correct: "Folder (papka)", wrongs: ['Wallpaper', 'Shortcut', 'Taskbar'] },
      { q: "O'chirilgan fayllar vaqtincha qayerga tushadi?", correct: "Recycle Bin (savat)", wrongs: ['Start menu', 'Browser', 'RAM'] },
    ],
  },
  6: {
    goal: "Mening kompyuterim (This PC): disklarni (C, D), xotirani va fleshkani boshqarish.",
    steps: [
      "C: tizim diski va D: ma'lumotlar diskini farqlab ishlating.",
      "Disk xususiyatlari (Properties) orqali bo'sh joyni tekshiring.",
      "Fleshka (Flash drive) ni xavfsiz uzish ('Eject') qoidasiga amal qiling.",
    ],
    tips: ["Muhim shaxsiy fayllarni tizim diskidan (C) ko'ra D: diskda saqlash xavfsizroq."],
    questions: [
      { q: "Tashqi ko'chma xotira qurilmasi qaysi?", correct: "Flash drive (fleshka)", wrongs: ['Motherboard', 'Wallpaper', 'Tab'] },
      { q: "Diskdagi bo'sh joy va hajmni ko'rish bo'limi:',", correct: "Properties (xususiyatlar)", wrongs: ['Recycle Bin', 'Shortcut', 'Extension'] },
    ],
  },
  7: {
    goal: "Ilovalarni to'g'ri o'rnatish (Install), o'chirish (Uninstall) va sozlash.",
    steps: [
      "Dasturlarni faqat rasmiy saytlardan yuklab olib Install qiling.",
      "Keraksiz dasturni shunchaki papkasini o'chirib emas, Sozlamalar -> Apps -> Uninstall orqali o'chiring.",
      "Settings oynasidan ekran, til va ovoz sozlamalarini moslang.",
    ],
    tips: ["O'rnatish paytida qo'shimcha keraksiz reklama dasturlariga galochka qo'ymang."],
    questions: [
      { q: "Kompyuterdagi dasturni to'liq va to'g'ri o'chirish amali qaysi?", correct: "Uninstall", wrongs: ['Install', 'Download', 'Refresh'] },
      { q: "Tizim tilini va parametrlarini o'zgartirish joyi:", correct: "Settings (sozlamalar)", wrongs: ['Recycle bin', 'Taskbar color', 'Desktop shortcut'] },
    ],
  },
  8: {
    goal: "Google Chrome brauzeri, yorliqlar (Tab), xatcho'plar (Bookmark) va yuklamalar.",
    steps: [
      "Bir vaqtda bir nechta saytni ochish uchun yuqoridagi Tab lardan foydalaning.",
      "Foydali saytlarni yulduzcha tugmasi bilan Bookmark (xatcho'p) ga saqlang.",
      "Ctrl+J bilan Downloads va Ctrl+H bilan History bo'limini oching.",
    ],
    tips: ["Foydali saytlarni xatcho'pga saqlash har kuni vaqt tejaydi."],
    questions: [
      { q: "Brauzerda yoqqan saytni keyinchalik tez ochish uchun saqlash:',", correct: "Bookmark (xatcho'p)", wrongs: ['History', 'Virus', 'Uninstall'] },
      { q: "Avval kirilgan saytlar ro'yxati qayerda saqlanadi?", correct: "History (tarix)", wrongs: ['Trash', 'Settings', 'Desktop'] },
    ],
  },
  9: {
    goal: "Brauzer kengaytmalari (Extensions) bilan ish unumdorligini oshirish.",
    steps: [
      "Chrome Web Store dan tarjimon yoki reklama to'suvchi ishonchli kengaytma (Extension) qo'shing.",
      "Manage Extensions bo'limidan ularni vaqtincha o'chirish (Disable) yoki yoqishni (Enable) o'rganing.",
      "Faqat yuqori baholi va ishonchli kengaytmalardan foydalaning.",
    ],
    tips: ["Juda ko'p kengaytma brauzerni sekinlashtiradi — faqat keraklisini qoldiring."],
    questions: [
      { q: "Brauzerga qo'shimcha qulaylik beruvchi modul nima deyiladi?", correct: "Extension (kengaytma)", wrongs: ['Driver', 'Monitor', 'BIOS'] },
      { q: "Kengaytmani vaqtincha faolsizlantirish tugmasi:',", correct: "Disable", wrongs: ['Enable', 'Download', 'Publish'] },
    ],
  },
  10: {
    goal: "Matn tahrirchisi (Word / Google Docs): shrift, qalin (Bold), qiya (Italic) va abzats.",
    steps: [
      "Sarlavha va matn uchun o'qilishi oson shrift (Font) va o'lcham tanlang.",
      "Muhim so'zlarni Bold (Ctrl+B) va Italic (Ctrl+I) bilan ajrating.",
      "Matnni tekislash va abzats (Paragraph) oraliqlarini tartibga keltiring.",
    ],
    tips: ["Hujjatda 2 tadan ko'p har xil shrift ishlatmaslik chiroyli ko'rinish beradi."],
    questions: [
      { q: "Matnni qalin qilish (Bold) uchun qaysi tugma birikmasi ishlatiladi?", correct: "Ctrl + B (yoki B belgisi)", wrongs: ['Ctrl + I', 'Ctrl + S', 'Ctrl + P'] },
      { q: "Matnni biroz egib yozish (qiya) uslubi:',", correct: "Italic", wrongs: ['Bold', 'Underline', 'Font size'] },
    ],
  },
  11: {
    goal: "Jadvallar bilan ishlash 1-qism (Excel/Sheets): katak, qator, ustun va formula asoslari.",
    steps: [
      "Jadvaldagi gorizontal chiziqlar Qator (Row — 1, 2, 3), vertikal chiziqlar Ustun (Column — A, B, C) ekanini biling.",
      "Ularning kesishmasi Katak (Cell — masalan A1) deyiladi.",
      "Har qanday formula '=' belgisi bilan boshlanadi (`=A1+B1`).",
    ],
    tips: ["Formula oldiga '=' qo'yilmasa katak uni oddiy matn deb tushunadi."],
    questions: [
      { q: "Excel/Google Sheets da har bir formula qaysi belgi bilan boshlanadi?", correct: "=", wrongs: ['#', '@', '?'] },
      { q: "Qator va ustun kesishgan bitta kvadrat nima deyiladi?", correct: "Cell (katak)", wrongs: ['Row', 'Column', 'Slide'] },
    ],
  },
  12: {
    goal: "Jadvallar bilan ishlash 2-qism: SUM, AVERAGE, saralash va diagrammalar.",
    steps: [
      "`=SUM(A1:A10)` bilan yig'indini, `=AVERAGE(A1:A10)` bilan o'rtacha qiymatni hisoblang.",
      "Sort (saralash) va Filter yordamida kerakli ma'lumotlarni tez toping.",
      "Raqamlarni tushunarli ko'rsatish uchun Chart (diagramma) yarating.",
    ],
    tips: ["Diagramma turi ma'lumotga mos bo'lishi kerak (taqqoslashga ustunli, ulushga doiraviy)."],
    questions: [
      { q: "Bir nechta katak qiymatlari yig'indisini hisoblovchi formula:", correct: "=SUM(...)", wrongs: ['=AVG(...)', '=COUNT(...)', '=SORT(...)'] },
      { q: "Ma'lumotlarni alifbo yoki o'sish tartibida tizish amali:',", correct: "Sort (saralash)", wrongs: ['Merge', 'Print', 'Export'] },
    ],
  },
  13: {
    goal: "Jadvallar bilan ishlash 3-qism: kataklarni birlashtirish, chegara (Border) va funksiyalar.",
    steps: [
      "Sarlavha uchun bir nechta katakni belgilab 'Merge' bilan birlashtiring.",
      "Jadval aniq ko'rinishi uchun Border (chegaralar) qo'ying va Format ni (valyuta, sana) sozlang.",
      "Diapazon (Range, masalan B2:D8) bilan ishlashni mashq qiling.",
    ],
    tips: ["Ma'lumot kataklari emas, faqat sarlavha kataklarini birlashtirish formula ishlashini osonlashtiradi."],
    questions: [
      { q: "Bir nechta katakni bitta katta katakka birlashtirish amali:", correct: "Merge", wrongs: ['Filter', 'Average', 'Chart'] },
      { q: "A1:C5 yozuvi jadvalda nimani bildiradi?", correct: "Diapazon (Range) — A1 dan C5 gacha soha", wrongs: ['Bitta katakni', 'Xatolikni', 'Saqlash tugmasini'] },
    ],
  },
  14: {
    goal: "Jadvallar bilan ishlash 4-qism: ma'lumotlarni ulashish, chop etish va eksport qilish.",
    steps: [
      "Google Sheets da 'Share' tugmasi orqali jamoa a'zolariga ko'rish yoki tahrirlash ruxsati bering.",
      "Chop etishdan (Print) oldin sahifa o'lchamini (Landscape/Portrait) ko'rib chiqing.",
      "Faylni PDF yoki Excel (.xlsx) formatida eksport qiling.",
    ],
    tips: ["Begona odamlar o'zgartirmasligi uchun odatda 'Viewer' (faqat ko'rish) huquqini bering."],
    questions: [
      { q: "Onlayn jadvalni hamkasblarga havola orqali ochib berish:',", correct: "Share (ulashish)", wrongs: ['Merge', 'Delete', 'Mute'] },
      { q: "Tayyor jadvalni o'zgarmaydigan PDF holida yuklab olish:',", correct: "Export (eksport)", wrongs: ['Sort', 'Formula', 'Comment'] },
    ],
  },
  15: {
    goal: "Google Forms 1-qism: so'rovnomalar va ro'yxatdan o'tish shakllarini yaratish.",
    steps: [
      "Google Forms da yangi shakl (Form) ochib sarlavha va tavsif yozing.",
      "Savol turlarini (qisqa javob, test, checkbox) qo'shing.",
      "Kelgan javoblarni 'Responses' bo'limida va Google Sheets da kuzating.",
    ],
    tips: ["Savollarni qisqa va tushunarli yozsangiz ko'proq odam to'ldiradi."],
    questions: [
      { q: "Foydalanuvchilardan onlayn ma'lumot yig'ish shakli:", correct: "Google Forms / Survey", wrongs: ['Google Slides', 'Paint', 'Recycle Bin'] },
      { q: "Yig'ilgan javoblar qaysi bo'limda ko'rinadi?", correct: "Responses (natijalar)", wrongs: ['Themes', 'Plugins', 'Wallpaper'] },
    ],
  },
  16: {
    goal: "Google Forms 2-qism: avtomatik baholanadigan viktorina (Quiz) va majburiy savollar.",
    steps: [
      "Settings bo'limidan 'Make this a quiz' ni yoqib avtomatik ball belgilang.",
      "Muhim maydonlar (Ism, telefon) uchun 'Required' (Majburiy) tugmasini yoqing.",
      "Qisqa havolani (Link) nusxalab o'quvchilarga yuboring.",
    ],
    tips: ["Har bir test savoliga to'g'ri javob va ball qo'yishni unutmang."],
    questions: [
      { q: "Javob bermasdan shaklni yuborib bo'lmaydigan sozlama:", correct: "Required (majburiy)", wrongs: ['Optional', 'Mute', 'Archive'] },
      { q: "Google Forms ni avtomatik testga aylantirish sozlamasi:',", correct: "Make this a quiz", wrongs: ['Share screen', 'Freeze row', 'Pin post'] },
    ],
  },
  17: {
    goal: "Google Slides: taqdimot (Presentation) tayyorlash, dizayn va animatsiya.",
    steps: [
      "Tayyor mavzu (Theme) yoki shablon tanlab slaydlar ketma-ketligini tuzing.",
      "Har bir slaydda qisqa sarlavha, asosiy fikr va sifatli rasm joylashtiring.",
      "Slaydlar o'rtasida silliq o'tish va animatsiyalarni me'yorda qo'llang.",
    ],
    tips: ["Bitta slaydda 5–6 qatordan ko'p matn yozmang — taqdimot o'qish uchun emas, ko'rsatish uchun!"],
    questions: [
      { q: "Taqdimotning har bir alohida sahifasi nima deyiladi?", correct: "Slide (slayd)", wrongs: ['Cell', 'Taskbar', 'Bot'] },
      { q: "Slayd chiroyli chiqishi uchun qaysi qoida muhim?", correct: "Matnni qisqa qilib, rasm va asosiy fikrni ajratish", wrongs: ['Butun kitobni ko\'chirib yozish', '10 xil rangli shrift qo\'yish', 'Rasmlarsiz qoldirish'] },
    ],
  },
  18: {
    goal: "Telegram 1-qism: profil, maxfiylik, kontaktlar va username sozlash.",
    steps: [
      "Profilingizga aniq ism, rasm va @username o'rnating.",
      "Qidiruv orqali kontaktlarni topib chat boshlashni o'rganing.",
      "Xabar yuborish, tahrirlash va o'chirish imkoniyatlaridan foydalaning.",
    ],
    tips: ["Ommaviy username o'rnatish sizga telefon raqamingizni bermasdan muloqot qilish imkonini beradi."],
    questions: [
      { q: "Telegramda telefon raqamini ko'rsatmasdan topilish uchun nima kerak?", correct: "@username (foydalanuvchi nomi)", wrongs: ['Recycle bin', 'Formula', 'BIOS'] },
      { q: "Yuborilgan xabarni xatosi bo'lsa tuzatish mumkinmi?", correct: "Ha, Edit (tahrirlash) orqali", wrongs: ['Yo\'q, umuman bo\'lmaydi', 'Faqat kanal o\'chirib', 'Telefonni qayta yoqib'] },
    ],
  },
  19: {
    goal: "Telegram 2-qism: yo'naltirish (Forward), javob berish (Reply), Pin va Arxiv.",
    steps: [
      "Aniq xabarga javob qaytarish uchun o'ngdan chapga surib 'Reply' qiling.",
      "Muhim e'lonni chat tepasiga mahkamlash uchun 'Pin' ishlating.",
      "Kam kiriladigan guruhlarni ovozsiz (Mute) qilib Arxiv (Archive) ga oling.",
    ],
    tips: ["Xabarni yo'naltirishda (Forward) muallif ismini yashirish ('Hide sender's name') funksiyasi ham bor."],
    questions: [
      { q: "Muhim xabarni chat tepasiga doimiy mahkamlab qo'yish:',", correct: "Pin (mahkamlash)", wrongs: ['Mute', 'Spam', 'Forward'] },
      { q: "Chat bildirishnomalarini o'chirib qo'yish amali:',", correct: "Mute (ovozsiz qilish)", wrongs: ['Reply', 'Publish', 'Pin'] },
    ],
  },
  20: {
    goal: "Telegram guruhlar bilan ishlash: adminlar, a'zolar va ruxsatlar (Permissions).",
    steps: [
      "Yangi guruh ochib guruh rasmi, tavsifi va taklif havolasini sozlang.",
      "Tartibni saqlash uchun ishonchli moderator/adminlar tayinlang.",
      "Permissions bo'limidan a'zolar qanday kontent yubora olishini cheklang.",
    ],
    tips: ["Katta guruhlarda link va stikerlarni cheklash spamdan himoya qiladi."],
    questions: [
      { q: "Guruh a'zolariga xabar yoki media yuborish huquqini boshqarish bo'limi:',", correct: "Permissions (ruxsatlar)", wrongs: ['Archive', 'Font', 'Slide'] },
      { q: "Guruhga yangi odamlarni qo'shish uchun nima yuboriladi?", correct: "Invite link (taklif havolasi)", wrongs: ['Parol', 'Word fayl', 'SMS kod'] },
    ],
  },
  21: {
    goal: "Internet va kompyuterda muhim xavfsizlik qoidalari: parol, spam va 2FA.",
    steps: [
      "Har bir xizmat uchun kamida 10–12 belgili murakkab parol qo'ying.",
      "Telegram va Google akkauntlarda 2 bosqichli tasdiqlashni (2FA) albatta yoqing.",
      "Noma'lum havolalar va shubhali 'sovg'a' xabarlarini (phishing/spam) ochmang.",
    ],
    tips: ["SMS kodni va 2FA parolingizni hech kimga, hatto o'zini 'qo'llab-quvvatlash' deb tanishtirganga ham bermang."],
    questions: [
      { q: "Akkauntni buzilishidan saqlovchi eng kuchli qo'shimcha himoya:',", correct: "Ikki bosqichli tasdiqlash (2FA / Privacy password)", wrongs: ['123456 paroli', 'Nomini o\'zgartirish', 'Rangni qora qilish'] },
      { q: "Keraksiz ommaviy reklama va firibgarlik xabarlari nima deyiladi?", correct: "Spam / Phishing", wrongs: ['Bookmark', 'Template', 'Backup'] },
    ],
  },
  22: {
    goal: "Telegram kanal yaratish, kontent joylash, izohlar (Comments) va statistika.",
    steps: [
      "Kanal (Channel) yaratib uni ochiq (Public @username) yoki yopiq (Private) qilib sozlang.",
      "Izohlarni yoqish uchun kanalga muhokama guruhini bog'lang.",
      "Postlarni rejalashtirish (Schedule message) funksiyasidan foydalaning.",
    ],
    tips: ["Kanal — bir tomonlama axborot tarqatish uchun, guruh esa muhokama uchun eng qulay."],
    questions: [
      { q: "Kanalga a'zo bo'lgan foydalanuvchi nima deb ataladi?", correct: "Subscriber (obunachi)", wrongs: ['Formula', 'Taskbar', 'Plug-in'] },
      { q: "Kanal postlari ostida izoh qoldirish uchun nima ulanadi?", correct: "Muhokama guruhi (Discussion group)", wrongs: ['Excel jadval', 'Google Slides', 'Recycle bin'] },
    ],
  },
  23: {
    goal: "Kompyuterda vaqtni 2 barobar tejaydigan layfxaklar va tezkor tugmalar (Shortcuts).",
    steps: [
      "Ctrl+C (nusxalash), Ctrl+V (qo'yish), Ctrl+Z (bekor qilish) kombinatsiyalarini yodlang.",
      "Alt+Tab bilan oynalar, Win+V bilan esa nusxalar tarixini (Clipboard) oching.",
      "Skrinshot olish uchun Win+Shift+S tugmalaridan foydalaning.",
    ],
    tips: ["Klaviatura shortcutlarini kundalik ishlatsangiz sichqonchaga qaraganda 3x tezroq ishlaysiz."],
    questions: [
      { q: "Oxirgi xato amalni orqaga qaytarish (Undo) tugmasi:',", correct: "Ctrl + Z", wrongs: ['Ctrl + C', 'Ctrl + V', 'Alt + F4'] },
      { q: "Ochiq dasturlar orasida tez almashish kombinatsiyasi:", correct: "Alt + Tab", wrongs: ['Ctrl + B', 'Ctrl + P', 'Shift + Del'] },
    ],
  },
  24: {
    goal: "Telegram botlar bilan ishlash 1-qism: buyruqlar, menyu va @BotFather asoslari.",
    steps: [
      "Telegramda har bir bot `/start` buyrug'i bilan ishga tushiriladi.",
      "Botlar sizga menyu tugmalari orqali avtomatik xizmatlar ko'rsatadi.",
      "Yangi bot ochish uchun rasmiy `@BotFather` ga murojaat qilinadi va maxfiy Token olinadi.",
    ],
    tips: ["Bot Tokenini hech qachon omma oldida ko'rsatmang — u botingizning kaliti."],
    questions: [
      { q: "Telegramda yangi bot yaratish uchun qaysi rasmiy bot ishlatiladi?", correct: "@BotFather", wrongs: ['@GoogleBot', '@ChannelBot', '@SpamBot'] },
      { q: "Botni boshlash buyrug'i odatda qanday yoziladi?", correct: "/start", wrongs: ['/close', '/delete', '/error'] },
    ],
  },
  25: {
    goal: "Botlar bilan ishlash 2-qism: avtomatlashtirish, tugmalar (Keyboard) va bildirishnomalar.",
    steps: [
      "Bot menyusida foydalanuvchi uchun qulay Inline tugmalar va WebApp ilovalarini ulang.",
      "Obunachilarga kerakli vaqtda foydali bildirishnomalar yuborishni sozlang.",
      "Avtomatlashtirish orqali qo'lda bajariladigan takroriy ishlarni kamaytiring.",
    ],
    tips: ["Bot tugmalari qisqa va tushunarli bo'lsa foydalanuvchi adashmaydi."],
    questions: [
      { q: "Bot xabari ostida chiqadigan interaktiv tugmalar nima deyiladi?", correct: "Inline keyboard (tugmalar)", wrongs: ['Hard disk', 'Recycle bin', 'Spreadsheet'] },
      { q: "Takroriy jarayonlarni dastur yordamida mustaqil bajarish nima?", correct: "Automation (avtomatlashtirish)", wrongs: ['Manual typing', 'Freeze', 'Formatting'] },
    ],
  },
  26: {
    goal: "Telegraph (telegra.ph) orqali chiroyli maqola va qo'llanmalar nashr qilish.",
    steps: [
      "telegra.ph saytini ochib maqola sarlavhasi (Title) va muallif nomini kiriting.",
      "Matn ichiga rasmlar, sarlavhachalar va havolalarni chiroyli joylang.",
      "'Publish' tugmasini bosib tayyor sahifa havolasini Telegramda ulashing.",
    ],
    tips: ["Telegraph maqolalari Telegram ichida juda tez ('Instant View') ochiladi."],
    questions: [
      { q: "Telegramda tezkor o'qiladigan maqolalar yaratish platformasi qaysi?", correct: "Telegraph (telegra.ph)", wrongs: ['Excel', 'Canva Print', 'BIOS'] },
      { q: "Maqolani tayyor bo'lgach ommaga e'lon qilish tugmasi:',", correct: "Publish", wrongs: ['Delete', 'Mute', 'Merge'] },
    ],
  },
  27: {
    goal: "Canva grafik dizayn platformasi: shablonlar, elementlar va eksport.",
    steps: [
      "Kerakli formatni (Instagram post, YouTube muqova, Taqdimot) tanlang.",
      "Tayyor shablonlardan (Template) birini tanlab matn va rasmini o'zgartiring.",
      "Tayyor dizaynni PNG yoki PDF formatida yuklab oling (Export).",
    ],
    tips: ["Dizaynda bo'sh joy (whitespace) qoldirish ma'lumotni oson o'qilishini ta'minlaydi."],
    questions: [
      { q: "Canva da tayyor dizayn namunalari nima deb ataladi?", correct: "Template (shablon)", wrongs: ['Terminal', 'Spreadsheet', 'Extension'] },
      { q: "Dizaynni rasm sifatida yuklab olish uchun qaysi format qulay?", correct: "PNG / JPG", wrongs: ['XLSX', 'MP3', 'EXE'] },
    ],
  },
  28: {
    goal: "Matnlar bilan tez ishlash va klaviaturada tez yozish (10 barmoq texnikasi).",
    steps: [
      "Barmoqlaringizni asosiy qatorga (F va J tugmalaridagi bo'rtiqqa) to'g'ri joylashtiring.",
      "Klaviaturaga qaramasdan yozishni (touch typing) kuniga 15 daqiqa mashq qiling.",
      "Ctrl+A (hammasini belgilash), Ctrl+C, Ctrl+V va Ctrl+X ni avtomatik darajaga yetkazing.",
    ],
    tips: ["Dastlab tezlikka emas, xatosiz bosishga e'tibor bering — tezlik o'zi keladi."],
    questions: [
      { q: "Matnni nusxalash (Copy) va qo'yish (Paste) kombinatsiyalari:',", correct: "Ctrl+C va Ctrl+V", wrongs: ['Ctrl+Z va Ctrl+P', 'Alt+Tab va Esc', 'Ctrl+S va Ctrl+O'] },
      { q: "Klaviaturada barmoqlarni to'g'ri qo'yish uchun qaysi tugmalarda bo'rtiq chiziq bor?", correct: "F va J tugmalarida", wrongs: ['A va Z tugmalarida', 'Enter va Shift da', '1 va 9 raqamlarida'] },
    ],
  },
  29: {
    goal: "O'qish va ishlash uchun foydali bepul onlayn saytlar va resurslar.",
    steps: [
      "Qidiruv tizimidan (Google) aniq kalit so'zlar va tirnoqlar bilan foydalanishni o'rganing.",
      "Tarjima, rasm tahriri, PDF aylantirish va bepul ta'lim saytlarini xatcho'plarga qo'shing.",
      "Saytning rasmiy va xavfsiz (`https://`) ekanini doim tekshiring.",
    ],
    tips: ["Foydali onlayn vositalarni bilish sizni katta dasturlarni yuklashdan xalos qiladi."],
    questions: [
      { q: "Internetdan ma'lumot izlovchi tizim nima deb ataladi?", correct: "Search engine (qidiruv tizimi)", wrongs: ['Recycle bin', 'Taskbar', 'Motherboard'] },
      { q: "Xavfsiz sayt manzili qaysi prefiks bilan boshlanadi?", correct: "https://", wrongs: ['ftp://', 'file://', 'spam://'] },
    ],
  },
};
