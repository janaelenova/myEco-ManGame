import type { NewsCard } from '../types/game'

type Props = {
  card: NewsCard
}

export default function NewsCardPanel({ card }: Props) {
  return (
    <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-panel dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3 text-sm text-slate-500 dark:text-slate-400">
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs uppercase tracking-[0.24em] dark:bg-slate-800">Level {card.level}</span>
        <span className="text-xs uppercase tracking-[0.2em] text-slate-400">{card.type}</span>
      </div>
      <h3 className="mt-4 text-2xl font-semibold text-slate-900 dark:text-slate-100">{card.title}</h3>
      <p className="mt-4 text-slate-600 dark:text-slate-300">{card.snippet}</p>
      <div className="mt-6 rounded-3xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
        Source: <span className="font-medium text-slate-900 dark:text-slate-100">{card.source}</span>
      </div>
    </article>
  )
}
