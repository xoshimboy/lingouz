import React, { useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  Snowflake,
  Music,
  ShieldCheck,
  Copy,
  Check,
  Camera,
} from 'lucide-react';
import { PRESET_AVATARS } from '../../data/mock';
import { useLingoStore } from '../../store/useLingoStore';
import { Avatar } from '../Avatar';
import { BottomSheet } from '../BottomSheet';
import { Emoji } from '../Emoji';

interface ProfileSettingsSheetProps {
  open: boolean;
  onClose: () => void;
  onOpenAdmin?: () => void;
}

const GOAL_OPTIONS: Array<10 | 20 | 30 | 45> = [10, 20, 30, 45];

export const ProfileSettingsSheet: React.FC<ProfileSettingsSheetProps> = ({
  open,
  onClose,
  onOpenAdmin,
}) => {
  const user = useLingoStore((s) => s.user);
  const stats = useLingoStore((s) => s.stats);
  const memoryStats = useLingoStore((s) => s.memoryStats);
  const winterMode = useLingoStore((s) => s.winterMode);
  const musicEnabled = useLingoStore((s) => s.musicEnabled);
  const musicVolume = useLingoStore((s) => s.musicVolume);
  const sfxEnabled = useLingoStore((s) => s.sfxEnabled);
  const sfxVolume = useLingoStore((s) => s.sfxVolume);

  const setDailyGoalMinutes = useLingoStore((s) => s.setDailyGoalMinutes);
  const setWinterMode = useLingoStore((s) => s.setWinterMode);
  const setMusicEnabled = useLingoStore((s) => s.setMusicEnabled);
  const setMusicVolume = useLingoStore((s) => s.setMusicVolume);
  const setSfxEnabled = useLingoStore((s) => s.setSfxEnabled);
  const setSfxVolume = useLingoStore((s) => s.setSfxVolume);
  const updateUserName = useLingoStore((s) => s.updateUserName);
  const updateUserAvatar = useLingoStore((s) => s.updateUserAvatar);
  const token = useLingoStore((s) => s.serverMeta.token);
  const resetStats = useLingoStore((s) => s.resetStats);

  const [nameInput, setNameInput] = useState(user.name);
  useEffect(() => {
    setNameInput(user.name);
  }, [user.name, open]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarStatus, setAvatarStatus] = useState('');

  const displayUid = user.telegramId || user.id || '100001';

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const nextName = nameInput.trim();
    if (!nextName) return;
    updateUserName(nextName);
    if (token) {
      void fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: nextName }),
      }).catch(() => {});
    }
  };

  const handleSelectPresetAvatar = async (url: string) => {
    setAvatarStatus('');
    updateUserAvatar(url);
    if (!token) return;
    setAvatarBusy(true);
    try {
      const res = await fetch('/api/auth/avatar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ presetUrl: url }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.avatar) updateUserAvatar(data.avatar);
      }
    } catch {
      // keep optimistic portrait
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleUploadAvatar = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2_500_000) {
      setAvatarStatus('Rasm hajmi 2.5 MB dan oshmasligi kerak');
      return;
    }
    setAvatarStatus('');
    setAvatarBusy(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!token) {
        updateUserAvatar(dataUrl);
        setAvatarStatus('Profil rasmi yangilandi');
        setAvatarBusy(false);
        return;
      }
      try {
        const res = await fetch('/api/auth/avatar', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ fileName: file.name, base64Data: dataUrl }),
        });
        const data = await res.json();
        if (!res.ok) {
          setAvatarStatus(data?.error || 'Rasm yuklanmadi');
        } else if (data?.avatar) {
          updateUserAvatar(data.avatar);
          setAvatarStatus('Profil rasmi saqlandi');
        }
      } catch {
        setAvatarStatus('Serverga yuklashda xatolik');
      } finally {
        setAvatarBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    resetStats();
    setConfirmReset(false);
  };

  const referralCode = `ref_${user.telegramId || user.id || 'aziz'}`;
  const referralLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?start=${referralCode}`
      : `/?start=${referralCode}`;

  const handleCopyReferral = () => {
    navigator.clipboard?.writeText(referralLink).catch(() => {});
    setCopiedRef(true);
    window.setTimeout(() => setCopiedRef(false), 1800);
  };

  const handleCopyUid = () => {
    navigator.clipboard?.writeText(String(displayUid)).catch(() => {});
    setCopiedUid(true);
    window.setTimeout(() => setCopiedUid(false), 1800);
  };

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        setConfirmReset(false);
        onClose();
      }}
      title="Profil va sozlamalar"
      subtitle={`${user.level} daraja · ${user.xp} XP · ${user.coins} tanga`}
    >
      <div className="space-y-5">
        <div className="bg-[#14151C] p-4 rounded-2xl border border-white/[0.05] space-y-3">
          <div className="flex items-center gap-4">
            <Avatar src={user.avatar} name={user.name} sizeClass="w-16 h-16" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-extrabold text-white truncate">{user.name}</h3>
                {user.isAdmin && (
                  <span className="px-2 py-0.5 rounded-full bg-[#C8F53A]/15 text-[#C8F53A] text-[10px] font-bold">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-[#9CA3AF] mt-0.5 flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <Emoji symbol="🔥" /> {user.streak} kun
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Emoji symbol="💎" /> {user.coins}
                </span>
                <span>·</span>
                <span>{stats.wordsMastered} so‘z</span>
              </p>
              <p className="text-[11px] text-white/80 mt-1 flex items-center gap-2 font-mono-nums">
                <span>🧠 Xotira: <strong>{memoryStats.memoryScore}/1000</strong></span>
                <span>·</span>
                <span>🔥 Seriya: <strong>{memoryStats.streak} kun</strong></span>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs">
            <span className="text-[#9CA3AF] font-mono-nums truncate">
              User ID: <strong className="text-white">{displayUid}</strong>
            </span>
            <button
              type="button"
              onClick={handleCopyUid}
              className="px-2.5 py-1 rounded-lg bg-[#2A2B35] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
            >
              {copiedUid ? <Check className="w-3 h-3 text-[#C8F53A]" /> : <Copy className="w-3 h-3" />}
              <span>{copiedUid ? 'Nusxalandi' : 'ID nusxa'}</span>
            </button>
          </div>

          {/* Profil rasmini tanlash yoki yuklash */}
          <div className="pt-2 border-t border-white/[0.06] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#9CA3AF]">Profil rasmi</span>
              <label className="px-3 py-1.5 rounded-xl bg-[#2A2B35] hover:bg-[#353744] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition">
                <Camera className="w-3.5 h-3.5 text-[#C8F53A]" />
                <span>{avatarBusy ? 'Yuklanmoqda...' : 'Rasm yuklash'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleUploadAvatar(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className="flex items-center gap-2.5">
              {PRESET_AVATARS.map((preset) => {
                const selected = user.avatar === preset.url;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPresetAvatar(preset.url)}
                    aria-label={`${preset.label} rasmini tanlash`}
                    className={`relative rounded-full p-0.5 transition cursor-pointer ${
                      selected
                        ? 'ring-2 ring-[#C8F53A] scale-105'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <Avatar src={preset.url} name={preset.label} sizeClass="w-11 h-11" />
                  </button>
                );
              })}
            </div>
            {avatarStatus && (
              <div className="text-[11px] font-semibold text-[#C8F53A]">{avatarStatus}</div>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveName} className="space-y-2">
          <label htmlFor="profile-name-input" className="block text-xs font-semibold text-[#9CA3AF]">
            Ismingiz
          </label>
          <div className="flex gap-2">
            <input
              id="profile-name-input"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={24}
              className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[#14151C] border border-white/10 text-sm text-white focus:outline-none focus:border-[#C8F53A]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-2xl bg-[#C8F53A] text-[#14151C] font-bold text-sm active:scale-[0.96] transition cursor-pointer"
            >
              Saqlash
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[#9CA3AF]">
            Kunlik maqsad (daqiqa)
          </span>
          <div className="grid grid-cols-4 gap-2">
            {GOAL_OPTIONS.map((mins) => {
              const active = user.dailyGoalMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyGoalMinutes(mins)}
                  className={`min-h-[44px] rounded-2xl text-sm font-bold font-mono-nums transition active:scale-[0.96] cursor-pointer ${
                    active
                      ? 'bg-[#C8F53A] text-[#14151C]'
                      : 'bg-[#14151C] text-white/80 border border-white/[0.06] hover:border-white/20'
                  }`}
                >
                  {mins} daq
                </button>
              );
            })}
          </div>
        </div>

        {/* Winter Mode Toggle */}
        <div className="flex items-center justify-between bg-[#14151C] p-4 rounded-2xl border border-white/[0.05]">
          <div className="flex items-center gap-3">
            <Snowflake className={`w-5 h-5 ${winterMode ? 'text-[#38BDF8]' : 'text-[#9CA3AF]'}`} />
            <div>
              <div className="text-sm font-bold text-white">Qishki rejim ❄️</div>
              <div className="text-xs text-[#9CA3AF]">
                {winterMode ? 'Yoqilgan (+10% XP qishki bonus)' : 'O‘chirilgan'}
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={winterMode}
            aria-label="Qishki rejim"
            onClick={() => setWinterMode(!winterMode)}
            className={`min-h-[42px] px-4 rounded-full text-xs font-bold transition cursor-pointer ${
              winterMode ? 'bg-[#C8F53A] text-[#14151C]' : 'bg-[#2A2B35] text-white'
            }`}
          >
            {winterMode ? "O'chirish" : 'Yoqish'}
          </button>
        </div>

        {/* Music Toggle & Volume */}
        <div className="bg-[#14151C] p-4 rounded-2xl border border-white/[0.05] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Music className={`w-5 h-5 ${musicEnabled ? 'text-[#C8F53A]' : 'text-[#9CA3AF]'}`} />
              <div>
                <div className="text-sm font-bold text-white">Musiqa 🎵</div>
                <div className="text-xs text-[#9CA3AF]">
                  {musicEnabled ? 'Sokin fon musiqasi yoqilgan' : 'O‘chirilgan'}
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={musicEnabled}
              aria-label="Musiqa"
              onClick={() => setMusicEnabled(!musicEnabled)}
              className={`min-h-[42px] px-4 rounded-full text-xs font-bold transition cursor-pointer ${
                musicEnabled ? 'bg-[#C8F53A] text-[#14151C]' : 'bg-[#2A2B35] text-white'
              }`}
            >
              {musicEnabled ? "O'chirish" : 'Yoqish'}
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(musicVolume * 100)}
            onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
            aria-label="Musiqa ovoz balandligi"
            className="w-full accent-[#C8F53A] cursor-pointer"
          />
        </div>

        {/* SFX Toggle & Volume */}
        <div className="bg-[#14151C] p-4 rounded-2xl border border-white/[0.05] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {sfxEnabled ? (
                <Volume2 className="w-5 h-5 text-[#C8F53A]" />
              ) : (
                <VolumeX className="w-5 h-5 text-[#9CA3AF]" />
              )}
              <div>
                <div className="text-sm font-bold text-white">Ovoz effektlari 🔊</div>
                <div className="text-xs text-[#9CA3AF]">
                  {sfxEnabled ? 'Yoqilgan' : 'O‘chirilgan'}
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sfxEnabled}
              aria-label="Ovoz effektlari"
              onClick={() => setSfxEnabled(!sfxEnabled)}
              className={`min-h-[42px] px-4 rounded-full text-xs font-bold transition cursor-pointer ${
                sfxEnabled ? 'bg-[#C8F53A] text-[#14151C]' : 'bg-[#2A2B35] text-white'
              }`}
            >
              {sfxEnabled ? "O'chirish" : 'Yoqish'}
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(sfxVolume * 100)}
            onChange={(e) => setSfxVolume(Number(e.target.value) / 100)}
            aria-label="Ovoz effektlari balandligi"
            className="w-full accent-[#C8F53A] cursor-pointer"
          />
        </div>

        {/* Referral Share */}
        <div className="bg-[#14151C] p-4 rounded-2xl border border-white/[0.05] space-y-2">
          <div className="text-sm font-bold text-white">Do‘stlarni taklif qilish 🎁</div>
          <p className="text-xs text-[#9CA3AF]">
            Har bir do‘stingiz qo‘shilganda ikkalangizga ham +50 💎 tanga beriladi.
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={referralLink}
              aria-label="Taklif havolasi"
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#1E2029] border border-white/[0.06] text-xs text-white/80 font-mono-nums"
            />
            <button
              type="button"
              onClick={handleCopyReferral}
              aria-label="Havolani nusxalash"
              className="min-h-[40px] px-3.5 rounded-xl bg-[#2A2B35] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedRef ? <Check className="w-4 h-4 text-[#C8F53A]" /> : <Copy className="w-4 h-4" />}
              <span>{copiedRef ? 'Nusxalandi' : 'Nusxalash'}</span>
            </button>
          </div>
        </div>

        {/* Admin Panel shortcut */}
        {onOpenAdmin && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAdmin();
            }}
            className="w-full min-h-[46px] rounded-2xl bg-[#2A2B35] border border-white/10 text-white font-bold text-sm flex items-center justify-center gap-2 hover:border-[#C8F53A]/50 transition cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#C8F53A]" />
            <span>Admin Panelni ochish</span>
          </button>
        )}

        <div className="pt-2 border-t border-white/[0.06]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full min-h-[44px] rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-400 font-bold text-sm flex items-center justify-center gap-2 hover:bg-rose-500/15 active:scale-[0.97] transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Statistikani tiklash</span>
            </button>
          ) : (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 space-y-3">
              <p className="text-xs text-rose-200 leading-relaxed">
                Haqiqatan ham barcha XP, streak, o‘yin natijalari va yutuqlarni noldan boshlamoqchimisiz?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#2A2B35] text-white text-xs font-bold cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  Ha, tiklash
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
