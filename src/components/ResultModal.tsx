import type { ActionOutcome } from '../types/game'

type Props = {
  outcome: ActionOutcome
  onContinue: () => void
  isFinal?: boolean
}

export default function ResultModal({ outcome, onContinue, isFinal = false }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-xl rounded-[2rem] border border-slate-200 bg-white p-6 shadow-panel dark:border-slate-700 dark:bg-slate-950">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-brand-700">Result</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{outcome.status === 'WON' ? 'Victory' : outcome.status === 'LOST' ? 'Game Over' : 'Action Recorded'}</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs uppercase tracking-[0.24em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{outcome.choice === 'publish' ? 'Publish' : 'Fact-check'}</span>
        </div>
        <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">{outcome.message}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-3xl bg-slate-50 p-4 text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-200">
            Credibility <span className="block text-xl font-semibold">{outcome.deltaCredibility > 0 ? '+' : ''}{outcome.deltaCredibility}</span>
          </div>
          <div className="rounded-3xl bg-slate-50 p-4 text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-200">
            Budget <span className="block text-xl font-semibold">{outcome.deltaBudget > 0 ? '+' : ''}{outcome.deltaBudget}</span>
          </div>
          <div className="rounded-3xl bg-slate-50 p-4 text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-200">
            Views <span className="block text-xl font-semibold">{outcome.deltaViews > 0 ? '+' : ''}{outcome.deltaViews}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onContinue}
          className="mt-6 inline-flex items-center justify-center rounded-3xl bg-brand-700 px-6 py-3 text-base font-semibold text-white transition hover:bg-brand-800"
        >
          {isFinal ? 'Review Leaderboard' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
