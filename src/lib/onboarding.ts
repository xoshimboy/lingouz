export type LeadStatus = 'yangi' | "bog'langan" | 'rad etilgan';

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

const UZ_VALID_PREFIXES = new Set([
  '20', '33', '50', '55', '61', '62', '65', '66', '67', '69',
  '70', '71', '72', '73', '74', '75', '76', '77', '78', '79',
  '88', '90', '91', '93', '94', '95', '97', '98', '99',
]);

/**
 * Extracts only the up-to-9 local Uzbekistan digits (stripping leading +998 or 998).
 */
export function extractUzLocalDigits(input: string): string {
  const digits = String(input || '').replace(/\D/g, '');
  const withoutCountry = digits.startsWith('998') ? digits.slice(3) : digits;
  return withoutCountry.slice(0, 9);
}

/**
 * Formats input into masked "+998 XX XXX XX XX" display string.
 */
export function formatUzPhoneDisplay(input: string): string {
  const local = extractUzLocalDigits(input);
  if (!local) return '+998 ';
  const p1 = local.slice(0, 2);
  const p2 = local.slice(2, 5);
  const p3 = local.slice(5, 7);
  const p4 = local.slice(7, 9);

  let out = `+998 ${p1}`;
  if (p2) out += ` ${p2}`;
  if (p3) out += ` ${p3}`;
  if (p4) out += ` ${p4}`;
  return out;
}

/**
 * Normalizes any Uzbek phone string to canonical "+998XXXXXXXXX" if 9 local digits exist.
 */
export function normalizeUzPhone(input: string): string | null {
  const digits = String(input || '').replace(/\D/g, '');
  const local = digits.startsWith('998') ? digits.slice(3) : digits;
  if (local.length !== 9) return null;
  if (!UZ_VALID_PREFIXES.has(local.slice(0, 2))) return null;
  return `+998${local}`;
}

export function isValidUzPhone(input: string): boolean {
  return normalizeUzPhone(input) !== null;
}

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

export interface LeadSubmissionInput {
  name?: unknown;
  phone?: unknown;
  interested_courses?: unknown;
  interested_topics?: unknown;
  consent?: unknown;
  honeypot?: unknown;
}

export interface ValidatedLeadPayload {
  name: string;
  phone: string;
  interested_courses: string[];
  interested_topics: string[];
  consent: true;
}

export function validateLeadPayload(
  raw: LeadSubmissionInput
): { ok: true; data: ValidatedLeadPayload } | { ok: false; error: string } {
  if (raw.consent !== true) {
    return {
      ok: false,
      error: "Telefon raqamni qayta ishlashga rozilik belgisini qo'ying",
    };
  }

  const normalizedPhone = typeof raw.phone === 'string' ? normalizeUzPhone(raw.phone) : null;
  if (!normalizedPhone) {
    return {
      ok: false,
      error: "Iltimos, O'zbekiston raqamini to'g'ri kiriting (+998 XX XXX XX XX)",
    };
  }

  const cleanName =
    typeof raw.name === 'string' ? raw.name.replace(/\s+/g, ' ').trim().slice(0, 60) : '';

  const coursesRaw = Array.isArray(raw.interested_courses) ? raw.interested_courses : [];
  const courses = Array.from(
    new Set(
      coursesRaw
        .filter((item): item is string => typeof item === 'string')
        .map((s) => s.trim().slice(0, 60))
        .filter(Boolean)
    )
  ).slice(0, 10);

  const topicsRaw = Array.isArray(raw.interested_topics) ? raw.interested_topics : [];
  const topics = Array.from(
    new Set(
      topicsRaw
        .filter((item): item is string => typeof item === 'string')
        .map((s) => s.trim().slice(0, 60))
        .filter(Boolean)
    )
  ).slice(0, 30);

  return {
    ok: true,
    data: {
      name: cleanName,
      phone: normalizedPhone,
      interested_courses: courses,
      interested_topics: topics,
      consent: true,
    },
  };
}
