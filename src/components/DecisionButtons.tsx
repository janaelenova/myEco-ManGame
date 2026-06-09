type Props = {
  onChoose: (choice: 'publish' | 'fact_check') => void
  disabled?: boolean
}

export default function DecisionButtons({ onChoose, disabled }: Props) {
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChoose('publish')}
        className="rounded-3xl bg-brand-700 px-5 py-4 text-base font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Publish Immediately
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChoose('fact_check')}
        className="rounded-3xl border border-slate-300 bg-white px-5 py-4 text-base font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-900"
      >
        Fact-Check / Investigate
      </button>
    </div>
  )
}
