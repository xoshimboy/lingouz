import type { CourseTopicQuestion, CourseVocabItem } from '../types/courses';

export interface EnglishLessonSpec {
  ruleTitle: string;
  formula: string;
  explanation: string[]; // 4-6 clear explanatory sentences
  examples: Array<{ en: string; uz: string }>; // 4-5 accurate bilingual examples
  commonMistake: { wrong: string; right: string; note: string };
  quizItems: Array<{
    q: string;
    correct: string;
    wrongs: [string, string, string];
  }>;
}

export function buildEnglishKonspekt(
  number: number,
  title: string,
  spec: EnglishLessonSpec,
  vocab: CourseVocabItem[]
): string[] {
  const sentences: string[] = [
    `${number}-dars mavzusi: "${title}". ${spec.ruleTitle}.`,
    `Asosiy formula va tuzilish: ${spec.formula}.`,
    ...spec.explanation,
    `Misol 1: "${spec.examples[0]?.en}" — "${spec.examples[0]?.uz}".`,
    `Misol 2: "${spec.examples[1]?.en}" — "${spec.examples[1]?.uz}".`,
    `Misol 3: "${spec.examples[2]?.en || spec.examples[0]?.en}" — "${spec.examples[2]?.uz || spec.examples[0]?.uz}".`,
    `Keng tarqalgan xato: "${spec.commonMistake.wrong}" deyish noto'g'ri, to'g'ri shakli: "${spec.commonMistake.right}" (${spec.commonMistake.note}).`,
    vocab.length > 0
      ? `Darsdagi muhim so'zlar: ${vocab.slice(0, 4).map((v) => `${v.term} (${v.translation})`).join(', ')}.`
      : `Ushbu qoidani og'zaki va yozma mashqlar bilan mustahkamlang.`,
    `Har kuni kamida 5 ta yangi gap tuzib ovoz chiqarib takrorlang.`,
  ];
  return sentences;
}

export function buildEnglishTopicQuestions(
  lessonNumber: number,
  title: string,
  spec: EnglishLessonSpec
): CourseTopicQuestion[] {
  const questions: CourseTopicQuestion[] = [];

  spec.quizItems.forEach((item, i) => {
    questions.push({
      id: `en-${lessonNumber}-q${i + 1}`,
      question: item.q,
      options: [item.correct, item.wrongs[0], item.wrongs[1], item.wrongs[2]],
      correctIndex: 0,
    });
  });

  // Ensure exactly 10 verified topic questions derived strictly from the lesson's verified spec
  if (questions.length < 10 && spec.examples.length >= 2) {
    questions.push({
      id: `en-${lessonNumber}-rule`,
      question: `"${title}" mavzusi uchun to'g'ri formula qaysi?`,
      options: [
        spec.formula,
        "Faqat fe'l + -ed barcha zamonlar uchun",
        'Egasiz gap tuzish qoidasi',
        "Artikl har doim fe'ldan oldin keladi",
      ],
      correctIndex: 0,
    });
  }

  if (questions.length < 10) {
    questions.push({
      id: `en-${lessonNumber}-mistake`,
      question: `Quyidagi gaplardan qaysi biri grammatik jihatdan TO'G'RI?`,
      options: [
        spec.commonMistake.right,
        spec.commonMistake.wrong,
        `${spec.commonMistake.wrong} not`,
        `Does ${spec.commonMistake.wrong.toLowerCase()}`,
      ],
      correctIndex: 0,
    });
  }

  for (let exIdx = 0; questions.length < 10 && exIdx < spec.examples.length; exIdx++) {
    const ex = spec.examples[exIdx];
    const otherUzs = spec.examples
      .filter((_, j) => j !== exIdx)
      .map((o) => o.uz);
    while (otherUzs.length < 3) {
      otherUzs.push(`Noto'g'ri tarjima (${otherUzs.length + 1})`);
    }
    questions.push({
      id: `en-${lessonNumber}-tr${exIdx + 1}`,
      question: `"${ex.en}" gapining o'zbekcha to'g'ri tarjimasi qaysi?`,
      options: [ex.uz, otherUzs[0], otherUzs[1], otherUzs[2]],
      correctIndex: 0,
    });
  }

  for (let exIdx = 0; questions.length < 10 && exIdx < spec.examples.length; exIdx++) {
    const ex = spec.examples[exIdx];
    const otherEns = spec.examples
      .filter((_, j) => j !== exIdx)
      .map((o) => o.en);
    while (otherEns.length < 3) {
      otherEns.push(spec.commonMistake.wrong);
    }
    questions.push({
      id: `en-${lessonNumber}-en${exIdx + 1}`,
      question: `"${ex.uz}" gapining inglizcha to'g'ri shakli qaysi?`,
      options: [ex.en, otherEns[0], otherEns[1], otherEns[2]],
      correctIndex: 0,
    });
  }

  return questions.slice(0, 10);
}

