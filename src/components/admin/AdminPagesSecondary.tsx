import React, { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  ImagePlus,
  Megaphone,
  Music,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Snowflake,
  Terminal,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { soundManager } from '../../lib/soundManager';
import { Emoji } from '../Emoji';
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
  const [wordImageUrl, setWordImageUrl] = useState('');
  const [importJson, setImportJson] = useState('');
  const [msg, setMsg] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-words', q],
    queryFn: () =>
      adminFetch<{
        words: Array<{ id: string; en: string; uz: string; level: string; category: string; imageUrl?: string; status: string }>;
        sentences: Array<{ id: string; en: string; uz: string; level: string; status: string }>;
      }>(`/api/admin/words?q=${encodeURIComponent(q)}`, token),
  });

  const handleUploadWordImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await adminFetch<{ url: string }>('/api/admin/upload/image', token, {
          method: 'POST',
          body: JSON.stringify({
            folder: 'images',
            fileName: file.name,
            base64Data: String(reader.result || ''),
          }),
        });
        setWordImageUrl(res.url);
        setMsg("So'z rasmi yuklandi ✅");
      } catch (e) {
        setMsg(e instanceof Error ? e.message : 'Rasm yuklanmadi');
      }
    };
    reader.readAsDataURL(file);
  };

  const addWordMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/words', token, {
        method: 'POST',
        body: JSON.stringify({
          en,
          uz,
          level,
          category,
          imageUrl: wordImageUrl || undefined,
          status: 'published',
        }),
      }),
    onSuccess: () => {
      setEn('');
      setUz('');
      setWordImageUrl('');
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
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!en.trim() || !uz.trim()}
              onClick={() => addWordMut.mutate()}
              className="px-4 py-2 rounded-xl bg-[#C8F53A] text-[#14151C] text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Qo‘shish</span>
            </button>
            <label className="px-3.5 py-2 rounded-xl bg-[#2A2B35] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#353744]">
              <ImagePlus className="w-4 h-4 text-[#C8F53A]" />
              <span>{wordImageUrl ? 'Rasm biriktirildi ✓' : 'Rasm biriktirish'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleUploadWordImage(e.target.files?.[0])}
              />
            </label>
            {wordImageUrl && (
              <img
                src={wordImageUrl}
                alt="So'z rasmi"
                className="w-9 h-9 rounded-lg object-cover border border-white/15"
              />
            )}
          </div>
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
                <td className="p-3 font-bold text-white">
                  <div className="flex items-center gap-2">
                    {w.imageUrl && (
                      <img src={w.imageUrl} alt={w.en} className="w-7 h-7 rounded-lg object-cover shrink-0" />
                    )}
                    <span>{w.en}</span>
                  </div>
                </td>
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
  const [imageUrl, setImageUrl] = useState('');
  const [segment, setSegment] = useState<'all' | 'active7d' | 'inactive' | 'top50' | 'winter'>('all');

  const { data } = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: () =>
      adminFetch<{
        announcements: Array<{
          id: string;
          title: string;
          body: string;
          imageUrl?: string;
          segment: string;
          status: string;
          sentCount: number;
          failedCount: number;
          createdAt: string;
        }>;
      }>('/api/admin/announcements', token),
  });

  const handleUploadImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await adminFetch<{ url: string }>('/api/admin/upload/image', token, {
          method: 'POST',
          body: JSON.stringify({
            folder: 'images',
            fileName: file.name,
            base64Data: String(reader.result || ''),
          }),
        });
        setImageUrl(res.url);
      } catch {
        // ignore
      }
    };
    reader.readAsDataURL(file);
  };

  const sendMut = useMutation({
    mutationFn: () =>
      adminFetch('/api/admin/announcements', token, {
        method: 'POST',
        body: JSON.stringify({ title, body, imageUrl: imageUrl || undefined, segment, sendNow: true }),
      }),
    onSuccess: () => {
      setTitle('');
      setBody('');
      setImageUrl('');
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
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Auditoriya segmenti"
              value={segment}
              onChange={(e) => setSegment(e.target.value as 'all')}
              className="flex-1 min-w-[160px] px-3.5 py-2.5 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
            >
              <option value="all">Barcha foydalanuvchilar</option>
              <option value="active7d">So‘nggi 7 kunda faollar</option>
              <option value="inactive">Nofaol foydalanuvchilar</option>
              <option value="top50">Top 50 reyting</option>
              <option value="winter">Qishki mavsum ishtirokchilari</option>
            </select>
            <label className="px-3.5 py-2.5 rounded-xl bg-[#2A2B35] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <ImagePlus className="w-4 h-4 text-[#C8F53A]" />
              <span>{imageUrl ? 'Rasm yuklandi ✓' : "Rasm qo'shish"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleUploadImage(e.target.files?.[0])}
              />
            </label>
          </div>
          {imageUrl && (
            <img src={imageUrl} alt="E'lon rasmi" className="w-full max-h-36 object-cover rounded-xl border border-white/10" />
          )}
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
              <div key={a.id} className="bg-[#14151C] p-3.5 rounded-xl border border-white/[0.04] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{a.title}</span>
                  <span className="text-[11px] font-mono-nums text-[#C8F53A]">
                    {a.sentCount} ta yuborildi
                  </span>
                </div>
                {a.imageUrl && (
                  <img src={a.imageUrl} alt={a.title} className="w-full max-h-28 object-cover rounded-lg" />
                )}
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

/* ---------------- PAGE 9: MUSIQA BOSHQARUVI (ADMIN UPLOAD) ---------------- */
const TRACK_EMOJIS = ['🎵', '🎶', '❄️', '🌙', '🎄', '✨'] as const;

export const AdminMusicPage: React.FC<Props> = ({ token }) => {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('Sokin dars fon musiqasi');
  const [emoji, setEmoji] = useState<string>('🎵');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [selectedAudio, setSelectedAudio] = useState<{ fileName: string; base64Data: string } | null>(null);
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const { data } = useQuery({
    queryKey: ['admin-music'],
    queryFn: () =>
      adminFetch<{
        tracks: Array<{
          id: string;
          title: string;
          subtitle: string;
          emoji: string;
          coverImageUrl?: string;
          url: string;
          sizeBytes: number;
          enabled: boolean;
          createdAt: string;
        }>;
      }>('/api/admin/music', token),
  });

  const handleCoverUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await adminFetch<{ url: string }>('/api/admin/upload/image', token, {
          method: 'POST',
          body: JSON.stringify({
            folder: 'images',
            fileName: file.name,
            base64Data: String(reader.result || ''),
          }),
        });
        setCoverImageUrl(res.url);
        setNotice('Muqova rasmi yuklandi ✅');
      } catch (e) {
        setNotice(e instanceof Error ? e.message : 'Muqova yuklanmadi');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAudioPick = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 10_500_000) {
      setNotice('Audio hajmi 10 MB dan oshmasligi kerak');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedAudio({
        fileName: file.name,
        base64Data: String(reader.result || ''),
      });
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '));
      }
      setNotice(`Audio tanlandi: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAudio || !title.trim()) return;
    setUploading(true);
    setNotice('');
    try {
      await adminFetch('/api/admin/music/upload', token, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          subtitle: subtitle.trim() || "Admin qo'shgan fon musiqasi",
          emoji,
          coverImageUrl: coverImageUrl || undefined,
          fileName: selectedAudio.fileName,
          base64Data: selectedAudio.base64Data,
        }),
      });
      setTitle('');
      setCoverImageUrl('');
      setSelectedAudio(null);
      setNotice('Yangi musiqa pleyerga qo‘shildi ✅');
      void qc.invalidateQueries({ queryKey: ['admin-music'] });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Musiqa yuklashda xatolik');
    } finally {
      setUploading(false);
    }
  };

  const toggleMut = useMutation({
    mutationFn: (t: { id: string; enabled: boolean }) =>
      adminFetch(`/api/admin/music/${t.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ enabled: !t.enabled }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-music'] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/api/admin/music/${id}`, token, { method: 'DELETE' }),
    onSuccess: () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        setPlayingTrackId(null);
      }
      void qc.invalidateQueries({ queryKey: ['admin-music'] });
    },
  });

  const togglePreview = (track: { id: string; url: string }) => {
    if (playingTrackId === track.id && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPlayingTrackId(null);
      return;
    }
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    const audio = new Audio(track.url);
    previewAudioRef.current = audio;
    audio.onended = () => setPlayingTrackId(null);
    audio.play().catch(() => {});
    setPlayingTrackId(track.id);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <Music className="w-5 h-5 text-[#C8F53A]" />
          <span>Musiqa boshqaruvi (Pleyer uchun)</span>
        </h2>
        <p className="text-xs text-[#9CA3AF]">
          Ilova fon musiqasiga MP3/WAV/OGG qo‘shish, muqova rasmi biriktirish va pleyerni boshqarish
        </p>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-[#C8F53A]/15 text-[#C8F53A] text-xs font-bold">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleUploadTrack}
          className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3.5"
        >
          <div className="text-sm font-bold text-white">Yangi musiqa qo‘shish</div>
          <div className="space-y-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Musiqa nomi (masalan: Tungi Lo-Fi)"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
            />
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Qisqa tavsif..."
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs text-[#9CA3AF]">Apple ikonka tanlash</span>
            <div className="flex flex-wrap gap-2">
              {TRACK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition ${
                    emoji === em
                      ? 'bg-[#C8F53A]/20 border border-[#C8F53A]'
                      : 'bg-[#14151C] border border-white/10'
                  }`}
                >
                  <Emoji symbol={em} className="text-lg" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[#2A2B35] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-[#353744]">
              <Upload className="w-4 h-4 text-[#C8F53A]" />
              <span className="truncate">
                {selectedAudio ? selectedAudio.fileName : 'Audio tanlash (.mp3/.wav)'}
              </span>
              <input
                type="file"
                accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a"
                className="hidden"
                onChange={(e) => handleAudioPick(e.target.files?.[0])}
              />
            </label>

            <label className="min-h-[42px] px-3.5 rounded-xl bg-[#2A2B35] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-[#353744]">
              <ImagePlus className="w-4 h-4 text-[#38BDF8]" />
              <span>{coverImageUrl ? 'Muqova ✓' : 'Muqova rasm'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleCoverUpload(e.target.files?.[0])}
              />
            </label>
          </div>

          {coverImageUrl && (
            <div className="flex items-center gap-3 bg-[#14151C] p-2.5 rounded-xl border border-white/10">
              <img src={coverImageUrl} alt="Muqova" className="w-11 h-11 rounded-xl object-cover" />
              <span className="text-xs text-[#9CA3AF]">Muqova rasmi tayyor</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!selectedAudio || !title.trim() || uploading}
            className="w-full min-h-[44px] rounded-xl bg-[#C8F53A] text-[#14151C] text-xs font-extrabold disabled:opacity-40 cursor-pointer"
          >
            {uploading ? 'Yuklanmoqda...' : 'Pleyerga qo‘shish'}
          </button>
        </form>

        <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white">
              Yuklangan treklari ({data?.tracks.length || 0})
            </span>
            <span className="text-[11px] text-[#9CA3AF]">+ 3 ta o‘rnatilgan qishki trek</span>
          </div>

          {(data?.tracks || []).length === 0 ? (
            <div className="py-10 text-center text-xs text-[#9CA3AF]">
              Hozircha qo‘shimcha MP3/WAV yuklanmagan. Chap tomondan yangi musiqa yuklashingiz mumkin.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto no-scrollbar">
              {(data?.tracks || []).map((t) => (
                <div
                  key={t.id}
                  className="bg-[#14151C] p-3.5 rounded-xl border border-white/[0.05] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {t.coverImageUrl ? (
                      <img
                        src={t.coverImageUrl}
                        alt={t.title}
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#2A2B35] flex items-center justify-center shrink-0">
                        <Emoji symbol={t.emoji || '🎵'} className="text-xl" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{t.title}</div>
                      <div className="text-[11px] text-[#9CA3AF] truncate">
                        {t.subtitle} · {(t.sizeBytes / 1024).toFixed(0)} KB
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePreview(t)}
                      aria-label={`${t.title} tinglash`}
                      className="w-9 h-9 rounded-lg bg-[#2A2B35] text-white flex items-center justify-center hover:text-[#C8F53A] cursor-pointer"
                    >
                      {playingTrackId === t.id ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleMut.mutate(t)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        t.enabled
                          ? 'bg-[#C8F53A]/15 text-[#C8F53A]'
                          : 'bg-[#2A2B35] text-[#9CA3AF]'
                      }`}
                    >
                      {t.enabled ? 'Faol' : "O'chiq"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMut.mutate(t.id)}
                      aria-label={`${t.title} o'chirish`}
                      className="w-9 h-9 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center hover:bg-rose-500/25 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- SAFE TELEGRAM PREVIEW RENDERER ---------------- */
function renderTelegramPreviewLine(line: string, lineIdx: number) {
  const parts = line.split(/(<b>.*?<\/b>|<code>.*?<\/code>)/g);
  return (
    <div key={lineIdx} className="min-h-[1em]">
      {parts.map((part, idx) => {
        if (part.startsWith('<b>') && part.endsWith('</b>')) {
          return (
            <strong key={idx} className="font-extrabold text-white">
              {part.slice(3, -4)}
            </strong>
          );
        }
        if (part.startsWith('<code>') && part.endsWith('</code>')) {
          return (
            <code key={idx} className="px-1.5 py-0.5 rounded bg-white/10 text-[#C8F53A] font-mono-nums">
              {part.slice(6, -7)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </div>
  );
}

/* ---------------- PAGE 10: SOZLAMALAR, BOT VA AUDIT ---------------- */
export const AdminSettingsPage: React.FC<Props> = ({ token, adminRole }) => {
  const qc = useQueryClient();
  const [newAdmName, setNewAdmName] = useState('');
  const [newAdmUserId, setNewAdmUserId] = useState('');
  const [newAdmRole, setNewAdmRole] = useState<'admin' | 'moderator'>('admin');
  const [newAdmPass, setNewAdmPass] = useState('');
  const [botTokenInput, setBotTokenInput] = useState('');
  const [botNotice, setBotNotice] = useState('');
  const [testUid, setTestUid] = useState('100001');
  const [testMsg, setTestMsg] = useState('');
  const [simResult, setSimResult] = useState<{
    command: string;
    html: string;
    buttons: Array<{ label: string; type: string; target: string }>;
  } | null>(null);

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
        source: 'env' | 'runtime' | 'none';
        maskedToken: string;
        pollingActive: boolean;
        username: string | null;
        adminTelegramIdsCount: number;
        appUrl: string;
        lastError: string | null;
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

  const connectBotMut = useMutation({
    mutationFn: (payload: { action: 'connect' | 'disconnect'; token?: string }) =>
      adminFetch<{ ok: boolean; username?: string | null }>('/api/admin/bot/token', token, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res, vars) => {
      setBotTokenInput('');
      setBotNotice(
        vars.action === 'disconnect'
          ? 'Bot token uzildi'
          : `Bot jonli ishga tushdi: @${res.username || 'lingouz_bot'} ✅`
      );
      void qc.invalidateQueries({ queryKey: ['admin-bot-status'] });
      void qc.invalidateQueries({ queryKey: ['admin-settings'] });
    },
    onError: (err) => {
      setBotNotice(err instanceof Error ? err.message : 'Botni ulashda xatolik');
    },
  });

  const simulateMut = useMutation({
    mutationFn: (command: string) =>
      adminFetch<{
        command: string;
        html: string;
        buttons: Array<{ label: string; type: string; target: string }>;
      }>('/api/admin/bot/simulate', token, {
        method: 'POST',
        body: JSON.stringify({ command, userId: testUid.trim() || '100001' }),
      }),
    onSuccess: (res) => setSimResult(res),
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
          ? 'Bot simulyator rejimida muvaffaqiyatli tekshirildi ✅'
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
        <p className="text-xs text-[#9CA3AF]">Texnik rejim, Telegram botni jonli yoqish/sinash, User ID adminlar (RBAC) va jurnal</p>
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

      {/* Telegram Bot Management & Interactive Simulator */}
      <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Telegram Bot boshqaruvi va Jonli Sinov</div>
              <div className="text-xs text-[#9CA3AF] mt-0.5">
                {botStatus?.configured
                  ? `Jonli ulangan: @${botStatus.username || 'bot'} (${botStatus.maskedToken}) · ${botStatus.pollingActive ? 'Polling faol' : 'Webhook tayyor'}`
                  : 'BotFather tokenini kiritib jonli ulang yoki pastdagi buyruqlarni hoziroq sinab ko‘ring'}
              </div>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              botStatus?.configured
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-sky-500/20 text-sky-300'
            }`}
          >
            {botStatus?.configured ? 'Bot jonli ✅' : 'Demo Simulyator faol'}
          </span>
        </div>

        {adminRole === 'owner' && (
          <div className="bg-[#14151C] p-3.5 rounded-xl border border-white/[0.05] space-y-2.5">
            <div className="text-xs font-bold text-white">BotFather Token ulash (faqat serverda xavfsiz saqlanadi)</div>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                value={botTokenInput}
                onChange={(e) => setBotTokenInput(e.target.value)}
                placeholder="123456789:AAH..."
                className="flex-1 min-w-[220px] min-h-[40px] px-3 rounded-xl bg-[#1E2029] border border-white/10 text-xs text-white font-mono-nums"
              />
              <button
                type="button"
                disabled={!botTokenInput.trim() || connectBotMut.isPending}
                onClick={() => connectBotMut.mutate({ action: 'connect', token: botTokenInput.trim() })}
                className="min-h-[40px] px-4 rounded-xl bg-[#C8F53A] text-[#14151C] text-xs font-extrabold disabled:opacity-40 cursor-pointer"
              >
                {connectBotMut.isPending ? 'Ulanmoqda...' : 'Botni yoqish'}
              </button>
              {botStatus?.configured && botStatus.source === 'runtime' && (
                <button
                  type="button"
                  onClick={() => connectBotMut.mutate({ action: 'disconnect' })}
                  className="min-h-[40px] px-3.5 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-bold cursor-pointer"
                >
                  Uzish
                </button>
              )}
            </div>
            {botNotice && <div className="text-xs font-semibold text-[#C8F53A]">{botNotice}</div>}
          </div>
        )}

        {/* Interactive command simulator */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-[#9CA3AF] flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-[#C8F53A]" />
            <span>Bot buyruqlarini sinab ko‘rish (bosing):</span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-nums">
            {(botStatus?.commands || ['/start', '/kurslar', '/top', '/statistika', '/kunlik', '/id', '/admin', '/yordam']).map(
              (cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => simulateMut.mutate(cmd)}
                  className={`px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                    simResult?.command === cmd
                      ? 'bg-[#C8F53A] text-[#14151C] border-[#C8F53A] font-extrabold'
                      : 'bg-[#14151C] border-white/10 text-white/85 hover:border-[#C8F53A]/50'
                  }`}
                >
                  {cmd}
                </button>
              )
            )}
          </div>

          {simResult && (
            <div className="bg-[#14151C] rounded-2xl p-4 border border-[#38BDF8]/25 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[#38BDF8] font-bold">
                <span>Bot javobi ({simResult.command})</span>
                <span className="font-mono-nums text-[#9CA3AF]">ID: {testUid || '100001'}</span>
              </div>
              <div className="text-xs text-white/90 leading-relaxed space-y-0.5">
                {simResult.html.split('\n').map((line, i) => renderTelegramPreviewLine(line, i))}
              </div>
              {simResult.buttons.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {simResult.buttons.map((b, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1.5 rounded-lg bg-[#2A2B35] border border-white/10 text-[11px] font-semibold text-white"
                    >
                      {b.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/[0.06]">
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
