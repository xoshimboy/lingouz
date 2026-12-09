export type CourseId = 'ingliz-tili' | 'capcut' | 'mobilografiya' | 'kompyuter';

export interface CourseVocabItem {
  term: string;
  translation: string;
}

export interface CourseTopicQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation?: string;
}

export interface CourseLessonRaw {
  number: number;
  title: string;
  videoId: string | null;
  vocab: CourseVocabItem[];
}

export interface CourseLesson extends CourseLessonRaw {
  id: string; // String(number)
  courseId: CourseId;
  locked: boolean;
  konspekt: string[];
  topicQuestions: CourseTopicQuestion[];
}

export interface CourseMeta {
  id: CourseId;
  title: string;
  subtitle: string;
  lessonCountLabel: string;
  totalLessons: number;
  iconName: 'languages' | 'scissors' | 'smartphone' | 'monitor';
  lessons: CourseLesson[];
}

export interface CourseLessonProgressRecord {
  courseId: CourseId;
  lessonId: string;
  watched: boolean;
  vocabKnown: string[];
  vocabUnknown: string[];
  updatedAt: string;
}

export interface CourseTestAttemptRecord {
  id: string;
  courseId: CourseId;
  lessonId: string;
  score: number; // 0..100
  topicWrong: string[];
  vocabWrong: string[];
  createdAt: string;
}

export interface ShuffledTestQuestion {
  id: string;
  kind: 'topic' | 'vocab';
  prompt: string;
  options: string[];
  correctAnswer: string;
  vocabTermKey?: string; // "term=translation" for vocab errors
}
