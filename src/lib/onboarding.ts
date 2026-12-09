export interface OnboardingCourseOption {
  id: string;
  label: string;
  emoji: string;
  topics: string[];
}

export const ONBOARDING_COURSES: OnboardingCourseOption[] = [
  {
    id: 'ingliz-tili',
    label: 'Ingliz tili',
    emoji: '🇬🇧',
    topics: ['Noldan boshlayman', 'Grammatika', "Lug'at", 'Suhbat'],
  },
  {
    id: 'capcut',
    label: 'CapCut video montaj',
    emoji: '✂️',
    topics: ['Kesish va montaj', 'Keyframe va effektlar', 'Matn va ovoz', 'Trend montaj sirlari'],
  },
  {
    id: 'mobilografiya',
    label: 'Mobilografiya',
    emoji: '📱',
    topics: ['Kamera sozlamalari', "Yorug'lik va kompozitsiya", 'Ovoz va shtativ', 'Kino kadrlar olish'],
  },
  {
    id: 'kompyuter',
    label: 'Kompyuter savodxonligi',
    emoji: '💻',
    topics: ['Word va hujjatlar', 'Excel jadvallar', 'Internet xavfsizligi', 'Tezkor klavishlar'],
  },
];

export const ALL_TOPICS_OPTION = 'Hammasi qiziq';
export const ONBOARDING_STORAGE_KEY = 'lingoz-onboarding-done-v1';

/**
 * Returns unique topic labels corresponding to selected course IDs or labels.
 */
export function getTopicsForCourses(selectedCourses: string[]): string[] {
  const set = new Set<string>();
  for (const course of ONBOARDING_COURSES) {
    if (selectedCourses.includes(course.id) || selectedCourses.includes(course.label)) {
      for (const t of course.topics) {
        set.add(t);
      }
    }
  }
  return Array.from(set);
}
