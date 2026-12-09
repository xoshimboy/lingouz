import React from 'react';
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { musicEngine } from '../../lib/music';
import { useLingoStore } from '../../store/useLingoStore';
import type { SnowIntensity } from '../../types';
import { BottomSheet } from '../BottomSheet';
import { Emoji } from '../Emoji';
import { Equalizer } from './Equalizer';

interface MusicPlayerSheetProps {
  open: boolean;
  onClose: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSelectTrack: (trackId: string) => void;
}

const INTENSITY_OPTIONS: Array<{ id: SnowIntensity; label: string }> = [
  { id: 'low', label: 'Kam' },
  { id: 'medium', label: "O'rta" },
  { id: 'high', label: "Ko'p" },
];

export const MusicPlayerSheet: React.FC<MusicPlayerSheetProps> = ({
  open,
  onClose,
  isPlaying,
  onTogglePlay,
  onSelectTrack,
}) => {
  const currentTrack = useLingoStore((s) => s.currentTrack);
  const musicVolume = useLingoStore((s) => s.musicVolume);
  const sfxEnabled = useLingoStore((s) => s.sfxEnabled);
  const sfxVolume = useLingoStore((s) => s.sfxVolume);
  const winterMode = useLingoStore((s) => s.winterMode);
  const snowEnabled = useLingoStore((s) => s.snowEnabled);
  const snowIntensity = useLingoStore((s) => s.snowIntensity);
  const snowBurstEnabled = useLingoStore((s) => s.snowBurstEnabled);
  const localMusicTracks = useLingoStore((s) => s.localMusicTracks);

  const setMusicVolume = useLingoStore((s) => s.setMusicVolume);
  const setSfxEnabled = useLingoStore((s) => s.setSfxEnabled);
  const setSfxVolume = useLingoStore((s) => s.setSfxVolume);
  const setWinterMode = useLingoStore((s) => s.setWinterMode);
  const setSnowEnabled = useLingoStore((s) => s.setSnowEnabled);
  const setSnowIntensity = useLingoStore((s) => s.setSnowIntensity);
  const setSnowBurstEnabled = useLingoStore((s) => s.setSnowBurstEnabled);

  musicEngine.setLocalTracks(localMusicTracks);
  const allTracks = musicEngine.getAllTracks();
  const currentIdx = Math.max(
    0,
    allTracks.findIndex((t) => t.id === currentTrack)
  );
  const activeTrack = allTracks[currentIdx] || allTracks[0];

  const handlePrev = () => {
    const prevIdx = (currentIdx - 1 + allTracks.length) % allTracks.length;
    onSelectTrack(allTracks[prevIdx].id);
  };

  const handleNext = () => {
    const nextIdx = (currentIdx + 1) % allTracks.length;
    onSelectTrack(allTracks[nextIdx].id);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Qishki musiqa va effektlar 🎵"
      subtitle="Sokin muhit, ovoz effektlari va qor sozlamalari"
    >
      <div className="space-y-5">
        {/* Now playing + controls */}
        <div className="bg-[#14151C] rounded-2xl p-4 border border-white/[0.06] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#2A2B35] flex items-center justify-center shrink-0 overflow-hidden">
                {activeTrack?.coverImageUrl ? (
                  <img
                    src={activeTrack.coverImageUrl}
                    alt={activeTrack.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Emoji symbol={activeTrack?.emoji || '🎵'} className="text-2xl" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white truncate">
                  {activeTrack?.title}
                </div>
                <div className="text-xs text-[#9CA3AF] truncate">
                  {activeTrack?.subtitle}
                </div>
              </div>
            </div>
            <Equalizer playing={isPlaying} />
          </div>

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Oldingi trek"
              className="w-11 h-11 rounded-full bg-[#2A2B35] text-white flex items-center justify-center hover:text-[#C8F53A] active:scale-[0.95] transition cursor-pointer"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Musiqani to'xtatish" : 'Musiqani yoqish'}
              className="w-14 h-14 rounded-full bg-[#C8F53A] text-[#14151C] flex items-center justify-center shadow-[0_8px_20px_rgba(200,245,58,0.28)] active:scale-[0.95] transition cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Keyingi trek"
              className="w-11 h-11 rounded-full bg-[#2A2B35] text-white flex items-center justify-center hover:text-[#C8F53A] active:scale-[0.95] transition cursor-pointer"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
              <label htmlFor="music-volume-slider">Musiqa balandligi</label>
              <span className="font-mono-nums text-white font-bold">
                {Math.round(musicVolume * 100)}%
              </span>
            </div>
            <input
              id="music-volume-slider"
              type="range"
              min={0}
              max={100}
              value={Math.round(musicVolume * 100)}
              onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
              aria-label="Musiqa ovoz balandligi"
              className="w-full accent-[#C8F53A] cursor-pointer"
            />
          </div>
        </div>

        {/* Track List */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#9CA3AF]">
            Musiqa treklari ({allTracks.length})
          </div>
          <div className="space-y-1.5">
            {allTracks.map((track) => {
              const selected = track.id === currentTrack;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrack(track.id)}
                  className={`w-full min-h-[50px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                    selected
                      ? 'bg-[#C8F53A]/12 border-[#C8F53A]/45 text-white'
                      : 'bg-[#14151C] border-white/[0.05] text-white/80 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {track.coverImageUrl ? (
                      <img
                        src={track.coverImageUrl}
                        alt={track.title}
                        className="w-9 h-9 rounded-xl object-cover shrink-0 bg-[#2A2B35]"
                      />
                    ) : (
                      <Emoji symbol={track.emoji} className="text-xl shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{track.title}</div>
                      <div className="text-[11px] text-[#9CA3AF] truncate">{track.subtitle}</div>
                    </div>
                  </div>
                  {selected && (
                    <span className="text-[11px] font-bold text-[#C8F53A] shrink-0">
                      {isPlaying ? 'Ijro etilmoqda' : 'Tanlangan'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* SFX Toggle & Volume */}
        <div className="bg-[#14151C] rounded-2xl p-4 border border-white/[0.06] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {sfxEnabled ? (
                <Volume2 className="w-5 h-5 text-[#C8F53A]" />
              ) : (
                <VolumeX className="w-5 h-5 text-[#9CA3AF]" />
              )}
              <div>
                <div className="text-sm font-bold text-white">Ovoz effektlari 🔊</div>
                <div className="text-[11px] text-[#9CA3AF]">
                  To‘g‘ri/xato va o‘zbekcha ovozli reaksiyalar
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sfxEnabled}
              aria-label="Ovoz effektlarini yoqish yoki o'chirish"
              onClick={() => setSfxEnabled(!sfxEnabled)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-bold transition cursor-pointer ${
                sfxEnabled ? 'bg-[#C8F53A] text-[#14151C]' : 'bg-[#2A2B35] text-white/75'
              }`}
            >
              {sfxEnabled ? 'Yoqilgan' : "O'chirilgan"}
            </button>
          </div>
          {sfxEnabled && (
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(sfxVolume * 100)}
              onChange={(e) => setSfxVolume(Number(e.target.value) / 100)}
              aria-label="Ovoz effektlari balandligi"
              className="w-full accent-[#C8F53A] cursor-pointer"
            />
          )}
        </div>

        {/* Winter Mode Controls */}
        <div className="bg-[#14151C] rounded-2xl p-4 border border-white/[0.06] space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Snowflake className="w-5 h-5 text-[#38BDF8]" />
              <div>
                <div className="text-sm font-bold text-white">Qishki rejim ❄️</div>
                <div className="text-[11px] text-[#9CA3AF]">
                  +10% XP qishki bonus va bayram bezaklari
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={winterMode}
              aria-label="Qishki rejimni yoqish yoki o'chirish"
              onClick={() => setWinterMode(!winterMode)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-bold transition cursor-pointer ${
                winterMode ? 'bg-[#C8F53A] text-[#14151C]' : 'bg-[#2A2B35] text-white/75'
              }`}
            >
              {winterMode ? 'Yoqilgan' : "O'chirilgan"}
            </button>
          </div>

          {winterMode && (
            <>
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/[0.05]">
                <span className="text-xs font-semibold text-white">Qor yog‘ishi</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={snowEnabled}
                  aria-label="Qor animatsiyasini yoqish yoki o'chirish"
                  onClick={() => setSnowEnabled(!snowEnabled)}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold cursor-pointer ${
                    snowEnabled ? 'bg-[#38BDF8] text-[#14151C]' : 'bg-[#2A2B35] text-white/75'
                  }`}
                >
                  {snowEnabled ? 'Yoqilgan' : "O'chirilgan"}
                </button>
              </div>

              {snowEnabled && (
                <div className="space-y-1.5">
                  <span className="text-[11px] text-[#9CA3AF]">Qor tezligi va zichligi</span>
                  <div className="grid grid-cols-3 gap-2">
                    {INTENSITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSnowIntensity(opt.id)}
                        className={`min-h-[40px] rounded-xl text-xs font-bold cursor-pointer transition ${
                          snowIntensity === opt.id
                            ? 'bg-[#C8F53A] text-[#14151C]'
                            : 'bg-[#1E2029] text-white/80 border border-white/[0.06]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                  Bosganda qor uchqunlari
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={snowBurstEnabled}
                  aria-label="Bosganda qor uchqunlarini yoqish yoki o'chirish"
                  onClick={() => setSnowBurstEnabled(!snowBurstEnabled)}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold cursor-pointer ${
                    snowBurstEnabled
                      ? 'bg-[#2A2B35] text-[#C8F53A] border border-[#C8F53A]/35'
                      : 'bg-[#2A2B35] text-white/60'
                  }`}
                >
                  {snowBurstEnabled ? 'Yoqilgan' : "O'chirilgan"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
