import {useEffect, useRef, useState} from 'react';
import {Check, MailOpen, Mail, X, ArrowRight} from 'lucide-react';
import {ARRIVAL_ISO_TOMSK, ENVELOPES, type EnvelopeItem} from '../data/questContent';
import {getCountdownParts} from '../utils/questLogic';

interface EnvelopesChapterProps {
  openedIds: string[];
  onOpenEnvelope: (id: string) => void;
  onNextChapter: () => void;
}

export function EnvelopesChapter({
  openedIds,
  onOpenEnvelope,
  onNextChapter,
}: EnvelopesChapterProps) {
  const [activeEnvelope, setActiveEnvelope] = useState<EnvelopeItem | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const allDone = openedIds.length >= ENVELOPES.length;
  const arrivalPassed = getCountdownParts(ARRIVAL_ISO_TOMSK).arrived;

  const getDisplayEnvelope = (env: EnvelopeItem): EnvelopeItem => {
    if (env.id !== 'env-3' || !arrivalPassed) return env;
    return {
      ...env,
      body: env.body.map((p) =>
        p.replace(
          'четвёртая случится 30 декабря в 06:50 утра.',
          'четвёртая встреча в Томске уже наступила.',
        ),
      ),
      footnote: 'Утро 30-го мы уже встретили вместе.',
    };
  };

  const closeModal = () => {
    setActiveEnvelope(null);
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!activeEnvelope) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const dialogEl = dialogRef.current;
    if (dialogEl) {
      dialogEl.scrollTop = 0;
      const firstFocusable = dialogEl.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      firstFocusable?.focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeEnvelope]);

  const handleSelect = (item: EnvelopeItem, trigger?: HTMLButtonElement | null) => {
    if (trigger) lastTriggerRef.current = trigger;
    setActiveEnvelope(item);
    onOpenEnvelope(item.id);
  };

  return (
    <section className="space-y-8 pb-16 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[#d9b675]">
            Часть 01 · открыто {openedIds.length} из {ENVELOPES.length}
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-[#ece8f2] sm:text-5xl">
            Конверты архива
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a8a2bc]">
            Шесть коротких записок по нашему году: с чего всё началось в RP, как мы менялись
            должностями в EMS и что нашлось в твоей «Распаковке». Прочитай все, чтобы забрать знак
            EMS для ёлки.
          </p>
        </div>
        {allDone && (
          <button
            type="button"
            onClick={onNextChapter}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
          >
            Дальше: аркада
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ENVELOPES.map((env) => {
          const isOpen = openedIds.includes(env.id);
          return (
            <button
              key={env.id}
              type="button"
              onClick={(e) => handleSelect(env, e.currentTarget)}
              className={`surface-card group relative flex min-h-[196px] flex-col justify-between overflow-hidden rounded-2xl p-6 text-left transition-colors ${
                isOpen
                  ? 'border-[#d9b675]/35 bg-[#1b172c] hover:border-[#d9b675]/60'
                  : 'hover:border-[#a63a4b]/60 hover:bg-[#201933]'
              }`}
            >
              {/* Subtle envelope flap lines */}
              <svg
                aria-hidden="true"
                viewBox="0 0 240 60"
                className="pointer-events-none absolute inset-x-0 top-0 h-14 w-full opacity-25"
                preserveAspectRatio="none"
              >
                <path
                  d="M0 0 L120 48 L240 0"
                  fill="none"
                  stroke={isOpen ? '#d9b675' : '#a8a2bc'}
                  strokeWidth="1.2"
                />
              </svg>

              <div className="relative z-10 flex items-center justify-between">
                <span className="font-mono text-xs text-[#a8a2bc]">
                  №{env.number} · {env.stamp}
                </span>
                {isOpen ? (
                  <Check aria-hidden="true" className="h-4 w-4 text-[#d9b675]" />
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#a63a4b]" aria-label="Не открыт" />
                )}
              </div>

              <div className="relative z-10 my-4">
                <h2 className="text-2xl font-semibold leading-snug text-[#ece8f2]">
                  {env.title}
                </h2>
                <p className="mt-1 text-xs text-[#9e98b4]">{env.subtitle}</p>
              </div>

              <div className="relative z-10 flex items-center gap-2 text-xs font-medium text-[#d9b675]">
                {isOpen ? (
                  <>
                    <MailOpen aria-hidden="true" className="h-3.5 w-3.5" />
                    Перечитать
                  </>
                ) : (
                  <>
                    <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                    Вскрыть конверт
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {activeEnvelope && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="envelope-dialog-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
          onClick={closeModal}
        >
          <article
            ref={dialogRef}
            onClick={(e) => e.stopPropagation()}
            className="surface-elevated animate-envelope-pop relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 shadow-2xl sm:p-9"
          >
            <button
              type="button"
              onClick={closeModal}
              aria-label="Закрыть конверт"
              className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-[#a8a2bc] transition-colors hover:text-[#ece8f2]"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>

            <p className="font-mono text-xs text-[#d9b675]">
              Конверт №{activeEnvelope.number} · {activeEnvelope.stamp}
            </p>
            <h2
              id="envelope-dialog-title"
              className="mt-2 pr-10 text-3xl font-semibold leading-tight text-[#ece8f2] sm:text-4xl"
            >
              {activeEnvelope.title}
            </h2>

            <div className="my-5 h-px bg-white/10" />

            {(() => {
              const displayed = getDisplayEnvelope(activeEnvelope);
              return (
                <>
                  <div className="space-y-4 text-[15px] leading-[1.7] text-[#dcd6ea]">
                    {displayed.body.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>

                  {displayed.footnote && (
                    <p className="mt-6 border-t border-white/10 pt-4 font-mono text-xs text-[#9e98b4]">
                      {displayed.footnote}
                    </p>
                  )}
                </>
              );
            })()}

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[42px] rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-[#ece8f2] transition-colors hover:bg-white/5"
              >
                К списку конвертов
              </button>

              {(() => {
                const idx = ENVELOPES.findIndex((e) => e.id === activeEnvelope.id);
                const next = ENVELOPES[idx + 1];
                if (allDone) {
                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      {next && (
                        <button
                          type="button"
                          onClick={() => handleSelect(next)}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-[#ece8f2] transition-colors hover:bg-white/5"
                        >
                          Следующий
                          <ArrowRight aria-hidden="true" className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveEnvelope(null);
                          onNextChapter();
                        }}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659]"
                      >
                        К аркаде
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  );
                }
                if (next) {
                  return (
                    <button
                      type="button"
                      onClick={() => handleSelect(next)}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659]"
                    >
                      Следующий конверт
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </button>
                  );
                }
                return null;
              })()}
            </div>
          </article>
        </div>
      )}

      {allDone && (
        <div className="flex justify-center pt-2 sm:justify-end">
          <button
            type="button"
            onClick={onNextChapter}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#a63a4b] px-5 py-2.5 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
          >
            Дальше: аркада
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}
