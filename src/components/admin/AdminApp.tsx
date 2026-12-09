import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Calendar,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Music,
  PhoneCall,
  Settings,
  ShieldCheck,
  Trophy,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { getTelegramWebApp } from '../../lib/telegram';
import { useLingoStore } from '../../store/useLingoStore';
import { adminFetch, type AdminPageId, type AdminSession } from './adminApi';
import { AdminLeadsPage } from './AdminLeadsPage';
import {
  AdminDashboardPage,
  AdminGamesAnalyticsPage,
  AdminLeaderboardPage,
  AdminUsersPage,
} from './AdminPagesPrimary';
import {
  AdminAnnouncementsPage,
  AdminChallengesEventsPage,
  AdminMusicPage,
  AdminSettingsPage,
  AdminVoicesPage,
  AdminWordsPage,
} from './AdminPagesSecondary';

interface AdminAppProps {
  onBackToApp: () => void;
}

const NAV_ITEMS: Array<{ id: AdminPageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'leads', label: '📞 Arizalar', icon: PhoneCall },
  { id: 'leaderboard', label: 'Haftalik reyting', icon: Trophy },
  { id: 'users', label: 'Foydalanuvchilar', icon: Users },
  { id: 'games', label: "O'yinlar analitikasi", icon: Gamepad2 },
  { id: 'words', label: "So'zlar boshqaruvi", icon: BookOpen },
  { id: 'announcements', label: "E'lonlar", icon: Megaphone },
  { id: 'music', label: 'Musiqa boshqaruvi', icon: Music },
  { id: 'voices', label: 'Ovoz sozlamalari', icon: Volume2 },
  { id: 'challenges', label: 'Topshiriq & tadbirlar', icon: Calendar },
  { id: 'settings', label: 'Sozlamalar', icon: Settings },
];

