import {type FormEvent, useRef, useState} from 'react';
import {Lock, HelpCircle, ArrowRight, Volume2, VolumeX} from 'lucide-react';
import {ASSETS} from '../data/questContent';
import {formatPasswordInput, isPasswordValid} from '../utils/questLogic';

interface LockGateProps {
  soundOn: boolean;
  onToggleSound: () => void;
  onUnlock: () => void;
}

export function LockGate({soundOn, onToggleSound, onUnlock}: LockGateProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [shaking, setShaking] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isPasswordValid(value)) {
      setError(null);
      onUnlock();
      return;
    }

    setError('Дата не совпала. Попробуй формат ДД.ММ.ГГГГ или введи словами.');
    setShaking(false);
    window.requestAnimationFrame(() => setShaking(true));
  };

  return (
    <main className="relative z-20 flex min-h-[100dvh] w-full items-center justify-center py-12 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
      <button
        type="button"
        data-sound-toggle="true"
        onClick={onToggleSound}
        aria-label={soundOn ? 'Выключить звук' : 'Включить звук'}
        className="fixed right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-30 inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#120f1e]/80 px-3 text-xs font-medium text-[#c6c0d8] transition-colors hover:border-[#d9b675]/50 hover:text-[#ece8f2]"
      >
        {soundOn ? (
          <Volume2 aria-hidden="true" className="h-3.5 w-3.5 text-[#d9b675]" />
        ) : (
          <VolumeX aria-hidden="true" className="h-3.5 w-3.5 text-[#847e9a]" />
        )}
        <span className="hidden sm:inline">{soundOn ? 'Звук вкл' : 'Звук выкл'}</span>
      </button>

      <section
        className={`surface-card relative z-20 w-full max-w-md rounded-2xl p-5 shadow-2xl shadow-black/40 sm:p-9 ${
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
        <h1 className="mt-2 text-center text-[1.52rem] font-semibold tracking-tight text-[#ece8f2] min-[380px]:whitespace-nowrap min-[380px]:text-[1.62rem] sm:text-[2.35rem]">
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
                ref={inputRef}
                id="quest-password"
                type="text"
                inputMode="text"
                autoComplete="off"
                placeholder="ДД.ММ.ГГГГ"
                value={value}
                onChange={(e) => {
                  const raw = e.target.value;
                  const selStart = e.target.selectionStart ?? raw.length;
                  const isWord = /[а-яёa-z]/i.test(raw);
                  const digitsBefore = raw.slice(0, selStart).replace(/\D/g, '').length;
                  const formatted = formatPasswordInput(raw);
                  setValue(formatted);
                  if (error) setError(null);
                  if (!isWord && selStart < raw.length) {
                    window.requestAnimationFrame(() => {
                      const el = inputRef.current;
                      if (!el) return;
                      let seen = 0;
                      let nextPos = formatted.length;
                      for (let i = 0; i < formatted.length; i += 1) {
                        if (seen >= digitsBefore) {
                          nextPos = i;
                          break;
                        }
                        if (/\d/.test(formatted[i])) seen += 1;
                      }
                      el.setSelectionRange(nextPos, nextPos);
                    });
                  }
                }}
                className="w-full rounded-xl border border-white/15 bg-[#120f1e] py-3 pl-10 pr-4 font-mono text-base text-[#ece8f2] placeholder-[#6c6782] transition-colors focus:border-[#d9b675]/60 focus:outline-none sm:text-sm"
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
              Первый день осени 2026 года. Тот самый день, с которого мы вместе.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
