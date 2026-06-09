import type { GameSession } from '../types/game'

type Props = {
  session: GameSession
}

export default function StatsPanel({ session }: Props) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-panel dark:border-slate-700 dark:bg-slate-900">
      <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Editorial Dashboard</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Credibility</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{session.credibility}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Budget</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">${session.budget}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Views</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{session.views}</p>
        </div>
      </div>
      <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">Current level: {session.currentLevel} / 3</p>
    </section>
  )
}