export const AdminApp: React.FC<AdminAppProps> = ({ onBackToApp }) => {
  const currentUser = useLingoStore((s) => s.user);
  const currentUserToken = useLingoStore((s) => s.serverMeta.token);

  // Store Admin JWT strictly in React state (never localStorage)
  const [session, setSession] = useState<AdminSession | null>(null);
  const [needsBootstrap, setNeedsBootstrap] = useState<boolean | null>(null);
  const [page, setPage] = useState<AdminPageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);

  const initialUid =
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('uid')) ||
    currentUser.telegramId ||
    '';

  const [nameInput, setNameInput] = useState('');
  const [userIdInput, setUserIdInput] = useState(initialUid);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    void adminFetch<{ needsBootstrap: boolean }>('/api/admin/status', null)
      .then((res) => setNeedsBootstrap(res.needsBootstrap))
      .catch(() => setNeedsBootstrap(false));
  }, []);

  useEffect(() => {
    if (!session?.token) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws?token=${encodeURIComponent(session.token)}`);
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data));
        if (msg?.type === 'presence:count' && typeof msg.count === 'number') {
          setOnlineCount(msg.count);
        }
      } catch {
        // ignore
      }
    };
    return () => ws.close();
  }, [session?.token]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await adminFetch<AdminSession>('/api/admin/bootstrap', null, {
        method: 'POST',
        body: JSON.stringify({
          name: nameInput.trim(),
          passcode: passcodeInput,
          telegramId: userIdInput.trim() || undefined,
        }),
      });
      setSession(res);
      setNeedsBootstrap(false);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await adminFetch<AdminSession>('/api/admin/login', null, {
        method: 'POST',
        body: JSON.stringify({
          userId: userIdInput.trim() || undefined,
          passcode: passcodeInput,
        }),
      });
      setSession(res);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Kirish rad etildi');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUserIdTokenLogin = async () => {
    if (!currentUserToken) {
      setAuthError("Avval ilova hisobingiz faol bo'lishi kerak");
      return;
    }
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await adminFetch<AdminSession>('/api/admin/login', null, {
        method: 'POST',
        body: JSON.stringify({
          userToken: currentUserToken,
          userId: userIdInput.trim() || currentUser.telegramId || currentUser.id,
        }),
      });
      setSession(res);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'User ID bilan kirish rad etildi');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleTelegramLogin = async () => {
    const tg = getTelegramWebApp();
    if (!tg?.initData) {
      setAuthError("Telegram ilovasi ichidan ochilmagan");
      return;
    }
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await adminFetch<AdminSession>('/api/admin/login', null, {
        method: 'POST',
        body: JSON.stringify({ initData: tg.initData }),
      });
      setSession(res);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Telegram admin huquqi topilmadi');
    } finally {
      setAuthBusy(false);
    }
  };

  if (!session) {
    const currentUid = currentUser.telegramId || currentUser.id || '';
    return (
      <div className="min-h-screen bg-[#14151C] text-white flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-[#1E2029] border border-white/[0.08] rounded-3xl p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#C8F53A]/15 flex items-center justify-center text-[#C8F53A]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-white">LingoUZ Admin</h1>
                <p className="text-xs text-[#9CA3AF]">
                  {needsBootstrap
                    ? 'Birinchi Bosh admin hisobini yaratish'
                    : 'User ID yoki parol bilan kirish'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToApp}
              className="text-xs text-[#9CA3AF] hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Ilova</span>
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 font-semibold">
              {authError}
            </div>
          )}

          {needsBootstrap ? (
            <form onSubmit={handleBootstrap} className="space-y-3">
              <div>
                <label htmlFor="adm-name" className="block text-xs text-[#9CA3AF] mb-1">
                  Admin ismi
                </label>
                <input
                  id="adm-name"
                  required
                  minLength={2}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Masalan: Bosh Admin"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#14151C] border border-white/10 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="adm-uid-boot" className="block text-xs text-[#9CA3AF] mb-1">
                  Admin User ID / Telegram ID (ixtiyoriy)
                </label>
                <input
                  id="adm-uid-boot"
                  value={userIdInput}
                  onChange={(e) => setUserIdInput(e.target.value)}
                  placeholder="Masalan: 100001"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#14151C] border border-white/10 text-sm text-white font-mono-nums"
                />
              </div>
              <div>
                <label htmlFor="adm-pass-boot" className="block text-xs text-[#9CA3AF] mb-1">
                  Admin paroli (kamida 8 belgi)
                </label>
                <input
                  id="adm-pass-boot"
                  type="password"
                  required
                  minLength={8}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Kamida 8 belgili maxfiy parol"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#14151C] border border-white/10 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[46px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-sm cursor-pointer disabled:opacity-50"
              >
                {authBusy ? 'Yaratilmoqda...' : 'Admin hisobni yaratish va kirish'}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              {currentUserToken && currentUid && currentUser.isAdmin ? (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleUserIdTokenLogin}
                  className="w-full min-h-[46px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-xs sm:text-sm cursor-pointer disabled:opacity-50"
                >
                  User ID ({currentUid}) bilan tezkor kirish
                </button>
              ) : (
                currentUid && (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#14151C] border border-white/10 text-xs">
                    <span className="text-[#9CA3AF]">
                      Joriy User ID: <strong className="text-white font-mono-nums">{currentUid}</strong>
                    </span>
                    {currentUserToken && (
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={handleUserIdTokenLogin}
                        className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-semibold hover:bg-white/20 cursor-pointer"
                      >
                        Tekshirish
                      </button>
                    )}
                  </div>
                )
              )}

              <form onSubmit={handleLogin} className="space-y-3 pt-1">
                <div>
                  <label htmlFor="adm-uid-login" className="block text-xs text-[#9CA3AF] mb-1">
                    Admin User ID / Telegram ID (ixtiyoriy)
                  </label>
                  <input
                    id="adm-uid-login"
                    value={userIdInput}
                    onChange={(e) => setUserIdInput(e.target.value)}
                    placeholder="Masalan: 100001"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#14151C] border border-white/10 text-sm text-white font-mono-nums"
                  />
                </div>
                <div>
                  <label htmlFor="adm-pass-login" className="block text-xs text-[#9CA3AF] mb-1">
                    Admin paroli
                  </label>
                  <input
                    id="adm-pass-login"
                    type="password"
                    required
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Parolni kiriting"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#14151C] border border-white/10 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full min-h-[46px] rounded-full bg-white text-[#14151C] font-extrabold text-sm cursor-pointer disabled:opacity-50"
                >
                  {authBusy ? 'Tekshirilmoqda...' : 'Parol bilan kirish'}
                </button>
                <button
                  type="button"
                  onClick={handleTelegramLogin}
                  className="w-full min-h-[44px] rounded-full bg-[#2A2B35] text-white text-xs font-bold cursor-pointer"
                >
                  Telegram Mini App orqali kirish
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#14151C] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-[240px] shrink-0 flex-col bg-[#1B1C24] border-r border-white/[0.06] p-4 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <BarChart3 className="w-6 h-6 text-[#C8F53A]" />
            <div>
              <div className="text-sm font-extrabold text-white">LingoUZ Admin</div>
              <div className="text-[11px] text-[#9CA3AF]">
                {session.admin.name} ({session.admin.role})
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPage(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#C8F53A] text-[#14151C]'
                      : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={onBackToApp}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#2A2B35] text-white text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ilovaga qaytish</span>
          </button>
          <button
            type="button"
            onClick={() => setSession(null)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-rose-400 text-xs font-bold hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Chiqish</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-[250px] bg-[#1B1C24] h-full p-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-white">LingoUZ Admin</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Menyuni yopish"
                  className="p-2 text-[#9CA3AF]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = page === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setPage(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold ${
                        active ? 'bg-[#C8F53A] text-[#14151C]' : 'text-[#9CA3AF]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={onBackToApp}
              className="w-full py-2.5 rounded-xl bg-[#2A2B35] text-white text-xs font-bold"
            >
              Ilovaga qaytish
            </button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-14 px-4 lg:px-6 bg-[#14151C]/90 backdrop-blur-xl border-b border-white/[0.06] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menyuni ochish"
              className="md:hidden w-9 h-9 rounded-xl bg-[#1E2029] flex items-center justify-center text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-bold text-white">
              {NAV_ITEMS.find((i) => i.id === page)?.label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono-nums font-bold">
              🟢 Onlayn: {onlineCount}
            </span>
            <button
              type="button"
              onClick={onBackToApp}
              className="md:hidden px-3 py-1.5 rounded-xl bg-[#2A2B35] text-xs font-bold text-white"
            >
              Ilova
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">
          {page === 'dashboard' && (
            <AdminDashboardPage
              token={session.token}
              onlineCount={onlineCount}
              adminRole={session.admin.role}
            />
          )}
          {page === 'leads' && (
            <AdminLeadsPage token={session.token} adminRole={session.admin.role} />
          )}
          {page === 'leaderboard' && (
            <AdminLeaderboardPage
              token={session.token}
              onlineCount={onlineCount}
              adminRole={session.admin.role}
            />
          )}
          {page === 'users' && (
            <AdminUsersPage
              token={session.token}
              onlineCount={onlineCount}
              adminRole={session.admin.role}
            />
          )}
          {page === 'games' && (
            <AdminGamesAnalyticsPage
              token={session.token}
              onlineCount={onlineCount}
              adminRole={session.admin.role}
            />
          )}
          {page === 'words' && (
            <AdminWordsPage token={session.token} adminRole={session.admin.role} />
          )}
          {page === 'announcements' && (
            <AdminAnnouncementsPage token={session.token} adminRole={session.admin.role} />
          )}
          {page === 'music' && (
            <AdminMusicPage token={session.token} adminRole={session.admin.role} />
          )}
          {page === 'voices' && (
            <AdminVoicesPage token={session.token} adminRole={session.admin.role} />
          )}
          {page === 'challenges' && (
            <AdminChallengesEventsPage token={session.token} adminRole={session.admin.role} />
          )}
          {page === 'settings' && (
            <AdminSettingsPage token={session.token} adminRole={session.admin.role} />
          )}
        </main>
      </div>
    </div>
  );
};
