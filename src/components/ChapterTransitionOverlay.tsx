import {type ChapterId} from '../utils/questLogic';

export interface ChapterStampMeta {
  code: string;
  label: string;
  subtitle: string;
}

export const CHAPTER_STAMP_META: Record<ChapterId, ChapterStampMeta> = {
  map: {
    code: '00',
    label: 'Карта архива',
    subtitle: 'Барнаул · Новосибирск · Томск',
  },
  envelopes: {
    code: '01',
    label: 'Конверты архива',
    subtitle: 'Шесть писем за год',
  },
  arcade: {
    code: '02',
    label: 'Смена 30 декабря',
    subtitle: 'Аркада архива',
  },
  scratch: {
    code: '03',
    label: 'Скретч-записки',
    subtitle: 'Шесть секретных карточек',
  },
  wheel: {
    code: '04',
    label: 'Колесо Династии',
    subtitle: 'Сертификаты и купоны',
  },
  memory: {
    code: '05',
    label: 'Мемори · Архив',
    subtitle: 'Восемь пар символов года',
  },
  route: {
    code: '06',
    label: 'Собери дорогу',
    subtitle: 'Маршрут в Томск',
  },
  sort: {
    code: '07',
    label: 'Собери вечер',
    subtitle: 'Что берём в праздник',
  },
  finale: {
    code: '08',
    label: 'Финал · Ёлка',
    subtitle: 'Личное письмо и салют',
  },
};

export interface TransitionState {
  id: number;
  target: ChapterId;
  direction: 'forward' | 'backward';
}

interface ChapterTransitionOverlayProps {
  transition: TransitionState | null;
}

export function ChapterTransitionOverlay({transition}: ChapterTransitionOverlayProps) {
  if (!transition) return null;

  const meta = CHAPTER_STAMP_META[transition.target];
  const wipeClass =
    transition.direction === 'forward' ? 'archive-wipe-forward' : 'archive-wipe-backward';

  return (
    <div
      key={transition.id}
      aria-hidden="true"
      className={`archive-wipe-overlay ${wipeClass} fixed inset-0 z-[45] flex items-center justify-center pointer-events-none select-none overflow-hidden`}
    >
      {/* Subtle archival paper tab edges */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-px bg-[#d9b675]/55" />
      <div className="pointer-events-none absolute inset-y-0 left-2 w-px bg-[#d9b675]/20" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-[#d9b675]/55" />
      <div className="pointer-events-none absolute inset-y-0 right-2 w-px bg-[#d9b675]/20" />

      {/* Centered gold dossier stamp */}
      <div className="archive-stamp-card relative px-8 py-6 text-center sm:px-12 sm:py-7">
        {/* Corner brackets */}
        <span className="absolute top-0 left-0 h-3.5 w-3.5 border-t-2 border-l-2 border-[#d9b675]/80" />
        <span className="absolute top-0 right-0 h-3.5 w-3.5 border-t-2 border-r-2 border-[#d9b675]/80" />
        <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#d9b675]/80" />
        <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-[#d9b675]/80" />

        <div className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#d9b675]/90">
          {`Архив EMS · Раздел ${meta.code}`}
        </div>

        <div className="mx-auto my-3 h-px w-24 bg-[#d9b675]/45" />

        <div className="font-display text-3xl font-semibold tracking-wide text-[#ece8f2] sm:text-4xl">
          {meta.label}
        </div>

        <div className="mt-2 font-mono text-[11px] tracking-[0.14em] text-[#a8a2bc]">
          {meta.subtitle}
        </div>
      </div>
    </div>
  );
}
