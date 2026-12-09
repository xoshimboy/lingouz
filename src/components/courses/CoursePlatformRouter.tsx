import React, { useEffect } from 'react';
import { getCourseById, getCourseLesson } from '../../data/courses';
import type { CourseId } from '../../types/courses';
import { CourseDetailView } from './CourseDetailView';
import { CoursesHubView } from './CoursesHubView';
import { CourseStatsView } from './CourseStatsView';
import { LessonDetailView } from './LessonDetailView';

export type CourseRouteState =
  | { kind: 'hub' }
  | { kind: 'stats' }
  | { kind: 'course'; courseId: CourseId }
  | { kind: 'lesson'; courseId: CourseId; lessonId: string };

export function parseCourseRoute(pathname: string): CourseRouteState | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/kurslar') return { kind: 'hub' };
  if (clean === '/statistika') return { kind: 'stats' };

  const parts = clean.split('/').filter(Boolean);
  if (parts[0] === 'kurs' && parts[1]) {
    const course = getCourseById(parts[1]);
    if (!course) return { kind: 'hub' };
    if (parts[2] !== undefined) {
      const found = getCourseLesson(course.id, parts[2]);
      if (found && !found.lesson.locked) {
        return { kind: 'lesson', courseId: course.id, lessonId: found.lesson.id };
      }
    }
    return { kind: 'course', courseId: course.id };
  }

  return null;
}

interface CoursePlatformRouterProps {
  route: CourseRouteState;
  onNavigate: (next: CourseRouteState) => void;
}

export const CoursePlatformRouter: React.FC<CoursePlatformRouterProps> = ({
  route,
  onNavigate,
}) => {
  // Scroll top smoothly when moving into a lesson or course
  useEffect(() => {
    if (route.kind === 'lesson' || route.kind === 'course' || route.kind === 'stats') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [route]);

  if (route.kind === 'stats') {
    return (
      <CourseStatsView
        onBack={() => onNavigate({ kind: 'hub' })}
        onOpenLesson={(courseId, lessonId) =>
          onNavigate({ kind: 'lesson', courseId, lessonId })
        }
      />
    );
  }

  if (route.kind === 'lesson') {
    const match = getCourseLesson(route.courseId, route.lessonId);
    if (match && !match.lesson.locked) {
      return (
        <LessonDetailView
          key={`${match.course.id}:${match.lesson.id}`}
          course={match.course}
          lesson={match.lesson}
          onBackToCourse={() =>
            onNavigate({ kind: 'course', courseId: match.course.id })
          }
          onSelectLesson={(lessonId) =>
            onNavigate({ kind: 'lesson', courseId: match.course.id, lessonId })
          }
        />
      );
    }
  }

  if (route.kind === 'course') {
    const course = getCourseById(route.courseId);
    if (course) {
      return (
        <CourseDetailView
          course={course}
          onBack={() => onNavigate({ kind: 'hub' })}
          onOpenLesson={(lessonId) =>
            onNavigate({ kind: 'lesson', courseId: course.id, lessonId })
          }
        />
      );
    }
  }

  return (
    <CoursesHubView
      onSelectCourse={(courseId) => onNavigate({ kind: 'course', courseId })}
      onOpenStats={() => onNavigate({ kind: 'stats' })}
    />
  );
};
