import {useEffect, useMemo, useState} from 'react';
import {Check, ArrowRight, Sparkles, RotateCcw} from 'lucide-react';
import {ARRIVAL_ISO_TOMSK, ROUTE_STOPS} from '../data/questContent';
import {
  ARCADE_TARGET_SCORE,
  type ChapterId,
  type KeyStatus,
  getCountdownParts,
  getRussianPlural,
  pad2,
} from '../utils/questLogic';

function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Telegram|FBAN|FBAV|Instagram|Line\/|VKClient|VkApp/i.test(navigator.userAgent);
}

function TomskCountdown({onArrivedChange}: {onArrivedChange: (arrived: boolean) => void}) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const countdown = getCountdownParts(ARRIVAL_ISO_TOMSK, nowMs);

  useEffect(() => {
    if (countdown.arrived) {
      onArrivedChange(true);
      return;
    }
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [countdown.arrived, onArrivedChange]);

  return (
    <div className="rounded-xl border border-white/12 bg-[#111021]/85 p-5 sm:p-6">
      <p className="font-mono text-xs leading-relaxed tracking-[0.1em] text-[#a8a2bc]">
        {countdown.arrived ? (
          'Томск · 30 декабря'
        ) : (
          <>
            Приезд в Томск ·{' '}
            <span className="whitespace-nowrap">30 декабря, 06:50</span>
          </>
        )}
      </p>
      {countdown.arrived ? (
        <div className="mt-4">
          <p className="font-display text-3xl font-semibold text-[#d9b675]">
            Время пришло
          </p>
          <p className="mt-1 text-sm text-[#c6c0d8]">
            30 декабря, 06:50 уже наступило. Четвёртая встреча здесь.
          </p>
        </div>
      ) : (
        <div
          className="mt-4 grid grid-cols-4 gap-2 text-center"
          aria-label={`До встречи осталось ${countdown.days} ${getRussianPlural(countdown.days, 'день', 'дня', 'дней')} ${countdown.hours} ${getRussianPlural(countdown.hours, 'час', 'часа', 'часов')} ${countdown.minutes} ${getRussianPlural(countdown.minutes, 'минута', 'минуты', 'минут')} ${countdown.seconds} ${getRussianPlural(countdown.seconds, 'секунда', 'секунды', 'секунд')}`}
        >
          {[
            {
              key: 'days',
              val: String(countdown.days),
              unit: getRussianPlural(countdown.days, 'день', 'дня', 'дней'),
            },
            {
              key: 'hours',
              val: pad2(countdown.hours),
              unit: getRussianPlural(countdown.hours, 'час', 'часа', 'часов'),
            },
            {
              key: 'minutes',
              val: pad2(countdown.minutes),
              unit: getRussianPlural(countdown.minutes, 'минута', 'минуты', 'минут'),
            },
            {
              key: 'seconds',
              val: pad2(countdown.seconds),
              unit: getRussianPlural(countdown.seconds, 'секунда', 'секунды', 'секунд'),
            },
          ].map((item) => (
            <div
              key={item.key}
              className="rounded-lg border border-white/10 bg-[#19162a] px-2 py-3"
            >
              <div className="font-mono text-2xl font-medium text-[#ece8f2] tabular-nums sm:text-3xl">
                {item.val}
              </div>
              <div className="mt-1 text-[11px] text-[#9e98b4]">{item.unit}</div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-[#9e98b4]">
        {countdown.arrived
          ? 'Три встречи были в Новосибирске, Томске и Барнауле. Четвёртая уже состоялась.'
          : 'Три встречи уже были: Новосибирск, Томск, Барнаул. Четвёртая будет новогодней.'}
      </p>
    </div>
  );
}

interface MapHubProps {
  keyStatus: KeyStatus;
  openedEnvelopesCount: number;
  bestScore: number;
  scratchedCount: number;
  spinsUsed: number;
  wonCertificatesCount: number;
  memoryBestMoves: number;
  sortBestScore: number;
  arrivalPassed: boolean;
  onArrived: () => void;
  onNavigate: (chapter: ChapterId) => void;
  onResetProgress: () => void;
}

export function MapHub({
  keyStatus,
  openedEnvelopesCount,
  bestScore,
  scratchedCount,
  spinsUsed,
  wonCertificatesCount,
  memoryBestMoves,
  sortBestScore,
  arrivalPassed,
  onArrived,
  onNavigate,
  onResetProgress,
}: MapHubProps) {
  const [selectedCity, setSelectedCity] = useState<string>('novosibirsk');
  const [confirmReset, setConfirmReset] = useState(false);
  const [showWebViewTip, setShowWebViewTip] = useState(() => isInAppBrowser());
  const arrived = arrivalPassed;

  const stops = useMemo(
    () =>
      ROUTE_STOPS.map((stop) =>
        stop.id === 'tomsk' && arrived
          ? {
              ...stop,
              label: 'Встреча состоялась',
              detail: 'Четвёртая встреча состоялась. Новый год встречаем здесь, вместе.',
            }
          : stop,
      ),
    [arrived],
  );
  const activeStop = stops.find((s) => s.id === selectedCity) ?? stops[1];

  const chapters: Array<{
    id: ChapterId;
    index: string;
    title: string;
    meta: string;
    reward: string;
    done: boolean;
    summary: string;
  }> = [
    {
      id: 'envelopes',
      index: '01',
      title: 'Конверты архива',
      meta: `${openedEnvelopesCount}/6 открыто`,
      reward: 'Ключ: Знак EMS',
      done: keyStatus.envelopes,
      summary: 'Первый диалог про HAD, эстафета лидерства, камни и разбор твоей «Распаковки».',
    },
    {
      id: 'arcade',
      index: '02',
      title: 'Смена 30 декабря',
      meta: bestScore > 0 ? `Рекорд: ${bestScore}` : `Цель: ${ARCADE_TARGET_SCORE} очков`,
      reward: 'Ключ: Мандарин',
      done: keyStatus.arcade,
      summary: 'Лови подарки, щенка и котёнка. Уклоняйся от камней и чертежей по ГОСТу.',
    },
    {
      id: 'scratch',
      index: '03',
      title: 'Скретч-записки',
      meta: `${scratchedCount}/6 стёрто`,
      reward: 'Ключ: Роза севера',
      done: keyStatus.scratch,
      summary: 'Шесть карточек с защитным слоем: музыка, сериалы, животные и учёба.',
    },
    {
      id: 'wheel',
      index: '04',
      title: 'Колесо Династии',
      meta: keyStatus.wheel
        ? `${wonCertificatesCount}/9 купонов`
        : `${Math.min(spinsUsed, 4)}/4 круток`,
      reward: 'Ключ: Корона',
      done: keyStatus.wheel,
      summary: 'Крути за сертификатами без повторов. Все купоны останутся в списке.',
    },
    {
      id: 'memory',
      index: '05',
      title: 'Мемори · Архив',
      meta:
        memoryBestMoves > 0
          ? `Рекорд: ${memoryBestMoves} ${getRussianPlural(memoryBestMoves, 'ход', 'хода', 'ходов')}`
          : '8 пар',
      reward: 'Ключ: Колокольчик',
      done: keyStatus.memory,
      summary: 'Найди пары символов года: EMS, HAD, Дискорд, НСК, щенок, котёнок и билет.',
    },
    {
      id: 'route',
      index: '06',
      title: 'Собери дорогу',
      meta: keyStatus.route ? 'Маршрут готов' : '5×5 плиток',
      reward: 'Ключ: Билет',
      done: keyStatus.route,
      summary: 'Проложи путь от Барнаула через Новосибирск в Томск в обход камней.',
    },
    {
      id: 'sort',
      index: '07',
      title: 'Собери вечер',
      meta: sortBestScore > 0 ? `Рекорд: ${sortBestScore}/10` : 'Цель: 10',
      reward: 'Ключ: Кружка чая',
      done: keyStatus.sort,
      summary: 'Раскидай карточки: что берём в праздник, а что оставляем в прошлом.',
    },
  ];

  return (
    <div className="space-y-12 pb-16 animate-fade-up">
      {showWebViewTip && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d9b675]/35 bg-[#1b162c]/95 px-4 py-3 text-xs leading-relaxed text-[#dfd9ec]">
          <span>
            Если открыла ссылку внутри мессенджера, лучше нажми «Открыть в браузере»: так точно
            сохранятся прогресс, купоны и скачается открытка.
          </span>
          <button
            type="button"
            onClick={() => setShowWebViewTip(false)}
            className="shrink-0 font-medium text-[#d9b675] hover:underline"
          >
            Понятно
          </button>
        </div>
      )}

      {/* Hero banner */}
      <section className="surface-card relative overflow-hidden rounded-2xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0e1320]/85 via-[#181526]/65 to-[#181526]/35"
        />

        <div className="relative z-10 grid gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs leading-relaxed tracking-[0.14em] text-[#d9b675]">
              Зимний квест для Ани ·{' '}
              <span className="whitespace-nowrap">
                собрано ключей: {keyStatus.count} из {keyStatus.total}
              </span>
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.08] text-[#ece8f2] sm:text-5xl lg:text-6xl">
              От просьбы отдать отдел до Нового года в Томске
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#c6c0d8] sm:text-base">
              Семь коротких частей вместо обычной открытки. Пройди их в любом порядке, собери все
              семь ключей и наряди ёлку (всего на ней 11 игрушек) перед тем, как открыть письмо.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(keyStatus.allCollected ? 'finale' : 'envelopes')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#a63a4b] px-5 py-2.5 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
              >
                {keyStatus.allCollected ? 'Перейти к ёлке и письму' : 'Начать с конвертов'}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
              {keyStatus.allCollected && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d9b675]">
                  <Sparkles aria-hidden="true" className="h-4 w-4" />
                  Все семь ключей готовы
                </span>
              )}
            </div>
          </div>

          {/* Live Tomsk countdown */}
          <div className="lg:col-span-5">
            <TomskCountdown onArrivedChange={(isArrived) => { if (isArrived) onArrived(); }} />
          </div>
        </div>
      </section>

      {/* Route Map across 3 Siberian cities */}
      <section className="surface-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-semibold text-[#ece8f2]">Маршрут трёх городов</h2>
            <p className="mt-1 text-sm text-[#a8a2bc]">
              Нажми на точку на карте, чтобы прочитать короткую заметку.
            </p>
          </div>
          <p className="font-mono text-xs text-[#9e98b4]">Сибирь · 2026</p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111220] p-4 lg:col-span-8">
            <svg
              viewBox="0 0 690 220"
              role="group"
              aria-label="Схема маршрута между Барнаулом, Новосибирском и Томском"
              className="h-auto w-full"
            >
              {/* Subtle latitude/longitude grid */}
              {[45, 95, 145, 195].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="690"
                  y2={y}
                  stroke="rgba(196,185,224,0.06)"
                  strokeWidth="1"
                />
              ))}
              {[118, 232, 345, 458, 572].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="220"
                  stroke="rgba(196,185,224,0.05)"
                  strokeWidth="1"
                />
              ))}

              {/* Route curves */}
              <path
                d="M 118 162 Q 210 92 345 88"
                fill="none"
                stroke="#d9b675"
                strokeWidth="2"
                strokeDasharray="6 6"
                opacity="0.72"
              />
              <path
                d="M 345 88 Q 470 78 572 146"
                fill="none"
                stroke="#a63a4b"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                opacity="0.9"
              />

              {stops.map((stop) => {
                const isSelected = stop.id === activeStop.id;
                return (
                  <g
                    key={stop.id}
                    transform={`translate(${stop.x}, ${stop.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Выбрать город ${stop.city}`}
                    onClick={() => setSelectedCity(stop.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedCity(stop.id);
                      }
                    }}
                    className="group cursor-pointer focus:outline-none focus-visible:outline-none"
                  >
                    <circle
                      r="24"
                      fill="none"
                      stroke="#d9b675"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                      className="opacity-0 transition-opacity group-focus-visible:opacity-90"
                    />
                    <circle
                      r={isSelected ? 18 : 13}
                      fill={isSelected ? 'rgba(217, 182, 117, 0.2)' : 'rgba(166, 58, 75, 0.14)'}
                    />
                    <circle
                      r={isSelected ? 7.5 : 5.5}
                      fill={stop.id === 'tomsk' ? '#a63a4b' : '#d9b675'}
                      stroke="#ece8f2"
                      strokeWidth="1.5"
                    />
                    <text
                      y={stop.id === 'novosibirsk' ? -24 : 30}
                      textAnchor="middle"
                      fill="#ece8f2"
                      fontSize="15"
                      fontFamily="Manrope, sans-serif"
                      fontWeight={isSelected ? '600' : '500'}
                    >
                      {stop.city}
                    </text>
                    <text
                      y={stop.id === 'novosibirsk' ? -41 : 46}
                      textAnchor="middle"
                      fill="#a8a2bc"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {stop.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="mt-3 border-t border-white/10 pt-3 text-xs text-[#a8a2bc]">
              Между поездками нас держит Дискорд: там проходят главные вечера, когда мы далеко друг от друга.
            </p>
          </div>

          <div className="space-y-4 lg:col-span-4">
            <div className="flex flex-wrap gap-2">
              {stops.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => setSelectedCity(stop.id)}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeStop.id === stop.id
                      ? 'bg-[#2a2240] text-[#ece8f2] border border-[#d9b675]/40'
                      : 'border border-white/10 text-[#a8a2bc] hover:text-[#ece8f2]'
                  }`}
                >
                  {stop.city}
                </button>
              ))}
            </div>
            <div className="border-t border-white/10 pt-4">
              <p className="font-mono text-xs text-[#d9b675]">{activeStop.label}</p>
              <h3 className="mt-1 text-2xl font-semibold text-[#ece8f2]">{activeStop.city}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#b7b1c9]">{activeStop.detail}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 7 Quest Chapters + Finale (balanced 4x2 grid on desktop) */}
      <section>
        <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-3xl font-semibold text-[#ece8f2]">Семь частей дела</h2>
          <p className="text-xs text-[#9e98b4]">
            Собери все семь ключей, чтобы открыть письмо и повесить все 11 игрушек на ёлку
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {chapters.map((chapter) => (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onNavigate(chapter.id)}
              className="surface-card group flex min-h-[192px] flex-col justify-between rounded-2xl p-5 text-left transition-colors hover:border-[#d9b675]/45 hover:bg-[#1f1a31]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-[#a8a2bc]">
                    {chapter.index} · {chapter.meta}
                  </span>
                  {chapter.done && (
                    <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#d9b675]" />
                  )}
                </div>
                <h3 className="mt-3 text-xl font-semibold leading-snug text-[#ece8f2] group-hover:text-[#f5f1fa]">
                  {chapter.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#a8a2bc]">{chapter.summary}</p>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d9b675]">
                  {chapter.done ? 'Пересмотреть' : 'Открыть'}
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
                {!chapter.done && (
                  <span className="truncate text-[10px] text-[#8f89a5]">{chapter.reward}</span>
                )}
              </div>
            </button>
          ))}

          {/* Finale card as balanced 8th slot */}
          <button
            type="button"
            onClick={() => onNavigate('finale')}
            className={`group flex min-h-[192px] flex-col justify-between rounded-2xl border p-5 text-left transition-colors ${
              keyStatus.allCollected
                ? 'border-[#d9b675]/55 bg-[#251d38] hover:bg-[#2c2242]'
                : 'border-[#a63a4b]/35 bg-[#1b1426]/92 hover:border-[#d9b675]/45'
            }`}
          >
            <div>
              <p className="font-mono text-[11px] text-[#d9b675]">
                08 · Финал · {keyStatus.count}/{keyStatus.total}
              </p>
              <h3 className="mt-3 text-xl font-semibold leading-snug text-[#ece8f2]">
                Ёлка и письмо
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#b7b1c9]">
                {keyStatus.allCollected
                  ? 'Все игрушки готовы. Можно наряжать ёлку и запускать салют.'
                  : 'Зайти можно уже сейчас, письмо откроется после всех ключей.'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#d9b675]">
              Открыть финал
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        </div>

        <div className="mt-8 flex justify-end">
          {confirmReset ? (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-white/12 bg-[#161326] px-3.5 py-2 text-xs text-[#c6c0d8]">
              <span>Сбросить весь прогресс и закрыть архив?</span>
              <button
                type="button"
                onClick={onResetProgress}
                className="font-semibold text-[#e08b97] hover:underline"
              >
                Да, сбросить
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-[#a8a2bc] hover:text-[#ece8f2]"
              >
                Отмена
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[34px] items-center gap-1.5 text-xs text-[#847e9a] transition-colors hover:text-[#c6c0d8]"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Начать квест заново
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
