import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Check, ChevronRight } from 'lucide-react';
import {
  ALL_TOPICS_OPTION,
  formatUzPhoneDisplay,
  getTopicsForCourses,
  isValidUzPhone,
  normalizeUzPhone,
  ONBOARDING_COURSES,
  ONBOARDING_STORAGE_KEY,
} from '../../lib/onboarding';

interface OnboardingOverlayProps {
  onComplete: () => void;
}

type Stage = 1 | 2 | 3 | 4 | 'success' | 5;

const LOGO_CHARS = ['L', 'i', 'n', 'g', 'o', 'z', ' ', 'u', 'z'];

function getOrCreateDeviceId(): string {
  try {
    const key = 'lingoz-device-id';
    let val = localStorage.getItem(key);
    if (!val) {
      val = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(key, val);
    }
    return val;
  } catch {
    return 'dev-anon';
  }
}

export const OnboardingOverlay: React.FC<OnboardingOverlayProps> = ({ onComplete }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [stage, setStage] = useState<Stage>(1);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const availableTopics = useMemo(
    () => getTopicsForCourses(selectedCourses),
    [selectedCourses]
  );

  const allTopicsSelected =
    availableTopics.length > 0 &&
    availableTopics.every((t) => selectedTopics.includes(t));

  // Stage 1 -> Stage 2 auto-transition (3.5s normal, 1.4s reduced motion)
  useEffect(() => {
    if (stage !== 1) return;
    const delay = prefersReduced ? 1400 : 3500;
    const timer = window.setTimeout(() => {
      setStage((prev) => (prev === 1 ? 2 : prev));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [stage, prefersReduced]);

  // Stage 4 success -> Stage 5 dissolve -> complete
  useEffect(() => {
    if (stage !== 'success') return;
    const timer = window.setTimeout(() => {
      setStage(5);
    }, prefersReduced ? 800 : 1400);
    return () => window.clearTimeout(timer);
  }, [stage, prefersReduced]);

  useEffect(() => {
    if (stage !== 5) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      onComplete();
    }, prefersReduced ? 120 : 540);
    return () => window.clearTimeout(timer);
  }, [stage, prefersReduced, onComplete]);

  // Keyboard Escape skips cleanly if user prefers
  const handleSkipOrFinish = () => {
    setStage(5);
  };

  const handleToggleCourse = (label: string) => {
    setSelectedCourses((prev) => {
      const exists = prev.includes(label);
      const next = exists ? prev.filter((c) => c !== label) : [...prev, label];
      const nextValidTopics = new Set(getTopicsForCourses(next));
      setSelectedTopics((cur) => cur.filter((t) => nextValidTopics.has(t)));
      return next;
    });
  };

  const handleToggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleToggleAllTopics = () => {
    if (allTopicsSelected) {
      setSelectedTopics([]);
    } else {
      setSelectedTopics([...availableTopics]);
    }
  };

  const handlePhoneChange = (rawValue: string) => {
    setErrorMsg('');
    const formatted = formatUzPhoneDisplay(rawValue);
    setPhone(formatted);
  };

  const phoneValid = isValidUzPhone(phone);
  const digitsCount = phone.replace(/\D/g, '').replace(/^998/, '').length;
  const showFormatWarning = (phoneTouched || digitsCount >= 9) && digitsCount > 0 && !phoneValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneTouched(true);
    setErrorMsg('');

    const normalized = normalizeUzPhone(phone);
    if (!normalized) {
      setErrorMsg("Iltimos, O'zbekiston raqamini to'g'ri kiriting (+998 XX XXX XX XX)");
      return;
    }
    if (!consent) {
      setErrorMsg("Davom etish uchun rozilik belgisini qo'ying");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-device-id': getOrCreateDeviceId(),
        },
        body: JSON.stringify({
          name: name.trim().slice(0, 60),
          phone: normalized,
          interested_courses: selectedCourses,
          interested_topics: selectedTopics,
          consent: true,
          honeypot,
        }),
      });

      if (!res.ok) {
        let serverError = "Qayta urinib ko'ring";
        try {
          const data = (await res.json()) as { error?: string };
          if (data?.error) serverError = data.error;
        } catch {
          // ignore
        }
        setErrorMsg(serverError);
        return;
      }

      setStage('success');
    } catch {
      setErrorMsg("Qayta urinib ko'ring");
    } finally {
      setSubmitting(false);
    }
  };

  const progressIndex = stage === 1 ? 1 : stage === 2 ? 2 : stage === 3 ? 3 : 4;

  const handleBack = () => {
    if (stage === 2) setStage(1);
    else if (stage === 3) setStage(2);
    else if (stage === 4) setStage(3);
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="LingoUZ kirish oynasi"
      initial={{ opacity: 1 }}
      animate={
        stage === 5
          ? prefersReduced
            ? { opacity: 0 }
            : { opacity: 0, scale: 1.05, filter: 'blur(18px)' }
          : { opacity: 1, scale: 1, filter: 'blur(0px)' }
      }
      transition={{ duration: prefersReduced ? 0.12 : 0.52, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[100] ios-glass-canvas text-white flex flex-col justify-between overflow-y-auto overflow-x-hidden select-none"
    >
      {/* Floating Monochrome Frosted Glass Shapes (GPU transform only, lightweight) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : { y: [-12, 14, -12], x: [-8, 10, -8], rotate: [0, 6, 0] }
          }
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-16 -left-16 w-72 h-72 rounded-full bg-white/[0.04] backdrop-blur-3xl border border-white/15 shadow-[0_0_60px_rgba(255,255,255,0.06)]"
        />
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : { y: [14, -16, 14], x: [10, -10, 10], rotate: [0, -8, 0] }
          }
          transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-[-5rem] -right-14 w-80 h-80 rounded-[44px] bg-white/[0.035] backdrop-blur-3xl border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
        />
        <motion.div
          animate={prefersReduced ? undefined : { y: [-8, 10, -8] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden sm:block absolute top-1/3 right-[12%] w-28 h-28 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/12 rotate-12"
        />
      </div>

      {/* Top Navigation & Progress Header */}
      <header className="relative z-20 w-full max-w-[520px] mx-auto px-4 pt-5 pb-2 flex items-center justify-between gap-3">
        <div className="w-24 flex justify-start">
          {stage === 2 || stage === 3 || stage === 4 ? (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Orqaga qaytish"
              className="min-h-[44px] px-3 rounded-full ios-glass-subtle text-xs font-semibold text-white/90 hover:text-white hover:border-white/35 active:scale-95 transition flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Orqaga</span>
            </button>
          ) : (
            <span className="w-10" aria-hidden="true" />
          )}
        </div>

        {/* 4 Progress Dots */}
        <div
          className="flex items-center gap-2"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={4}
          aria-valuenow={progressIndex}
          aria-label={`Kirish bosqichi ${progressIndex} / 4`}
        >
          {[1, 2, 3, 4].map((stepNum) => {
            const active = progressIndex === stepNum;
            const passed = progressIndex > stepNum || stage === 'success' || stage === 5;
            return (
              <span
                key={stepNum}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? 'w-7 bg-white shadow-[0_0_14px_rgba(255,255,255,0.65)]'
                    : passed
                    ? 'w-2 bg-white/85'
                    : 'w-2 bg-white/25'
                }`}
              />
            );
          })}
        </div>

        <div className="w-auto flex justify-end">
          <button
            type="button"
            onClick={handleSkipOrFinish}
            aria-label="O'tkazib yuborish"
            className="min-h-[44px] px-3.5 rounded-full ios-glass-subtle text-xs font-semibold text-white/80 hover:text-white hover:border-white/40 active:scale-95 transition cursor-pointer whitespace-nowrap"
          >
            O&apos;tkazib yuborish
          </button>
        </div>
      </header>

      {/* Main Centered Content */}
      <div className="relative z-10 flex-1 w-full max-w-[520px] mx-auto px-5 py-6 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {/* STAGE 1: KIRISH ANIMATSIYASI */}
          {stage === 1 && (
            <motion.section
              key="stage-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: prefersReduced ? 0.12 : 0.35 }}
              className="flex flex-col items-center text-center py-10 space-y-6"
            >
              <div className="relative inline-flex items-center justify-center px-7 py-5 rounded-[32px] ios-glass-card">
                <div
                  className="pointer-events-none absolute -inset-6 rounded-full bg-white/[0.08] blur-2xl"
                  aria-hidden="true"
                />
                <h1
                  aria-label="Lingoz uz"
                  className="relative text-4xl sm:text-5xl font-extrabold tracking-tight text-white flex items-center"
                >
                  {LOGO_CHARS.map((char, idx) => (
                    <motion.span
                      key={`${char}-${idx}`}
                      aria-hidden="true"
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18, filter: 'blur(8px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{
                        delay: prefersReduced ? 0 : 0.14 + idx * 0.11,
                        duration: prefersReduced ? 0.15 : 0.45,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={char === ' ' ? 'w-2.5 inline-block' : 'inline-block'}
                    >
                      {char}
                    </motion.span>
                  ))}
                </h1>
              </div>

              <motion.p
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: prefersReduced ? 0.1 : 1.15, duration: prefersReduced ? 0.15 : 0.5 }}
                className="text-base sm:text-lg font-medium text-white/75 tracking-tight"
              >
                Ingliz tilini 0 dan o&apos;rganing
              </motion.p>

              <motion.button
                type="button"
                onClick={() => setStage(2)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: prefersReduced ? 0.15 : 1.6 }}
                aria-label="Keyingi bosqichga o'tish"
                className="min-h-[44px] px-5 rounded-full ios-glass-subtle text-xs font-semibold text-white/80 hover:text-white hover:border-white/35 active:scale-95 transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>Boshlash</span>
                <ChevronRight className="w-4 h-4" />
              </motion.button>
            </motion.section>
          )}

          {/* STAGE 2: NIMAGA QIZIQASIZ? */}
          {stage === 2 && (
            <motion.section
              key="stage-2"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.14 } }}
              transition={{ duration: prefersReduced ? 0.12 : 0.24 }}
              className="space-y-6"
            >
              <div className="space-y-2 text-center">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Nimaga qiziqasiz?
                </h2>
                <p className="text-sm text-white/65">
                  O&apos;zingizga kerakli yo&apos;nalishlarni tanlang (bir nechta mumkin)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {ONBOARDING_COURSES.map((course) => {
                  const selected = selectedCourses.includes(course.label);
                  return (
                    <motion.button
                      key={course.id}
                      type="button"
                      onClick={() => handleToggleCourse(course.label)}
                      aria-pressed={selected}
                      aria-label={course.label}
                      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                      animate={
                        prefersReduced
                          ? undefined
                          : { scale: selected ? 1.02 : 1 }
                      }
                      transition={{ duration: 0.2 }}
                      className={`min-h-[82px] p-4 rounded-3xl text-left flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        selected
                          ? 'bg-white/[0.13] backdrop-blur-2xl border border-white/85 shadow-[0_0_26px_rgba(255,255,255,0.22),inset_0_1px_0_rgba(255,255,255,0.45)]'
                          : 'ios-glass-card hover:bg-white/[0.09] hover:border-white/35'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className="w-11 h-11 rounded-2xl bg-white/[0.1] border border-white/20 flex items-center justify-center text-2xl emoji-apple shrink-0"
                          aria-hidden="true"
                        >
                          {course.emoji}
                        </span>
                        <span className="text-sm sm:text-base font-bold text-white leading-snug">
                          {course.label}
                        </span>
                      </div>

                      <span
                        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition ${
                          selected
                            ? 'bg-white text-black border-white'
                            : 'border-white/30 bg-white/[0.04]'
                        }`}
                        aria-hidden="true"
                      >
                        {selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={selectedCourses.length === 0}
                onClick={() => setStage(3)}
                aria-label="Davom etish"
                className="w-full min-h-[52px] rounded-full bg-white text-black font-extrabold text-sm sm:text-base shadow-[0_10px_30px_rgba(255,255,255,0.22)] hover:bg-white/95 active:scale-[0.98] disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed transition cursor-pointer"
              >
                Davom etish
              </button>
            </motion.section>
          )}

          {/* STAGE 3: QAYSI DARSGA QIZIQASIZ? */}
          {stage === 3 && (
            <motion.section
              key="stage-3"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -14 }}
              transition={{ duration: prefersReduced ? 0.12 : 0.3 }}
              className="space-y-6"
            >
              <div className="space-y-2 text-center">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Qaysi darsga qiziqasiz?
                </h2>
                <p className="text-sm text-white/65">
                  Tanlangan kurslar bo&apos;yicha sizni qiziqtirgan mavzularni belgilang
                </p>
              </div>

              <div className="space-y-3">
                {/* "Hammasi qiziq" highlight card */}
                <button
                  type="button"
                  onClick={handleToggleAllTopics}
                  aria-pressed={allTopicsSelected}
                  aria-label={ALL_TOPICS_OPTION}
                  className={`w-full min-h-[54px] px-4 py-3 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-all ${
                    allTopicsSelected
                      ? 'bg-white/[0.15] backdrop-blur-2xl border border-white/85 shadow-[0_0_24px_rgba(255,255,255,0.2)]'
                      : 'ios-glass-card hover:border-white/35'
                  }`}
                >
                  <span className="text-sm font-extrabold text-white">{ALL_TOPICS_OPTION}</span>
                  <span
                    className={`w-6 h-6 rounded-full border flex items-center justify-center transition ${
                      allTopicsSelected ? 'bg-white text-black border-white' : 'border-white/30'
                    }`}
                    aria-hidden="true"
                  >
                    {allTopicsSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                </button>

                {/* Individual Topic Frosted Chips */}
                <div className="flex flex-wrap gap-2.5">
                  {availableTopics.map((topic) => {
                    const active = selectedTopics.includes(topic);
                    return (
                      <motion.button
                        key={topic}
                        type="button"
                        onClick={() => handleToggleTopic(topic)}
                        aria-pressed={active}
                        aria-label={topic}
                        whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                        className={`min-h-[44px] px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold cursor-pointer transition-all flex items-center gap-2 ${
                          active
                            ? 'bg-white text-black border border-white shadow-[0_6px_20px_rgba(255,255,255,0.25)]'
                            : 'ios-glass-subtle text-white/85 hover:text-white hover:border-white/35'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        <span>{topic}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={selectedTopics.length === 0}
                onClick={() => setStage(4)}
                aria-label="Davom etish"
                className="w-full min-h-[52px] rounded-full bg-white text-black font-extrabold text-sm sm:text-base shadow-[0_10px_30px_rgba(255,255,255,0.22)] hover:bg-white/95 active:scale-[0.98] disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed transition cursor-pointer"
              >
                Davom etish
              </button>
            </motion.section>
          )}

          {/* STAGE 4: TELEFON RAQAM */}
          {stage === 4 && (
            <motion.section
              key="stage-4"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -14 }}
              transition={{ duration: prefersReduced ? 0.12 : 0.3 }}
              className="space-y-5"
            >
              <div className="space-y-1.5 text-center">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Siz bilan bog&apos;lanamiz
                </h2>
                <p className="text-sm text-white/65">
                  Bepul maslahat va sizga mos dars rejasi uchun raqamingizni qoldiring
                </p>
              </div>

              <form onSubmit={handleSubmit} className="ios-glass-card rounded-[28px] p-5 sm:p-6 space-y-4">
                {/* Spam-trap honeypot hidden off-screen */}
                <div className="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
                  <label htmlFor="onb-website-hp">Website</label>
                  <input
                    id="onb-website-hp"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="onb-name" className="block text-xs font-semibold text-white/75 mb-1.5">
                    Ismingiz (ixtiyoriy)
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masalan: Azizbek"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-white/[0.06] border border-white/20 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white/75 transition"
                  />
                </div>

                <div>
                  <label htmlFor="onb-phone" className="block text-xs font-semibold text-white/75 mb-1.5">
                    Telefon raqamingiz
                  </label>
                  <input
                    id="onb-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    onBlur={() => setPhoneTouched(true)}
                    placeholder="+998 90 123 45 67"
                    aria-invalid={showFormatWarning || Boolean(errorMsg)}
                    className={`w-full min-h-[50px] px-4 rounded-2xl bg-white/[0.07] border text-base font-mono-nums text-white placeholder:text-white/35 focus:outline-none transition ${
                      showFormatWarning
                        ? 'border-rose-400/80'
                        : phoneValid
                        ? 'border-white/80'
                        : 'border-white/20 focus:border-white/75'
                    }`}
                  />
                  {showFormatWarning && (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-rose-300">
                      Iltimos, O&apos;zbekiston raqamini to&apos;g&apos;ri kiriting (+998 XX XXX XX XX)
                    </p>
                  )}
                </div>

                <label className="flex items-start gap-3 cursor-pointer select-none pt-1">
                  <span className="relative mt-0.5 w-5 h-5 shrink-0">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => {
                        setConsent(e.target.checked);
                        if (e.target.checked) setErrorMsg('');
                      }}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className="w-5 h-5 rounded-md border border-white/35 bg-white/[0.08] flex items-center justify-center transition peer-focus-visible:ring-2 peer-focus-visible:ring-white/80 peer-checked:bg-white peer-checked:border-white text-black"
                    >
                      {consent && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                  </span>
                  <span className="text-xs leading-relaxed text-white/80">
                    Telefon raqamimni bog&apos;lanish maqsadida qayta ishlashga roziman
                  </span>
                </label>

                {errorMsg && !showFormatWarning && (
                  <div
                    role="alert"
                    className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!consent || submitting}
                  aria-label="Yuborish"
                  className="w-full min-h-[52px] rounded-full bg-white text-black font-extrabold text-sm sm:text-base shadow-[0_10px_30px_rgba(255,255,255,0.22)] hover:bg-white/95 active:scale-[0.98] disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed transition cursor-pointer"
                >
                  {submitting ? 'Yuborilmoqda...' : 'Yuborish'}
                </button>
              </form>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleSkipOrFinish}
                  aria-label="Raqam qoldirmasdan davom etish"
                  className="min-h-[44px] px-4 text-xs sm:text-sm font-semibold text-white/65 hover:text-white transition cursor-pointer"
                >
                  Raqam qoldirmasdan davom etish
                </button>
              </div>
            </motion.section>
          )}

          {/* SUCCESS ANIMATION (Checkmark draws ✓) */}
          {stage === 'success' && (
            <motion.section
              key="stage-success"
              initial={{ opacity: 0, scale: prefersReduced ? 1 : 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReduced ? 0.12 : 0.35 }}
              className="flex flex-col items-center text-center py-12 space-y-5"
            >
              <div className="w-24 h-24 rounded-full ios-glass-card flex items-center justify-center border border-white/70 shadow-[0_0_45px_rgba(255,255,255,0.25)]">
                <svg viewBox="0 0 52 52" className="w-12 h-12" aria-hidden="true">
                  <motion.path
                    d="M14 27 L22 35 L38 17"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: prefersReduced ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: prefersReduced ? 0.1 : 0.55, ease: 'easeOut' }}
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">
                Rahmat! Tez orada bog&apos;lanamiz
              </h2>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Safe Spacer */}
      <div className="h-6 shrink-0" aria-hidden="true" />
    </motion.div>
  );
};
