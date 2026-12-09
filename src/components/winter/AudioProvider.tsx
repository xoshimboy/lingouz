import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Music } from 'lucide-react';
import { musicEngine } from '../../lib/music';
import { useLingoStore } from '../../store/useLingoStore';
import type { MusicTrackMeta } from '../../types';
import { Equalizer } from './Equalizer';
import { MusicPlayerSheet } from './MusicPlayerSheet';

interface AudioProviderProps {
  inGame: boolean;
  hideMiniButton?: boolean;
}

export const AudioProvider: React.FC<AudioProviderProps> = ({
  inGame,
  hideMiniButton = false,
}) => {
  const winterMode = useLingoStore((s) => s.winterMode);
  const musicEnabled = useLingoStore((s) => s.musicEnabled);
  const musicVolume = useLingoStore((s) => s.musicVolume);
  const sfxEnabled = useLingoStore((s) => s.sfxEnabled);
  const sfxVolume = useLingoStore((s) => s.sfxVolume);
  const currentTrack = useLingoStore((s) => s.currentTrack);
  const musicPromptDismissed = useLingoStore((s) => s.musicPromptDismissed);

  const setMusicEnabled = useLingoStore((s) => s.setMusicEnabled);
  const setCurrentTrack = useLingoStore((s) => s.setCurrentTrack);
  const dismissMusicPrompt = useLingoStore((s) => s.dismissMusicPrompt);
  const setLocalMusicTracks = useLingoStore((s) => s.setLocalMusicTracks);

  const [isPlaying, setIsPlaying] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const refreshMusicTracks = React.useCallback(() => {
    fetch('/api/music/tracks')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { tracks?: MusicTrackMeta[] } | null) => {
        if (!data?.tracks) return;
        setLocalMusicTracks(data.tracks);
        musicEngine.setLocalTracks(data.tracks);
      })
      .catch(() => {});
  }, [setLocalMusicTracks]);

  // Discover uploaded & local music tracks on mount and when opening player
  useEffect(() => {
    refreshMusicTracks();
  }, [refreshMusicTracks, sheetOpen]);

  // Sync volume & game state
  useEffect(() => {
    musicEngine.setVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    musicEngine.setSfxVolume(sfxEnabled ? sfxVolume : 0);
  }, [sfxEnabled, sfxVolume]);

  useEffect(() => {
    musicEngine.setInGame(inGame);
  }, [inGame]);

  // Pause when browser tab hidden, resume on visible if music was active
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        if (musicEngine.getIsPlaying()) {
          musicEngine.pause(0.25);
        }
      } else if (musicEnabled && hasInteracted && !musicEngine.getIsPlaying()) {
        void musicEngine.start(currentTrack, 1.2).then(() => setIsPlaying(true));
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [currentTrack, hasInteracted, musicEnabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      musicEngine.dispose();
    };
  }, []);

  const handleEnableMusic = async () => {
    setHasInteracted(true);
    setMusicEnabled(true);
    dismissMusicPrompt();
    await musicEngine.start(currentTrack, 2.0);
    setIsPlaying(true);
  };

  const handleTogglePlay = async () => {
    setHasInteracted(true);
    if (isPlaying) {
      musicEngine.pause(0.45);
      setMusicEnabled(false);
      setIsPlaying(false);
    } else {
      setMusicEnabled(true);
      dismissMusicPrompt();
      await musicEngine.start(currentTrack, 2.0);
      setIsPlaying(true);
    }
  };

  const handleSelectTrack = async (trackId: string) => {
    setHasInteracted(true);
    setCurrentTrack(trackId);
    if (isPlaying || musicEnabled) {
      setMusicEnabled(true);
      await musicEngine.start(trackId, 0.9);
      setIsPlaying(true);
    } else {
      musicEngine.switchTrack(trackId);
    }
  };

  const showQuickEnableChip =
    winterMode && !isPlaying && !musicPromptDismissed && !hideMiniButton && !inGame;

  return (
    <>
      {!hideMiniButton && (
        <div className="pointer-events-none fixed top-[74px] left-0 right-0 z-30 mx-auto max-w-[480px] px-4 flex items-center justify-end gap-2">
          <AnimatePresence>
            {showQuickEnableChip && (
              <motion.button
                key="music-chip"
                type="button"
                initial={{ opacity: 0, y: -6, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.94 }}
                onClick={handleEnableMusic}
                aria-label="Musiqani yoqish"
                className="pointer-events-auto min-h-[38px] px-3.5 rounded-full bg-[#C8F53A] text-[#14151C] text-xs font-extrabold shadow-[0_8px_20px_rgba(200,245,58,0.28)] flex items-center gap-1.5 active:scale-[0.95] transition cursor-pointer"
              >
                <span>🎵 Musiqani yoqish</span>
              </motion.button>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label="Musiqa pleyerini ochish"
            className={`pointer-events-auto min-h-[40px] px-3 rounded-full border backdrop-blur-xl flex items-center gap-2 shadow-lg active:scale-[0.95] transition cursor-pointer ${
              isPlaying
                ? 'bg-[#1E2029]/95 border-[#C8F53A]/45 text-[#C8F53A]'
                : 'bg-[#1E2029]/90 border-white/10 text-white/85 hover:text-white'
            }`}
          >
            <Music className="w-4 h-4 shrink-0" />
            {isPlaying && <Equalizer playing={true} compact />}
          </button>
        </div>
      )}

      <MusicPlayerSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onSelectTrack={handleSelectTrack}
      />
    </>
  );
};
