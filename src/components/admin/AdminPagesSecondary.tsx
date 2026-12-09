import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BookOpen,
  Megaphone,
  Play,
  Plus,
  RefreshCw,
  Snowflake,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { soundManager } from '../../lib/soundManager';
import { adminFetch } from './adminApi';

interface Props {
  token: string;
  adminRole: 'owner' | 'admin' | 'moderator';
}

/* ---------------- PAGE 5: SO'ZLAR VA GAPLAR BOSHQARUVI ---------------- */
export const AdminWordsPage: React.FC<Props> = ({ token }) => {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [en, setEn] = useState('');
  const [uz, setUz] = useState('');
  const [level, setLevel] = useState<'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'>('B1');
  const [category, setCategory] = useState('Kundalik');
  const [importJson, setImportJson] = useState('');
  const [msg, setMsg] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-words', q],
    queryFn: () =>
      adminFetch<{
        words: Array<{ id: string; en: string; uz: string; level: string; category: string; status: string }>;
        sentences: Array<{ id: string; en: string; uz: string; level: string; status: string }>;
      }>(`/api/admin/words?q=${encodeURIComponent(q)}`, token),
  });

  const addWordMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/words', token, {
        method: 'POST',
        body: JSON.stringify({ en, uz, level, category, status: 'published' }),
      }),
    onSuccess: () => {
      setEn('');
      setUz('');
      setMsg("Yangi so'z qo'shildi ✅");
      void qc.invalidateQueries({ queryKey: ['admin-words'] });
    },
  });

  const toggleStatusMut = useMutation({
    mutationFn: (w: { id: string; status: string }) =>
      adminFetch(`/api/admin/words/${w.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ status: w.status === 'published' ? 'draft' : 'published' }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-words'] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/api/admin/words/${id}`, token, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-words'] }),
  });

  const bulkImportMut = useMutation({
    mutationFn: () => {
      const items = JSON.parse(importJson);
      return adminFetch<{ importedCount: number }>('/api/admin/words/import', token, {
        method: 'POST',
        body: JSON.stringify({ items }),
      });
    },
    onSuccess: (res) => {
      setImportJson('');
      setMsg(`${res.importedCount} ta so‘z import qilindi ✅`);
      void qc.invalidateQueries({ queryKey: ['admin-words'] });
    },
  });

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data?.words || [], null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lingouz-words.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#C8F53A]" />
            <span>So‘zlar va gaplar boshqaruvi ({data?.words.length || 0})</span>
          </h2>
          <p className="text-xs text-[#9CA3AF]">Yangi so‘z qo‘shish, chop etish va JSON import/eksport</p>
        </div>
        <button
          type="button"
          onClick={exportJson}
          className="min-h-[40px] px-4 rounded-xl bg-[#2A2B35] text-white text-xs font-bold cursor-pointer"
        >
          JSON eksport
        </button>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-xl bg-[#C8F53A]/15 text-[#C8F53A] text-xs font-bold">{msg}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4 space-y-3">
          <div className="text-xs font-bold text-white">Yangi so‘z qo‘shish</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              value={en}
              onChange={(e) => setEn(e.target.value)}
              placeholder="Inglizcha..."
              className="px-3 py-2 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
            />
            <input
              value={uz}
              onChange={(e) => setUz(e.target.value)}
              placeholder="O'zbekcha..."
              className="px-3 py-2 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
            />
            <select
              aria-label="Daraja"
              value={level}
              onChange={(e) => setLevel(e.target.value as 'A1')}
              className="px-3 py-2 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
            >
              {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Kategoriya"
              className="px-3 py-2 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
            />
          </div>
          <button
            type="button"
            disabled={!en.trim() || !uz.trim()}
            onClick={() => addWordMut.mutate()}
            className="px-4 py-2 rounded-xl bg-[#C8F53A] text-[#14151C] text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Qo‘shish</span>
          </button>
        </div>

        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4 space-y-2">
          <div className="text-xs font-bold text-white">Ommaviy JSON import</div>
          <textarea
            rows={2}
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder='[{"en":"snow","uz":"qor","level":"A1"}]'
            className="w-full p-2.5 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white font-mono-nums"
          />
          <button
            type="button"
            disabled={!importJson.trim()}
            onClick={() => bulkImportMut.mutate()}
            className="w-full py-2 rounded-xl bg-[#2A2B35] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            Import qilish
          </button>
        </div>
      </div>

      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="So'z bo'yicha qidirish..."
        className="w-full max-w-md min-h-[42px] px-4 rounded-xl bg-[#1E2029] border border-white/10 text-xs text-white"
      />

      <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl overflow-x-auto max-h-[420px]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.06] text-[#9CA3AF] sticky top-0 bg-[#1E2029]">
            <tr>
              <th className="p-3">Inglizcha</th>
              <th className="p-3">O‘zbekcha</th>
              <th className="p-3">Daraja</th>
              <th className="p-3">Holat</th>
              <th className="p-3 text-right">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {(data?.words || []).slice(0, 40).map((w) => (
              <tr key={w.id}>
                <td className="p-3 font-bold text-white">{w.en}</td>
                <td className="p-3 text-[#9CA3AF]">{w.uz}</td>
                <td className="p-3">{w.level}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleStatusMut.mutate(w)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      w.status === 'published'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {w.status === 'published' ? 'Chop etilgan' : 'Qoralama'}
                  </button>
                </td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => deleteMut.mutate(w.id)}
                    className="text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 inline" />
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

/* ---------------- PAGE 6: E'LONLAR VA XABARNOMA ---------------- */
export const AdminAnnouncementsPage: React.FC<Props> = ({ token }) => {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [segment, setSegment] = useState<'all' | 'active7d' | 'inactive' | 'top50' | 'winter'>('all');

  const { data } = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: () =>
      adminFetch<{
        announcements: Array<{
          id: string;
          title: string;
          body: string;
          segment: string;
          status: string;
          sentCount: number;
          failedCount: number;
          createdAt: string;
        }>;
      }>('/api/admin/announcements', token),
  });

  const sendMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/announcements', token, {
        method: 'POST',
        body: JSON.stringify({ title, body, segment, sendNow: true }),
      }),
    onSuccess: () => {
      setTitle('');
      setBody('');
      void qc.invalidateQueries({ queryKey: ['admin-announcements'] });
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#C8F53A]" />
          <span>E‘lonlar va ommaviy xabarnoma</span>
        </h2>
        <p className="text-xs text-[#9CA3AF]">Telegram bot orqali 25 xabar/soniya tezlikda xavfsiz yuborish</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
          <div className="text-sm font-bold text-white">Yangi xabar tayyorlash</div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Sarlavha..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
          />
          <textarea
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Xabar matni (O'zbek tilida)..."
            className="w-full p-3.5 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
          />
          <select
            aria-label="Auditoriya segmenti"
            value={segment}
            onChange={(e) => setSegment(e.target.value as 'all')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
          >
            <option value="all">Barcha foydalanuvchilar</option>
            <option value="active7d">So‘nggi 7 kunda faollar</option>
            <option value="inactive">Nofaol foydalanuvchilar</option>
            <option value="top50">Top 50 reyting</option>
            <option value="winter">Qishki mavsum ishtirokchilari</option>
          </select>
          <button
            type="button"
            disabled={!title.trim() || !body.trim() || sendMut.isPending}
            onClick={() => sendMut.mutate()}
            className="w-full min-h-[44px] rounded-xl bg-[#C8F53A] text-[#14151C] text-xs font-extrabold disabled:opacity-40 cursor-pointer"
          >
            {sendMut.isPending ? 'Yuborilmoqda...' : 'Hoziroq yuborish 📢'}
          </button>
        </div>

        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
          <div className="text-sm font-bold text-white">Yuborilgan e‘lonlar hisoboti</div>
          <div className="space-y-2.5 max-h-[320px] overflow-y-auto no-scrollbar">
            {(data?.announcements || []).map((a) => (
              <div key={a.id} className="bg-[#14151C] p-3.5 rounded-xl border border-white/[0.04] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{a.title}</span>
                  <span className="text-[11px] font-mono-nums text-[#C8F53A]">
                    {a.sentCount} ta yuborildi
                  </span>
                </div>
                <p className="text-[11px] text-[#9CA3AF]">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- PAGE 7: OVOZ SOZLAMALARI (KAMRONBEK TTS) ---------------- */
export const AdminVoicesPage: React.FC<Props> = ({ token }) => {
  const qc = useQueryClient();
  const [draftTexts, setDraftTexts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-tts-assets'],
    queryFn: () =>
      adminFetch<{
        assets: Array<{
          key: string;
          label: string;
          text: string;
          voice: string;
          enabled: boolean;
          volume: number;
          audioUrl?: string;
          customAudioUrl?: string;
        }>;
        usage: { monthKey: string; requestsCount: number; cacheHits: number; errorsCount: number };
        errors: Array<{ id: string; eventKey: string; text: string; error: string; createdAt: string }>;
        ttsConfigured: boolean;
      }>('/api/admin/tts/assets', token),
  });

  const updateMut = useMutation({
    mutationFn: (p: { key: string; text?: string; enabled?: boolean; volume?: number }) =>
      adminFetch(`/api/admin/tts/assets/${p.key}`, token, {
        method: 'PUT',
        body: JSON.stringify({ text: p.text, enabled: p.enabled, volume: p.volume }),
      }),
    onSuccess: () => {
      setNotice('Ovoz sozlamasi saqlandi ✅');
      void qc.invalidateQueries({ queryKey: ['admin-tts-assets'] });
    },
  });

  const regenMut = useMutation({
    mutationFn: (key: string) =>
      adminFetch<{ synthesized: boolean }>(`/api/admin/tts/assets/${key}/regenerate`, token, {
        method: 'POST',
      }),
    onSuccess: (res) => {
      setNotice(
        res.synthesized
          ? 'Kamronbek ovozi qayta yaratildi va keshlandi ✅'
          : 'TTS_API_KEY kiritilmagan — brauzerda Web Audio sintezi ishlamoqda'
      );
      void qc.invalidateQueries({ queryKey: ['admin-tts-assets'] });
    },
  });

  const handleUpload = (key: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await adminFetch(`/api/admin/tts/assets/${key}/upload`, token, {
          method: 'POST',
          body: JSON.stringify({
            fileName: file.name,
            base64Data: String(reader.result || ''),
          }),
        });
        setNotice(`${file.name} yuklandi ✅`);
        void qc.invalidateQueries({ queryKey: ['admin-tts-assets'] });
      } catch (e) {
        setNotice(e instanceof Error ? e.message : 'Yuklashda xato');
      }
    };
    reader.readAsDataURL(file);
  };

  const previewSound = async (key: string) => {
    soundManager.setAuthToken(token);
    if (data?.assets) {
      soundManager.setAssetConfigs(data.assets as never);
    }
    const played = await soundManager.playEventVoice(key as never, {
      sfxEnabled: true,
      sfxVolume: 1,
    });
    if (!played) {
      setNotice('Audio keshda topilmadi (TTS kalitini .env ga qo‘shing yoki .mp3 yuklang)');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-[#C8F53A]" />
            <span>Ovoz sozlamalari (Kamronbek TTS)</span>
          </h2>
          <p className="text-xs text-[#9CA3AF]">
            Hodisa iboralarini tahrirlash, qayta generatsiya qilish va maxsus .mp3/.wav yuklash
          </p>
        </div>
        <div className="px-3.5 py-2 rounded-xl bg-[#1E2029] border border-white/[0.06] text-xs font-mono-nums">
          Oylik TTS: <strong className="text-[#C8F53A]">{data?.usage.requestsCount || 0}</strong> so‘rov ·{' '}
          <strong className="text-[#38BDF8]">{data?.usage.cacheHits || 0}</strong> kesh
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-[#C8F53A]/15 text-[#C8F53A] text-xs font-bold">{notice}</div>
      )}

      <div className="space-y-3">
        {(data?.assets || []).map((a) => {
          const textVal = draftTexts[a.key] ?? a.text;
          return (
            <div
              key={a.key}
              className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center gap-3 justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-white">{a.label}</span>
                  <span className="text-[11px] font-mono-nums text-[#9CA3AF]">({a.key})</span>
                  {a.customAudioUrl && (
                    <span className="text-[10px] font-bold text-[#38BDF8]">Maxsus audio</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={textVal}
                    onChange={(e) => setDraftTexts((prev) => ({ ...prev, [a.key]: e.target.value }))}
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => updateMut.mutate({ key: a.key, text: textVal })}
                    className="px-3 rounded-xl bg-[#2A2B35] text-xs font-bold text-white hover:text-[#C8F53A] cursor-pointer"
                  >
                    Saqlash
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(a.volume * 100)}
                  onChange={(e) =>
                    updateMut.mutate({ key: a.key, volume: Number(e.target.value) / 100 })
                  }
                  aria-label={`${a.label} balandligi`}
                  className="w-20 accent-[#C8F53A]"
                />
                <button
                  type="button"
                  onClick={() => updateMut.mutate({ key: a.key, enabled: !a.enabled })}
                  className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    a.enabled ? 'bg-[#C8F53A] text-[#14151C]' : 'bg-[#2A2B35] text-[#9CA3AF]'
                  }`}
                >
                  {a.enabled ? 'Yoqilgan' : "O'chiq"}
                </button>
                <button
                  type="button"
                  onClick={() => previewSound(a.key)}
                  className="px-3 py-2 rounded-xl bg-[#2A2B35] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Tinglash</span>
                </button>
                <button
                  type="button"
                  onClick={() => regenMut.mutate(a.key)}
                  className="px-3 py-2 rounded-xl bg-[#2A2B35] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Yaratish</span>
                </button>
                <label className="px-3 py-2 rounded-xl bg-[#2A2B35] text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Yuklash</span>
                  <input
                    type="file"
                    accept="audio/mpeg,audio/wav,.mp3,.wav"
                    className="hidden"
                    onChange={(e) => handleUpload(a.key, e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {(data?.errors || []).length > 0 && (
        <div className="bg-[#1E2029] border border-rose-500/25 rounded-2xl p-4 space-y-2">
          <div className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            <span>TTS xatoliklar jurnali</span>
          </div>
          {data!.errors.slice(0, 6).map((err) => (
            <div key={err.id} className="text-[11px] text-[#9CA3AF]">
              [{err.eventKey}] {err.text} — {err.error}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------------- PAGE 8: TOPSHIRIQLAR VA TADBIRLAR ---------------- */
export const AdminChallengesEventsPage: React.FC<Props> = ({ token }) => {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-challenges-events'],
    queryFn: () =>
      adminFetch<{
        challenges: Array<{ id: string; title: string; target: number; xpReward: number }>;
        events: Array<{ id: string; name: string; description: string; xpMultiplier: number; active: boolean }>;
        settings: { winterModeOverride: boolean | null; winterBonusPct: number };
      }>('/api/admin/challenges-events', token),
  });

  const toggleEventMut = useMutation({
    mutationFn: (evt: { id: string; active: boolean }) =>
      adminFetch(`/api/admin/events/${evt.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ active: !evt.active }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-challenges-events'] }),
  });

  const updateWinterMut = useMutation({
    mutationFn: (payload: { winterModeOverride?: boolean | null; winterBonusPct?: number }) =>
      adminFetch('/api/admin/settings', token, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-challenges-events'] }),
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-white">Topshiriqlar va tadbirlar</h2>
        <p className="text-xs text-[#9CA3AF]">Kunlik topshiriqlar, 2x XP aksiyalari va Qishki rejim bonusi</p>
      </div>

      <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
        <div className="text-sm font-bold text-white flex items-center gap-2">
          <Snowflake className="w-4 h-4 text-[#38BDF8]" />
          <span>Qishki rejim va bonus foizi</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'Avtomatik (Dek–Fev)', value: null },
            { label: 'Majburiy yoqish ❄️', value: true },
            { label: "O'chirish", value: false },
          ].map((opt) => (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => updateWinterMut.mutate({ winterModeOverride: opt.value })}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                data?.settings.winterModeOverride === opt.value
                  ? 'bg-[#C8F53A] text-[#14151C]'
                  : 'bg-[#14151C] text-white border border-white/10'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-2 text-xs">
            <span className="text-[#9CA3AF]">Qishki bonus %:</span>
            {[10, 15, 25].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => updateWinterMut.mutate({ winterBonusPct: pct })}
                className={`px-3 py-1.5 rounded-lg font-mono-nums font-bold cursor-pointer ${
                  data?.settings.winterBonusPct === pct
                    ? 'bg-[#38BDF8] text-[#14151C]'
                    : 'bg-[#14151C] text-white'
                }`}
              >
                +{pct}%
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
          <div className="text-sm font-bold text-white">Kunlik topshiriqlar</div>
          {(data?.challenges || []).map((c) => (
            <div key={c.id} className="bg-[#14151C] p-3.5 rounded-xl border border-white/[0.04] flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">{c.title}</div>
                <div className="text-[11px] text-[#9CA3AF]">Maqsad: {c.target}</div>
              </div>
              <span className="text-xs font-mono-nums font-bold text-[#C8F53A]">+{c.xpReward} XP</span>
            </div>
          ))}
        </div>

        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
          <div className="text-sm font-bold text-white">2x XP tadbirlar</div>
          {(data?.events || []).map((ev) => (
            <div key={ev.id} className="bg-[#14151C] p-4 rounded-xl border border-white/[0.04] flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-white">{ev.name}</div>
                <div className="text-[11px] text-[#9CA3AF] mt-0.5">{ev.description}</div>
              </div>
              <button
                type="button"
                onClick={() => toggleEventMut.mutate(ev)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  ev.active ? 'bg-[#C8F53A] text-[#14151C]' : 'bg-[#2A2B35] text-white'
                }`}
              >
                {ev.active ? 'Faol (2x)' : 'Yoqish'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- PAGE 9: SOZLAMALAR VA AUDIT ---------------- */
export const AdminSettingsPage: React.FC<Props> = ({ token, adminRole }) => {
  const qc = useQueryClient();
  const [newAdmName, setNewAdmName] = useState('');
  const [newAdmUserId, setNewAdmUserId] = useState('');
  const [newAdmRole, setNewAdmRole] = useState<'admin' | 'moderator'>('admin');
  const [newAdmPass, setNewAdmPass] = useState('');
  const [testUid, setTestUid] = useState('100001');
  const [testMsg, setTestMsg] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () =>
      adminFetch<{
        settings: {
          maintenanceMode: boolean;
          dailyBonusMultiplier: number;
          winterBonusPct: number;
        };
        admins: Array<{ id: string; name: string; role: string; telegramId?: string; createdAt: string }>;
        auditLogs: Array<{ id: string; actorName: string; action: string; detail: string; createdAt: string }>;
      }>('/api/admin/settings', token),
  });

  const botStatusQuery = useQuery({
    queryKey: ['admin-bot-status'],
    queryFn: () =>
      adminFetch<{
        configured: boolean;
        pollingActive: boolean;
        username: string | null;
        adminTelegramIdsCount: number;
        appUrl: string;
        commands: string[];
      }>('/api/admin/bot/status', token),
  });

  const updateMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      adminFetch('/api/admin/settings', token, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-settings'] }),
  });

  const addAdminMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/admins', token, {
        method: 'POST',
        body: JSON.stringify({
          name: newAdmName,
          role: newAdmRole,
          telegramId: newAdmUserId.trim() || undefined,
          passcode: newAdmPass.length >= 8 ? newAdmPass : undefined,
        }),
      }),
    onSuccess: () => {
      setNewAdmName('');
      setNewAdmUserId('');
      setNewAdmPass('');
      void qc.invalidateQueries({ queryKey: ['admin-settings'] });
    },
  });

  const botTestMut = useMutation({
    mutationFn: () =>
      adminFetch<{ ok: boolean; simulated?: boolean; error?: string }>('/api/admin/bot/test', token, {
        method: 'POST',
        body: JSON.stringify({ targetUserId: testUid.trim(), text: 'LingoUZ Bot tekshiruv xabari ✅' }),
      }),
    onSuccess: (res) => {
      setTestMsg(
        res.simulated
          ? 'BOT_TOKEN kiritilmagan — lokal simulyatsiyada muvaffaqiyatli tekshirildi ✅'
          : res.ok
          ? 'Bot xabari Telegram orqali yuborildi ✅'
          : `Xato: ${res.error || 'yuborilmadi'}`
      );
      void qc.invalidateQueries({ queryKey: ['admin-settings'] });
    },
  });

  const botStatus = botStatusQuery.data;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-white">Tizim sozlamalari, Bot va Audit log</h2>
        <p className="text-xs text-[#9CA3AF]">Texnik rejim, User ID adminlar boshqaruvi (RBAC), Telegram bot holati va xavfsizlik jurnali</p>
      </div>

      <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold text-white">Texnik xizmat rejimi (Maintenance Mode)</div>
          <div className="text-xs text-[#9CA3AF]">Yoqilganda ilovada texnik ishlar haqida ogohlantirish chiqadi</div>
        </div>
        <button
          type="button"
          onClick={() => updateMut.mutate({ maintenanceMode: !data?.settings.maintenanceMode })}
          className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            data?.settings.maintenanceMode ? 'bg-rose-500 text-white' : 'bg-[#2A2B35] text-white'
          }`}
        >
          {data?.settings.maintenanceMode ? 'Yoqilgan (O‘chirish)' : 'O‘chirilgan (Yoqish)'}
        </button>
      </div>

      {/* Telegram Bot Status & Test Card */}
      <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-white">Telegram Bot holati va buyruqlar</div>
            <div className="text-xs text-[#9CA3AF] mt-0.5">
              {botStatus?.configured
                ? `Faol (@${botStatus.username || 'bot'}) · ${botStatus.pollingActive ? 'Polling ishlayapti' : 'Webhook tayyor'}`
                : 'BOT_TOKEN .env da kiritilsa jonli ulanadi (hozir lokal sinov rejimi faol)'}
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              botStatus?.configured
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {botStatus?.configured ? 'Bot ulandi ✅' : 'Lokal rejim'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-nums text-[#9CA3AF]">
          {(botStatus?.commands || ['/start', '/kurslar', '/top', '/statistika', '/kunlik', '/id', '/admin', '/yordam']).map(
            (cmd) => (
              <span key={cmd} className="px-2.5 py-1 rounded-lg bg-[#14151C] border border-white/[0.05] text-white/85">
                {cmd}
              </span>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            value={testUid}
            onChange={(e) => setTestUid(e.target.value)}
            placeholder="Telegram User ID"
            className="min-h-[38px] px-3 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white font-mono-nums"
          />
          <button
            type="button"
            disabled={!testUid.trim() || botTestMut.isPending}
            onClick={() => botTestMut.mutate()}
            className="min-h-[38px] px-4 rounded-xl bg-[#C8F53A] text-[#14151C] text-xs font-extrabold cursor-pointer disabled:opacity-40"
          >
            {botTestMut.isPending ? 'Yuborilmoqda...' : 'Sinov xabarini yuborish'}
          </button>
          {testMsg && <span className="text-xs text-[#C8F53A] font-semibold">{testMsg}</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
          <div className="text-sm font-bold text-white">Adminlar (RBAC & User ID)</div>
          {(data?.admins || []).map((a) => (
            <div key={a.id} className="bg-[#14151C] px-3.5 py-2.5 rounded-xl border border-white/[0.04] flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-white">{a.name}</span>
                {a.telegramId && (
                  <span className="text-[#9CA3AF] font-mono-nums ml-2">ID: {a.telegramId}</span>
                )}
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#2A2B35] text-[#C8F53A] font-bold">{a.role}</span>
            </div>
          ))}

          {adminRole === 'owner' && (
            <div className="pt-3 border-t border-white/[0.06] space-y-2">
              <div className="text-xs font-bold text-[#9CA3AF]">User ID yoki parol bilan yangi admin qo‘shish</div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={newAdmName}
                  onChange={(e) => setNewAdmName(e.target.value)}
                  placeholder="Ismi"
                  className="px-2.5 py-2 rounded-lg bg-[#14151C] border border-white/10 text-xs text-white"
                />
                <input
                  value={newAdmUserId}
                  onChange={(e) => setNewAdmUserId(e.target.value)}
                  placeholder="User ID (masalan: 100001)"
                  className="px-2.5 py-2 rounded-lg bg-[#14151C] border border-white/10 text-xs text-white font-mono-nums"
                />
                <select
                  aria-label="Rol"
                  value={newAdmRole}
                  onChange={(e) => setNewAdmRole(e.target.value as 'admin' | 'moderator')}
                  className="px-2.5 py-2 rounded-lg bg-[#14151C] border border-white/10 text-xs text-white"
                >
                  <option value="admin">Admin</option>
                  <option value="moderator">Moderator</option>
                </select>
                <input
                  type="password"
                  value={newAdmPass}
                  onChange={(e) => setNewAdmPass(e.target.value)}
                  placeholder="Parol (ixtiyoriy, 8+)"
                  className="px-2.5 py-2 rounded-lg bg-[#14151C] border border-white/10 text-xs text-white"
                />
              </div>
              <button
                type="button"
                disabled={!newAdmName.trim() || (!newAdmUserId.trim() && newAdmPass.length < 8)}
                onClick={() => addAdminMut.mutate()}
                className="px-4 py-2 rounded-xl bg-[#C8F53A] text-[#14151C] text-xs font-extrabold disabled:opacity-40 cursor-pointer"
              >
                Admin qo‘shish
              </button>
            </div>
          )}
        </div>

        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
          <div className="text-sm font-bold text-white">Audit log (So‘nggi amallar)</div>
          <div className="space-y-2 max-h-[300px] overflow-y-auto no-scrollbar">
            {(data?.auditLogs || []).map((log) => (
              <div key={log.id} className="bg-[#14151C] p-3 rounded-xl border border-white/[0.04] text-xs space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#C8F53A]">{log.action}</span>
                  <span className="text-[10px] text-[#9CA3AF] font-mono-nums">
                    {log.createdAt.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
                <div className="text-white">{log.actorName}: {log.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
