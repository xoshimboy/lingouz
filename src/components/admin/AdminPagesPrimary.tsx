import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Ban,
  Camera,
  CheckCircle2,
  Coins,
  Download,
  ImagePlus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { GAMES_META } from '../../data/gamesMeta';
import { PRESET_AVATARS } from '../../data/mock';
import { useLingoStore } from '../../store/useLingoStore';
import { Avatar } from '../Avatar';
import { Emoji } from '../Emoji';
import { adminFetch } from './adminApi';

interface Props {
  token: string;
  onlineCount: number;
  adminRole: 'owner' | 'admin' | 'moderator';
}

/* ---------------- PAGE 1: DASHBOARD ---------------- */
export const AdminDashboardPage: React.FC<Props> = ({ token, onlineCount }) => {
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const { data, isLoading } = useQuery({
    queryKey: ['admin-overview', days],
    queryFn: () =>
      adminFetch<{
        kpis: {
          totalUsers: number;
          dau: number;
          wau: number;
          mau: number;
          d1Retention: number;
          d7Retention: number;
          d30Retention: number;
          totalGames: number;
          avgAccuracy: number;
          ttsRequestsMonth: number;
          ttsCacheHits: number;
          onlineNow: number;
        };
        series: Array<{ date: string; plays: number; xp: number; activeUsers: number }>;
        recentActivity: Array<{
          id: string;
          userName: string;
          gameId: string;
          score: number;
          xpEarned: number;
          accuracy: number;
          won: boolean;
          createdAt: string;
        }>;
      }>(`/api/admin/analytics/overview?days=${days}`, token),
  });

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-[#1E2029] skeleton-shimmer" />
        ))}
      </div>
    );
  }

  const k = data.kpis;
  const cards = [
    { label: 'Jami foydalanuvchilar', value: k.totalUsers, sub: `DAU: ${k.dau} · WAU: ${k.wau}`, accent: 'text-white' },
    { label: 'Hozir onlayn', value: Math.max(onlineCount, k.onlineNow), sub: `MAU: ${k.mau}`, accent: 'text-[#C8F53A]' },
    { label: 'Retention (D1 / D7 / D30)', value: `${k.d1Retention}% / ${k.d7Retention}%`, sub: `D30: ${k.d30Retention}%`, accent: 'text-[#38BDF8]' },
    { label: "Jami o'yinlar & Aniqlik", value: `${k.totalGames}`, sub: `O'rtacha aniqlik: ${k.avgAccuracy}%`, accent: 'text-[#FB923C]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white">Umumiy ko‘rsatkichlar</h2>
          <p className="text-xs text-[#9CA3AF]">Real vaqt statistikasi va faollik dinamikasi</p>
        </div>
        <div className="flex items-center gap-1.5 bg-[#1E2029] p-1 rounded-xl border border-white/[0.06]">
          {([7, 14, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                days === d ? 'bg-[#C8F53A] text-[#14151C]' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {d} kun
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4 space-y-1.5">
            <div className="text-xs font-semibold text-[#9CA3AF]">{c.label}</div>
            <div className={`text-2xl font-extrabold font-mono-nums ${c.accent}`}>{c.value}</div>
            <div className="text-[11px] text-[#9CA3AF]">{c.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Kunlik XP va faollik</h3>
            <span className="text-xs text-[#9CA3AF] font-mono-nums">
              TTS oylik: {k.ttsRequestsMonth} API · {k.ttsCacheHits} kesh
            </span>
          </div>
          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.series}>
                <defs>
                  <linearGradient id="admXpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C8F53A" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#C8F53A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#14151C',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="xp" name="XP" stroke="#C8F53A" strokeWidth={2.5} fill="url(#admXpGrad)" />
                <Area type="monotone" dataKey="plays" name="O'yinlar" stroke="#38BDF8" strokeWidth={2} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">Jonli faollik lentasi</h3>
          <div className="space-y-2 max-h-[260px] overflow-y-auto no-scrollbar">
            {data.recentActivity.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between gap-2 bg-[#14151C] px-3 py-2.5 rounded-xl border border-white/[0.04] text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{act.userName}</div>
                  <div className="text-[11px] text-[#9CA3AF] truncate">
                    {act.gameId} · {act.accuracy}% aniqlik
                  </div>
                </div>
                <span className="font-mono-nums font-extrabold text-[#C8F53A] shrink-0">
                  +{act.xpEarned} XP
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- PAGE 2: HAFTALIK REYTING ---------------- */
export const AdminLeaderboardPage: React.FC<Props> = ({ token, adminRole }) => {
  const qc = useQueryClient();
  const [selectedWeek, setSelectedWeek] = useState<string>('');
  const [q, setQ] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-leaderboard', selectedWeek, q],
    queryFn: () =>
      adminFetch<{
        weekStartKey: string;
        weeks: string[];
        entries: Array<{
          id: string;
          name: string;
          level: string;
          weeklyXp: number;
          rank: number;
          winnerMarked: boolean;
          prizeSent: boolean;
        }>;
      }>(
        `/api/admin/leaderboard?week=${encodeURIComponent(selectedWeek)}&q=${encodeURIComponent(q)}`,
        token
      ),
  });

  const markWinnerMut = useMutation({
    mutationFn: (userId: string) =>
      adminFetch('/api/admin/leaderboard/mark-winner', token, {
        method: 'POST',
        body: JSON.stringify({
          userId,
          weekStartKey: data?.weekStartKey || '',
          sendMessage: true,
        }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-leaderboard'] }),
  });

  const removeMut = useMutation({
    mutationFn: (userId: string) =>
      adminFetch('/api/admin/leaderboard/remove', token, {
        method: 'POST',
        body: JSON.stringify({
          userId,
          weekStartKey: data?.weekStartKey || '',
        }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-leaderboard'] }),
  });

  const handleExportCsv = async () => {
    const res = await fetch(
      `/api/admin/leaderboard/export.csv?week=${encodeURIComponent(data?.weekStartKey || '')}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reyting-${data?.weekStartKey || 'hafta'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white">Haftalik reyting (Toshkent UTC+5)</h2>
          <p className="text-xs text-[#9CA3AF]">G‘oliblarni belgilash, sovg‘a yuborish va CSV eksport</p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[40px] px-4 rounded-xl bg-[#2A2B35] text-white text-xs font-bold flex items-center gap-2 hover:text-[#C8F53A] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>CSV yuklash</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Haftani tanlang"
          value={selectedWeek || data?.weekStartKey || ''}
          onChange={(e) => setSelectedWeek(e.target.value)}
          className="min-h-[42px] px-3 rounded-xl bg-[#1E2029] border border-white/10 text-xs text-white"
        >
          {(data?.weeks || []).map((w) => (
            <option key={w} value={w}>
              Hafta: {w}
            </option>
          ))}
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ism bo'yicha qidirish..."
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#1E2029] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8F53A]"
          />
        </div>
      </div>

      <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.06] text-[#9CA3AF]">
            <tr>
              <th className="p-3.5">O‘rin</th>
              <th className="p-3.5">Foydalanuvchi</th>
              <th className="p-3.5">Daraja</th>
              <th className="p-3.5">Haftalik XP</th>
              <th className="p-3.5">Holat</th>
              <th className="p-3.5 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {(data?.entries || []).map((e) => (
              <tr key={e.id} className="hover:bg-white/[0.02]">
                <td className="p-3.5 font-mono-nums font-bold text-[#C8F53A]">#{e.rank}</td>
                <td className="p-3.5 font-bold text-white">{e.name}</td>
                <td className="p-3.5 text-[#9CA3AF]">{e.level}</td>
                <td className="p-3.5 font-mono-nums font-bold text-white">{e.weeklyXp} XP</td>
                <td className="p-3.5">
                  {e.winnerMarked ? (
                    <span className="text-[#C8F53A] font-bold">🏆 G‘olib (+100 💎)</span>
                  ) : (
                    <span className="text-[#9CA3AF]">Faol</span>
                  )}
                </td>
                <td className="p-3.5 text-right space-x-2">
                  {adminRole !== 'moderator' && !e.winnerMarked && (
                    <button
                      type="button"
                      onClick={() => markWinnerMut.mutate(e.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#C8F53A]/15 text-[#C8F53A] font-bold hover:bg-[#C8F53A]/25 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5 inline mr-1" />
                      G‘olib
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeMut.mutate(e.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-400 font-bold hover:bg-rose-500/25 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------- PAGE 3: FOYDALANUVCHILAR ---------------- */
export const AdminUsersPage: React.FC<Props> = ({ token, adminRole }) => {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('all');
  const [status, setStatus] = useState('all');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [xpDelta, setXpDelta] = useState('50');
  const [coinsDelta, setCoinsDelta] = useState('25');
  const [reason, setReason] = useState('');
  const [dmText, setDmText] = useState('');
  const [feedback, setFeedback] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-users', q, level, status],
    queryFn: () =>
      adminFetch<{
        items: Array<{
          id: string;
          name: string;
          avatar?: string;
          telegramId: string;
          level: string;
          xp: number;
          coins: number;
          streak: number;
          gamesPlayed: number;
          isBanned: boolean;
          adminRole?: string | null;
        }>;
        total: number;
      }>(
        `/api/admin/users?q=${encodeURIComponent(q)}&level=${level}&status=${status}`,
        token
      ),
  });

  const detailQuery = useQuery({
    queryKey: ['admin-user-detail', selectedUserId],
    enabled: Boolean(selectedUserId),
    queryFn: () =>
      adminFetch<{
        user: {
          id: string;
          name: string;
          avatar?: string;
          telegramId: string;
          username?: string;
          xp: number;
          coins: number;
          level: string;
          streak: number;
          isBanned: boolean;
          adminRole?: string | null;
        };
        recentGames: Array<{ id: string; gameId: string; score: number; xpEarned: number; createdAt: string }>;
        coursePassedCount?: number;
      }>(`/api/admin/users/${selectedUserId}`, token),
  });

  const refreshAll = () => {
    void qc.invalidateQueries({ queryKey: ['admin-users'] });
    void qc.invalidateQueries({ queryKey: ['admin-user-detail', selectedUserId] });
    void qc.invalidateQueries({ queryKey: ['admin-settings'] });
  };

  const adjustMut = useMutation({
    mutationFn: () =>
      adminFetch(`/api/admin/users/${selectedUserId}/adjust`, token, {
        method: 'POST',
        body: JSON.stringify({
          xpDelta: Number(xpDelta || 0),
          coinsDelta: Number(coinsDelta || 0),
          reason: reason.trim() || 'Admin tuzatishi',
        }),
      }),
    onSuccess: () => {
      setFeedback('Balans yangilandi ✅');
      setReason('');
      refreshAll();
    },
  });

  const banMut = useMutation({
    mutationFn: (banned: boolean) =>
      adminFetch(`/api/admin/users/${selectedUserId}/ban`, token, {
        method: 'POST',
        body: JSON.stringify({ banned, reason: banned ? 'Qoidabuzarlik' : '' }),
      }),
    onSuccess: () => {
      setFeedback('Holat yangilandi ✅');
      refreshAll();
    },
  });

  const resetMut = useMutation({
    mutationFn: () =>
      adminFetch(`/api/admin/users/${selectedUserId}/reset`, token, { method: 'POST' }),
    onSuccess: () => {
      setFeedback('Progress noldan tiklandi ✅');
      refreshAll();
    },
  });

  const adminRoleMut = useMutation({
    mutationFn: (makeAdmin: boolean) =>
      adminFetch(`/api/admin/users/${selectedUserId}/admin-role`, token, {
        method: 'POST',
        body: JSON.stringify({ makeAdmin, role: 'admin' }),
      }),
    onSuccess: (_, makeAdmin) => {
      setFeedback(
        makeAdmin
          ? 'User ID bo‘yicha Admin huquqi berildi ✅'
          : 'Admin huquqi olib tashlandi ✅'
      );
      refreshAll();
    },
  });

  const dmMut = useMutation({
    mutationFn: () =>
      adminFetch(`/api/admin/users/${selectedUserId}/dm`, token, {
        method: 'POST',
        body: JSON.stringify({ text: dmText }),
      }),
    onSuccess: () => {
      setDmText('');
      setFeedback('Xabar bot orqali yuborildi ✅');
    },
  });

  const avatarMut = useMutation({
    mutationFn: (payload: { avatarUrl?: string; base64Data?: string }) =>
      adminFetch(`/api/admin/users/${selectedUserId}/avatar`, token, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setFeedback('Foydalanuvchi rasmi yangilandi ✅');
      refreshAll();
    },
  });

  const handleUploadUserAvatar = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      avatarMut.mutate({ base64Data: String(reader.result || '') });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-[#C8F53A]" />
          <span>Foydalanuvchilar ({data?.total || 0})</span>
        </h2>
        <p className="text-xs text-[#9CA3AF]">Qidiruv, XP/Tanga tuzatish, User ID admin huquqi va bot xabari</p>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ism, username yoki Telegram ID..."
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#1E2029] border border-white/10 text-xs text-white"
          />
        </div>
        <select
          aria-label="Daraja filtri"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="min-h-[42px] px-3 rounded-xl bg-[#1E2029] border border-white/10 text-xs text-white"
        >
          <option value="all">Barcha darajalar</option>
          {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <select
          aria-label="Holat filtri"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="min-h-[42px] px-3 rounded-xl bg-[#1E2029] border border-white/10 text-xs text-white"
        >
          <option value="all">Barcha holatlar</option>
          <option value="active">Faol</option>
          <option value="banned">Bloklangan</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-[#1E2029] border border-white/[0.06] rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.06] text-[#9CA3AF]">
              <tr>
                <th className="p-3.5">Talaba / User ID</th>
                <th className="p-3.5">Daraja</th>
                <th className="p-3.5">XP</th>
                <th className="p-3.5">Tanga</th>
                <th className="p-3.5">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {(data?.items || []).map((u) => (
                <tr
                  key={u.id}
                  onClick={() => {
                    setSelectedUserId(u.id);
                    setFeedback('');
                  }}
                  className={`cursor-pointer hover:bg-white/[0.03] ${
                    selectedUserId === u.id ? 'bg-[#C8F53A]/10' : ''
                  }`}
                >
                  <td className="p-3.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={u.avatar} name={u.name} sizeClass="w-8 h-8" />
                      <div className="min-w-0">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span className="truncate">{u.name}</span>
                          {u.adminRole && (
                            <span className="px-1.5 py-0.5 rounded bg-[#C8F53A]/20 text-[#C8F53A] text-[10px] font-bold">
                              {u.adminRole}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#9CA3AF] font-mono-nums">ID: {u.telegramId}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5 text-white">{u.level}</td>
                  <td className="p-3.5 font-mono-nums font-bold text-[#C8F53A]">{u.xp}</td>
                  <td className="p-3.5 font-mono-nums text-[#FB923C]">{u.coins} 💎</td>
                  <td className="p-3.5">
                    {u.isBanned ? (
                      <span className="text-rose-400 font-bold">Bloklangan</span>
                    ) : (
                      <span className="text-emerald-400 font-bold">Faol</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4 space-y-4">
          {!detailQuery.data ? (
            <div className="text-xs text-[#9CA3AF] py-10 text-center">
              Tafsilotlarni ko‘rish uchun foydalanuvchini tanlang
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={detailQuery.data.user.avatar}
                    name={detailQuery.data.user.name}
                    sizeClass="w-12 h-12"
                  />
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-white truncate">
                      {detailQuery.data.user.name}
                    </h3>
                    <p className="text-xs text-[#9CA3AF] font-mono-nums truncate">
                      ID: {detailQuery.data.user.telegramId} · {detailQuery.data.user.xp} XP ·{' '}
                      {detailQuery.data.coursePassedCount || 0} dars
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => banMut.mutate(!detailQuery.data.user.isBanned)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                    detailQuery.data.user.isBanned
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {detailQuery.data.user.isBanned ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                  <span>{detailQuery.data.user.isBanned ? 'Ochish' : 'Bloklash'}</span>
                </button>
              </div>

              {adminRole !== 'moderator' && (
                <div className="bg-[#14151C] p-3 rounded-xl border border-white/[0.04] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">Profil rasmi</span>
                    <label className="px-2.5 py-1.5 rounded-lg bg-[#2A2B35] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-[#353744]">
                      <Camera className="w-3.5 h-3.5 text-[#C8F53A]" />
                      <span>Rasm yuklash</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleUploadUserAvatar(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    {PRESET_AVATARS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => avatarMut.mutate({ avatarUrl: p.url })}
                        aria-label={`${p.label} rasmini qo'yish`}
                        className={`rounded-full p-0.5 cursor-pointer ${
                          detailQuery.data.user.avatar === p.url ? 'ring-2 ring-[#C8F53A]' : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        <Avatar src={p.url} name={p.label} sizeClass="w-8 h-8" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {adminRole === 'owner' && (
                <button
                  type="button"
                  onClick={() => adminRoleMut.mutate(!detailQuery.data.user.adminRole)}
                  className={`w-full py-2 rounded-xl text-xs font-bold cursor-pointer border ${
                    detailQuery.data.user.adminRole
                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-200'
                      : 'bg-[#C8F53A]/15 border-[#C8F53A]/40 text-[#C8F53A]'
                  }`}
                >
                  {detailQuery.data.user.adminRole
                    ? `Admin huquqini olish (${detailQuery.data.user.adminRole})`
                    : `User ID (${detailQuery.data.user.telegramId}) ga Admin huquqi berish`}
                </button>
              )}

              {feedback && (
                <div className="px-3 py-2 rounded-xl bg-[#C8F53A]/15 text-[#C8F53A] text-xs font-bold">
                  {feedback}
                </div>
              )}

              {adminRole !== 'moderator' && (
                <div className="space-y-2 bg-[#14151C] p-3 rounded-xl border border-white/[0.04]">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-[#C8F53A]" />
                    <span>XP va Tanga tuzatish</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={xpDelta}
                      onChange={(e) => setXpDelta(e.target.value)}
                      placeholder="XP (+/-)"
                      className="px-2.5 py-2 rounded-lg bg-[#1E2029] border border-white/10 text-xs text-white"
                    />
                    <input
                      type="number"
                      value={coinsDelta}
                      onChange={(e) => setCoinsDelta(e.target.value)}
                      placeholder="Tanga (+/-)"
                      className="px-2.5 py-2 rounded-lg bg-[#1E2029] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Sabab (audit uchun majburiy)..."
                    className="w-full px-2.5 py-2 rounded-lg bg-[#1E2029] border border-white/10 text-xs text-white"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => adjustMut.mutate()}
                      className="flex-1 py-2 rounded-lg bg-[#C8F53A] text-[#14151C] text-xs font-extrabold cursor-pointer"
                    >
                      Qo‘llash
                    </button>
                    <button
                      type="button"
                      onClick={() => resetMut.mutate()}
                      className="px-3 py-2 rounded-lg bg-rose-500/20 text-rose-300 text-xs font-bold cursor-pointer"
                      title="Progressni tiklash"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2 bg-[#14151C] p-3 rounded-xl border border-white/[0.04]">
                <div className="text-xs font-bold text-white">Bot orqali shaxsiy xabar</div>
                <textarea
                  rows={2}
                  value={dmText}
                  onChange={(e) => setDmText(e.target.value)}
                  placeholder="Talabaga xabar yozing..."
                  className="w-full p-2.5 rounded-lg bg-[#1E2029] border border-white/10 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={!dmText.trim()}
                  onClick={() => dmMut.mutate()}
                  className="w-full py-2 rounded-lg bg-[#2A2B35] text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Yuborish</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- PAGE 4: O'YINLAR ANALITIKASI VA RASMLARI ---------------- */
export const AdminGamesAnalyticsPage: React.FC<Props> = ({ token, adminRole }) => {
  const qc = useQueryClient();
  const setStoreGameImages = useLingoStore((s) => s.setGameImages);
  const [imgNotice, setImgNotice] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-games-analytics'],
    queryFn: () =>
      adminFetch<{
        games: Array<{
          id: string;
          title: string;
          played: number;
          winRate: number;
          avgScore: number;
          avgDuration: number;
          diffDist: { easy: number; medium: number; hard: number };
        }>;
        hardestWords: Array<{ id: string; en: string; uz: string; level: string; wrongRatePct: number }>;
      }>('/api/admin/analytics/games', token),
  });

  const imagesQuery = useQuery({
    queryKey: ['admin-game-images'],
    queryFn: () =>
      adminFetch<{ gameImages: Record<string, string> }>('/api/admin/games/images', token),
  });

  const deleteImgMut = useMutation({
    mutationFn: (gameId: string) =>
      adminFetch<{ ok: boolean; gameImages: Record<string, string> }>(
        `/api/admin/games/${gameId}/image`,
        token,
        { method: 'DELETE' }
      ),
    onSuccess: (res) => {
      setStoreGameImages(res.gameImages);
      setImgNotice("O'yin rasmi o'chirildi");
      void qc.invalidateQueries({ queryKey: ['admin-game-images'] });
    },
  });

  const handleUploadGameImage = (gameId: string, file: File | undefined) => {
    if (!file) return;
    if (file.size > 4_000_000) {
      setImgNotice('Rasm hajmi 4 MB dan oshmasligi kerak');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await adminFetch<{ ok: boolean; imageUrl: string; gameImages: Record<string, string> }>(
          `/api/admin/games/${gameId}/image`,
          token,
          {
            method: 'POST',
            body: JSON.stringify({
              fileName: file.name,
              base64Data: String(reader.result || ''),
            }),
          }
        );
        setStoreGameImages(res.gameImages);
        setImgNotice('O‘yin rasmi yuklandi ✅');
        void qc.invalidateQueries({ queryKey: ['admin-game-images'] });
      } catch (e) {
        setImgNotice(e instanceof Error ? e.message : 'Rasm yuklanmadi');
      }
    };
    reader.readAsDataURL(file);
  };

  const gameImages = imagesQuery.data?.gameImages || {};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-white">O‘yinlar rasmlari va analitikasi</h2>
        <p className="text-xs text-[#9CA3AF]">
          7 ta mini-o‘yin kartalariga rasm yuklash hamda g‘alaba statistikasi
        </p>
      </div>

      {/* Game Cover Image Uploader Grid */}
      <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ImagePlus className="w-4 h-4 text-[#C8F53A]" />
              <span>O‘yinlar kartasi uchun rasm yuklash</span>
            </h3>
            <p className="text-[11px] text-[#9CA3AF]">
              Yuklangan rasm foydalanuvchilardagi O‘yinlar bo‘limida darhol ko‘rinadi (PNG, JPG, WEBP)
            </p>
          </div>
          {imgNotice && (
            <span className="px-3 py-1 rounded-full bg-[#C8F53A]/15 text-[#C8F53A] text-xs font-bold">
              {imgNotice}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {GAMES_META.map((game) => {
            const imgUrl = gameImages[game.id];
            return (
              <div
                key={game.id}
                className="bg-[#14151C] border border-white/[0.06] rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div
                  className={`h-28 w-full bg-gradient-to-br ${game.gradient} flex items-center justify-center relative overflow-hidden`}
                >
                  {imgUrl ? (
                    <img src={imgUrl} alt={game.title} className="w-full h-full object-cover" />
                  ) : (
                    <Emoji symbol={game.emoji} className="text-4xl" />
                  )}
                </div>

                <div className="p-3 space-y-2.5">
                  <div>
                    <div className="text-xs font-extrabold text-white truncate">{game.title}</div>
                    <div className="text-[11px] text-[#9CA3AF] truncate">{game.shortDesc}</div>
                  </div>

                  {adminRole !== 'moderator' && (
                    <div className="flex items-center gap-2">
                      <label className="flex-1 min-h-[36px] px-2.5 rounded-xl bg-[#2A2B35] text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#353744]">
                        <Camera className="w-3.5 h-3.5 text-[#C8F53A]" />
                        <span>{imgUrl ? 'Almashtirish' : 'Rasm yuklash'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          aria-label={`${game.title} uchun rasm yuklash`}
                          className="hidden"
                          onChange={(e) => handleUploadGameImage(game.id, e.target.files?.[0])}
                        />
                      </label>
                      {imgUrl && (
                        <button
                          type="button"
                          onClick={() => deleteImgMut.mutate(game.id)}
                          aria-label={`${game.title} rasmini o'chirish`}
                          className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5">
        <div className="h-[240px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.games || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="title" tick={{ fill: '#9CA3AF', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#14151C',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="winRate" name="G'alaba %" fill="#C8F53A" radius={[6, 6, 0, 0]} />
              <Bar dataKey="played" name="O'ynalgan" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.06] text-[#9CA3AF]">
              <tr>
                <th className="p-3.5">O‘yin</th>
                <th className="p-3.5">Soni</th>
                <th className="p-3.5">G‘alaba</th>
                <th className="p-3.5">O‘rtacha ball</th>
                <th className="p-3.5">Vaqt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {(data?.games || []).map((g) => (
                <tr key={g.id}>
                  <td className="p-3.5 font-bold text-white">{g.title}</td>
                  <td className="p-3.5 font-mono-nums">{g.played}</td>
                  <td className="p-3.5 font-mono-nums text-[#C8F53A]">{g.winRate}%</td>
                  <td className="p-3.5 font-mono-nums">{g.avgScore}</td>
                  <td className="p-3.5 font-mono-nums text-[#9CA3AF]">{g.avgDuration}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#FB923C]" />
            <span>Eng ko‘p xato qilinadigan so‘zlar</span>
          </h3>
          <div className="space-y-2">
            {(data?.hardestWords || []).map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between bg-[#14151C] px-3.5 py-2.5 rounded-xl border border-white/[0.04] text-xs"
              >
                <div>
                  <span className="font-bold text-white">{w.en}</span>
                  <span className="text-[#9CA3AF]"> — {w.uz}</span>
                </div>
                <span className="font-mono-nums font-bold text-rose-400">{w.wrongRatePct}% xato</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
