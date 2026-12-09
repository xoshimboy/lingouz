import React, { useState } from 'react';
import { Check, Copy, Lock, Mail, User, X } from 'lucide-react';
import { useCourseStore } from '../../store/useCourseStore';
import { useLingoStore } from '../../store/useLingoStore';
import { Avatar } from '../Avatar';

interface CourseAuthModalProps {
  open: boolean;
  onClose: () => void;
}

export const CourseAuthModal: React.FC<CourseAuthModalProps> = ({ open, onClose }) => {
  const user = useLingoStore((s) => s.user);
  const connected = useLingoStore((s) => s.serverMeta.connected);
  const registerWithEmail = useCourseStore((s) => s.registerWithEmail);
  const loginWithEmail = useCourseStore((s) => s.loginWithEmail);

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  if (!open) return null;

  const displayId = user.telegramId || user.id || 'user-azizbek';

  const handleCopyId = () => {
    navigator.clipboard?.writeText(String(displayId)).catch(() => {});
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res =
      mode === 'register'
        ? await registerWithEmail(name, email, password)
        : await loginWithEmail(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Xatolik yuz berdi');
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Hisob va sinxronizatsiya"
    >
      <div className="w-full max-w-md rounded-3xl ios-glass-card p-6 space-y-5 text-white relative">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Hisob va sinxronizatsiya</h2>
            <p className="text-xs text-white/60 mt-0.5">
              Barcha kurs progressi va test natijalari hisobingizda saqlanadi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="min-w-[44px] min-h-[44px] rounded-full ios-glass-subtle flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current active User ID box */}
        <div className="rounded-2xl ios-glass-subtle p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar src={user.avatar} name={user.name} sizeClass="w-10 h-10" />
            <div className="min-w-0">
              <div className="text-[11px] text-white/55 truncate">
                Joriy hisob: <span className="text-white font-semibold">{user.name}</span>
                {user.email ? ` (${user.email})` : connected ? ' · Faol' : ' · Lokal'}
              </div>
              <div className="text-xs font-mono-nums text-white mt-0.5 truncate">
                User ID: <span className="font-bold">{displayId}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyId}
            className="min-h-[38px] px-3 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold flex items-center gap-1.5 hover:bg-white/20 transition cursor-pointer shrink-0"
          >
            {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedId ? 'Nusxalandi' : 'ID nusxa'}</span>
          </button>
        </div>

        {/* Mode switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl ios-glass-subtle">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-[40px] rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'register' ? 'bg-white text-black' : 'text-white/70 hover:text-white'
            }`}
          >
            Ro'yxatdan o'tish
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[40px] rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'login' ? 'bg-white text-black' : 'text-white/70 hover:text-white'
            }`}
          >
            Kirish
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-2xl ios-red-glow text-xs text-red-100 font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div className="relative">
              <User className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ismingiz"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl ios-glass-subtle text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/50"
              />
            </div>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email manzilingiz"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl ios-glass-subtle text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/50"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={mode === 'register' ? 6 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Parol (kamida 6 belgi)"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl ios-glass-subtle text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/50"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[46px] rounded-full bg-white text-black font-bold text-sm hover:bg-white/90 active:scale-[0.98] transition cursor-pointer disabled:opacity-50"
          >
            {busy
              ? 'Bajarilmoqda...'
              : mode === 'register'
              ? "Email bilan ro'yxatdan o'tish"
              : 'Email bilan kirish'}
          </button>
        </form>
      </div>
    </div>
  );
};
