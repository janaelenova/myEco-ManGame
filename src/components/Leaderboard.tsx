import type { LeaderboardEntry } from '../types/game'

type Props = {
  entries: LeaderboardEntry[]
}

export default function Leaderboard({ entries }: Props) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-panel dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Leaderboard</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Top scores from the newsroom.</p>
        </div>
      </div>
      <div className="mt-6 space-y-3">
        {entries.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No leaderboard entries yet.</p>
        ) : (
          entries.map((entry, index) => (
            <div key={entry.id} className="flex items-center justify-between rounded-3xl bg-white px-4 py-4 shadow-sm dark:bg-slate-800">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{index + 1}. {entry.userName}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Level {entry.levelReached} · {entry.outcome === 'WIN' ? 'Win' : 'Loss'}</p>
              </div>
              <p className="text-2xl font-semibold text-brand-700">{entry.score}</p>
            </div>
          ))
        )}
      </div>
    </section>
  )
}