export interface PracticalLessonSpec {
  goal: string;
  steps: string[];
  tips: string[];
  questions: Array<{
    q: string;
    correct: string;
    wrongs: [string, string, string];
  }>;
}

export function buildPracticalKonspekt(
  number: number,
  title: string,
  spec: PracticalLessonSpec,
  vocab: CourseVocabItem[]
): string[] {
  return [
    `${number}-dars: ${title}.`,
    spec.goal,
    ...spec.steps,
    ...spec.tips,
    vocab.length > 0
      ? `Ushbu darsdagi asosiy atamalar: ${vocab.slice(0, 5).map((v) => `${v.term} (${v.translation})`).join(', ')}.`
      : 'Asosiy atamalarni amaliyotda sinab ko‘ring.',
    'Videoni ko‘rgach, amaliy topshiriqni o‘zingiz mustaqil bajaring va testni topshiring.',
  ];
}

export function buildPracticalTopicQuestions(
  coursePrefix: string,
  lessonNumber: number,
  title: string,
  spec: PracticalLessonSpec,
  vocab: CourseVocabItem[]
): CourseTopicQuestion[] {
  const list: CourseTopicQuestion[] = spec.questions.map((item, i) => ({
    id: `${coursePrefix}-${lessonNumber}-q${i + 1}`,
    question: item.q,
    options: [item.correct, item.wrongs[0], item.wrongs[1], item.wrongs[2]],
    correctIndex: 0,
  }));

  if (list.length < 10) {
    list.push({
      id: `${coursePrefix}-${lessonNumber}-goal`,
      question: `"${title}" darsining asosiy maqsadi nima?`,
      options: [
        spec.goal,
        "Faqat o'yin o'ynash va vaqt o'tkazish",
        "Kompyuterni butunlay o'chirib qo'yish",
        'Internet aloqasini uzish',
      ],
      correctIndex: 0,
    });
  }

  for (let s = 0; list.length < 10 && s < spec.steps.length; s++) {
    const step = spec.steps[s];
    list.push({
      id: `${coursePrefix}-${lessonNumber}-step${s + 1}`,
      question: `"${title}" darsida quyidagi amallardan qaysi biri to'g'ri tavsiya etiladi?`,
      options: [
        step,
        "Barcha fayllarni saqlamasdan o'chirib yuborish",
        'Loyihani eng past sifatda yopish',
        'Sozlamalarni tekshirmasdan chop etish',
      ],
      correctIndex: 0,
    });
  }

  for (let t = 0; list.length < 10 && t < spec.tips.length; t++) {
    const tip = spec.tips[t];
    list.push({
      id: `${coursePrefix}-${lessonNumber}-tip${t + 1}`,
      question: `Amaliyotda yaxshi natija olish uchun qaysi maslahat to'g'ri?`,
      options: [
        tip,
        'Hech qanday reja va tayyorgarliksiz boshlash',
        'Natijani tekshirmasdan darhol yopish',
        'Bir xil xatoni takrorlayverish',
      ],
      correctIndex: 0,
    });
  }

  for (let vIdx = 0; list.length < 10 && vIdx < vocab.length; vIdx++) {
    const v = vocab[vIdx];
    const otherTerms = vocab.filter((_, j) => j !== vIdx).map((o) => o.term);
    while (otherTerms.length < 3) otherTerms.push(`tool_${otherTerms.length + 1}`);
    list.push({
      id: `${coursePrefix}-${lessonNumber}-term${vIdx + 1}`,
      question: `Qaysi atama "${v.translation}" tushunchasini bildiradi?`,
      options: [v.term, otherTerms[0], otherTerms[1], otherTerms[2]],
      correctIndex: 0,
    });
  }

  return list.slice(0, 10);
}
