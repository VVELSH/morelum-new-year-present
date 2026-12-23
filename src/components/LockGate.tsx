import {type FormEvent, useState} from 'react';
import {Lock, HelpCircle, ArrowRight} from 'lucide-react';
import {ASSETS} from '../data/questContent';
import {isPasswordValid} from '../utils/questLogic';

interface LockGateProps {
  onUnlock: () => void;
}

export function LockGate({onUnlock}: LockGateProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [shaking, setShaking] = useState(false);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isPasswordValid(value)) {
      setError(null);
      onUnlock();
      return;
    }

    setError('Дата не совпала. Попробуй формат вроде 01.09.2026 или просто «1 сентября».');
    setShaking(false);
    window.requestAnimationFrame(() => setShaking(true));
  };

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-12">
      <img
        src={ASSETS.backdrop}
        alt=""
        referrerPolicy="no-referrer"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0e1320]/70 via-[#0e1320]/82 to-[#0e1320]"
      />

      <section
        className={`surface-card relative z-20 w-full max-w-md rounded-2xl p-7 shadow-2xl shadow-black/40 sm:p-9 ${
          shaking ? 'animate-shake' : 'animate-fade-up'
        }`}
      >
        <div className="mx-auto mb-6 h-24 w-24 overflow-hidden rounded-full border border-[#d9b675]/40 bg-[#141222] shadow-lg shadow-black/50">
          <img
            src={ASSETS.crest}
            alt="Сургучная печать архива EMS"
            referrerPolicy="no-referrer"
            className="h-full w-full scale-[1.9] object-cover"
          />
        </div>

        <p className="text-center font-mono text-xs tracking-[0.18em] text-[#a8a2bc]">
          Дело 0109 · для morelum
        </p>
        <h1 className="mt-2 text-center text-[1.75rem] font-semibold tracking-tight text-[#ece8f2] whitespace-nowrap sm:text-[2.35rem]">
          Архив EMS · Династия
        </h1>
        <p className="mt-3 text-center text-sm leading-relaxed text-[#a8a2bc]">
          Чтобы снять печать и открыть новогодний квест, введи дату, с которой всё началось.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label htmlFor="quest-password" className="mb-2 block text-xs font-medium text-[#c5bfd6]">
              Дата-пароль
            </label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#847e9a]"
              />
              <input
                id="quest-password"
                type="text"
                autoComplete="off"
                placeholder="01.09.2026"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-xl border border-white/15 bg-[#120f1e] py-3 pl-10 pr-4 font-mono text-sm text-[#ece8f2] placeholder-[#6c6782] transition-colors focus:border-[#d9b675]/60 focus:outline-none"
              />
            </div>
            {error && (
              <p role="alert" className="mt-2 text-xs text-[#e08b97]">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#a63a4b] px-5 py-3 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
          >
            Открыть архив
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setShowHint((prev) => !prev)}
            aria-expanded={showHint}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs text-[#a8a2bc] transition-colors hover:text-[#d9b675]"
          >
            <HelpCircle aria-hidden="true" className="h-3.5 w-3.5" />
            Нужна подсказка?
          </button>
          {showHint && (
            <p className="mt-2 text-xs leading-relaxed text-[#d9b675]/90">
              Первый день осени 2026 года. Тот самый месяц, когда ты 27 раз включала «Моё имя».
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
