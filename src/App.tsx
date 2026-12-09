import { Suspense, lazy, useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { DictionaryScreen } from './components/dictionary/DictionaryScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GamesHub } from './components/games/GamesHub';
import { HomeScreen } from './components/home/HomeScreen';
import { ProfileSettingsSheet } from './components/home/ProfileSettingsSheet';
import { LessonsScreen } from './components/lessons/LessonsScreen';
import { Navbar } from './components/Navbar';
import { OnboardingOverlay } from './components/onboarding/OnboardingOverlay';
import { XotiraPortal } from './components/xotira/XotiraPortal';
import {
  parseCourseRoute,
  type CourseRouteState,
} from './components/courses/CoursePlatformRouter';
import { AudioProvider } from './components/winter/AudioProvider';
import { Fireworks } from './components/winter/Fireworks';
import { SnowBurst } from './components/winter/SnowBurst';
import { SnowfallCanvas } from './components/winter/SnowfallCanvas';
import { GameShell } from './games/GameShell';
import { getGameById } from './games/gamesRegistry';
import {
  authenticateMiniApp,
  connectMiniAppWebSocket,
  fetchGameImages,
  fetchSoundConfig,
} from './lib/apiClient';
import { ONBOARDING_STORAGE_KEY } from './lib/onboarding';
import { soundManager } from './lib/soundManager';
import { initTelegramMiniApp } from './lib/telegram';
import { isNewYearCelebrationDay } from './lib/winter';
import { useCourseStore } from './store/useCourseStore';
import { useLingoStore } from './store/useLingoStore';
import type { GameId, TabId } from './types';

const AdminApp = lazy(() =>
  import('./components/admin/AdminApp').then((m) => ({ default: m.AdminApp }))
);

function buildUrlFromCourseRoute(route: CourseRouteState): string {
  if (route.kind === 'stats') return '/statistika';
  if (route.kind === 'course') return `/kurs/${route.courseId}`;
  if (route.kind === 'lesson') return `/kurs/${route.courseId}/${route.lessonId}`;
  return '/kurslar';
}

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const initialCourseRoute =
    typeof window !== 'undefined' ? parseCourseRoute(window.location.pathname) : null;

  const initialIsXotira =
    typeof window !== 'undefined' &&
    window.location.pathname.startsWith('/xotira');

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.location.pathname.startsWith('/admin') : false
  );
  const [activeTab, setActiveTab] = useState<TabId>(() =>
    initialIsXotira ? 'xotira' : initialCourseRoute ? 'lessons' : 'home'
  );
  const [courseRoute, setCourseRoute] = useState<CourseRouteState>(
    () => initialCourseRoute || { kind: 'hub' }
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (typeof window === 'undefined' || autostart) return false;
    if (window.location.pathname.startsWith('/admin')) return false;
    try {
      return localStorage.getItem(ONBOARDING_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [runningGame, setRunningGame] = useState<{
    gameId: GameId;
    isDailyBonus: boolean;
  } | null>(null);
  const [memoryGameActive, setMemoryGameActive] = useState(false);

  const user = useLingoStore((s) => s.user);
  const selectedDifficulty = useLingoStore((s) => s.selectedDifficulty);
  const setActiveLessonId = useLingoStore((s) => s.setActiveLessonId);
  const winterMode = useLingoStore((s) => s.winterMode);
  const snowEnabled = useLingoStore((s) => s.snowEnabled);
  const snowIntensity = useLingoStore((s) => s.snowIntensity);
  const snowBurstEnabled = useLingoStore((s) => s.snowBurstEnabled);
  const token = useLingoStore((s) => s.serverMeta.token);
  const syncCourseState = useCourseStore((s) => s.syncFromServer);

  // Listen to browser history navigation for /admin, /kurslar, /kurs/:id, /statistika, and /
  useEffect(() => {
    const onPop = () => {
      const path = window.location.pathname;
      if (path.startsWith('/admin')) {
        setIsAdminRoute(true);
        return;
      }
      setIsAdminRoute(false);
      if (path.startsWith('/xotira')) {
        setActiveTab('xotira');
        return;
      }
      const parsedCourse = parseCourseRoute(path);
      if (parsedCourse) {
        setActiveTab('lessons');
        setCourseRoute(parsedCourse);
      } else {
        setCourseRoute({ kind: 'hub' });
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Telegram Mini App init, backend auth, and Kamronbek TTS config
  useEffect(() => {
    const tg = initTelegramMiniApp();
    let active = true;
    void fetchSoundConfig();
    void fetchGameImages();
    void authenticateMiniApp(tg.initData, tg.referralCode, tg.telegramUser).then((jwt) => {
      if (active && jwt) {
        void soundManager.preloadCommonVoices();
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync per-user 4-course state from backend whenever auth token or user id updates
  useEffect(() => {
    const uid = user.id || user.telegramId;
    if (token && uid) {
      void syncCourseState(token, uid);
    }
  }, [token, user.id, user.telegramId, syncCourseState]);

  // Live WebSocket updates for leaderboard & settings
  useEffect(() => {
    if (!token || isAdminRoute) return;
    return connectMiniAppWebSocket(token);
  }, [isAdminRoute, token]);

  const navigateToAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setIsAdminRoute(true);
  };

  const navigateToApp = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
  };

  const handleNavigateCourse = (next: CourseRouteState) => {
    setCourseRoute(next);
    setActiveTab('lessons');
    window.history.pushState({}, '', buildUrlFromCourseRoute(next));
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (tab === 'lessons') {
      window.history.pushState({}, '', buildUrlFromCourseRoute(courseRoute));
    } else if (tab === 'xotira') {
      window.history.pushState({}, '', '/xotira');
    } else if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
  };

  if (isAdminRoute) {
    return (
      <ErrorBoundary>
        <MotionConfig reducedMotion="user">
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#14151C] text-white flex items-center justify-center text-sm">
                Admin panel yuklanmoqda...
              </div>
            }
          >
            <AdminApp onBackToApp={navigateToApp} />
          </Suspense>
        </MotionConfig>
      </ErrorBoundary>
    );
  }

  const activeGameEntry = runningGame ? getGameById(runningGame.gameId) : null;
  const anyGameRunning = Boolean(activeGameEntry) || (activeTab === 'xotira' && memoryGameActive);
  const newYearCelebration = winterMode && isNewYearCelebrationDay();

  const handleGoToLesson = (lessonId: string) => {
    setActiveLessonId(lessonId);
    setCourseRoute({ kind: 'course', courseId: 'ingliz-tili' });
    setActiveTab('lessons');
    window.history.pushState({}, '', '/kurs/ingliz-tili');
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div
          className={`min-h-screen w-full bg-[#14151C] text-white relative overflow-x-hidden ${
            winterMode ? 'winter-mode' : ''
          }`}
        >
          {/* Top radial lime + optional winter frost/aurora gradient */}
          <div
            className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[560px] h-[280px] rounded-full bg-[#C8F53A]/[0.07] blur-[110px]"
            aria-hidden="true"
          />
          {winterMode && (
            <div
              className="pointer-events-none fixed top-0 inset-x-0 h-[340px] bg-gradient-to-b from-[#38BDF8]/[0.09] via-[#E0F2FE]/[0.03] to-transparent z-[1]"
              aria-hidden="true"
            />
          )}

          {/* Winter Visual Canvases */}
          <SnowfallCanvas enabled={winterMode && snowEnabled} intensity={snowIntensity} />
          <SnowBurst enabled={winterMode && snowBurstEnabled && !anyGameRunning} />
          <Fireworks active={newYearCelebration} />

          {/* Floating Music Player & Audio Engine */}
          <AudioProvider inGame={anyGameRunning} hideMiniButton={anyGameRunning} />

          <div aria-hidden={showOnboarding || undefined} className={showOnboarding ? 'pointer-events-none select-none' : undefined}>
            <main className="relative z-10 max-w-[480px] mx-auto px-4 min-h-screen flex flex-col">
            {activeGameEntry && runningGame ? (
              <GameShell
                game={activeGameEntry}
                difficulty={selectedDifficulty}
                isDailyBonus={runningGame.isDailyBonus}
                onExit={() => setRunningGame(null)}
              />
            ) : (
              <motion.div
                key={`tab-${activeTab}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
              >
                {activeTab === 'home' && (
                  <HomeScreen
                    skipSkeleton={autostart}
                    onGoToGames={() => handleSelectTab('games')}
                    onGoToXotira={() => handleSelectTab('xotira')}
                    onGoToLesson={handleGoToLesson}
                    onOpenProfile={() => setProfileOpen(true)}
                  />
                )}

                {activeTab === 'games' && (
                  <GamesHub
                    onLaunchGame={(gameId, isDailyBonus) =>
                      setRunningGame({ gameId, isDailyBonus })
                    }
                  />
                )}

                {activeTab === 'xotira' && (
                  <XotiraPortal onGameActiveChange={setMemoryGameActive} />
                )}

                {activeTab === 'lessons' && (
                  <LessonsScreen
                    courseRoute={courseRoute}
                    onNavigateCourse={handleNavigateCourse}
                  />
                )}

                {activeTab === 'dictionary' && <DictionaryScreen />}
              </motion.div>
            )}
          </main>

          <Navbar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            onOpenProfile={() => setProfileOpen(true)}
            avatarSrc={user.avatar}
            userName={user.name}
            hidden={anyGameRunning}
          />

            <ProfileSettingsSheet
              open={profileOpen}
              onClose={() => setProfileOpen(false)}
              onOpenAdmin={navigateToAdmin}
            />
          </div>

          {showOnboarding && (
            <OnboardingOverlay onComplete={() => setShowOnboarding(false)} />
          )}
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
