import type { LevelContent } from '../data/levels'
import { formatTime } from '../utils'

type LevelClearedModalProps = {
  content: LevelContent
  isFinalLevel: boolean
  onContinue: () => void
  time: number
  bestTime: number | undefined
}

// Shown when a level's board is cleared. Explains the concept (ELI5) with links,
// then lets the player advance (or finish on the last level).
const LevelClearedModal = ({ content, isFinalLevel, onContinue, time, bestTime }: LevelClearedModalProps) => {
  const isNewBest = bestTime === undefined || time <= bestTime
  return (
  <div className="absolute inset-0 z-30 flex items-start justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm">
    <div className="my-auto w-full max-w-lg rounded-[2rem] border border-cyan-500/30 bg-slate-950/95 p-8 shadow-[0_0_80px_rgba(14,165,233,0.25)]">
      <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">
        {isFinalLevel ? 'Planet Saved' : 'Level Cleared'}
      </p>
      <h2 className="mt-2 text-3xl font-bold text-emerald-300">{content.concept}</h2>
      <div className="mt-4 flex items-center gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-500/20 text-2xl shadow-[0_0_20px_rgba(52,211,153,0.4)]">
          {content.award.icon}
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-emerald-400">Award Unlocked</p>
          <p className="mt-0.5 font-bold text-white">{content.award.title}</p>
          <p className="mt-0.5 text-sm text-slate-400">{content.award.description}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-4 text-sm">
        <span className="text-slate-300">Time: <span className="font-mono text-white">{formatTime(time)}</span></span>
        {bestTime !== undefined && !isNewBest && (
          <span className="text-slate-500">Best: <span className="font-mono text-slate-300">{formatTime(bestTime)}</span></span>
        )}
        {isNewBest && (
          <span className="font-semibold text-amber-400">★ New Best!</span>
        )}
      </div>
      <p className="mt-4 text-sm leading-relaxed text-slate-300">{content.explanation}</p>
      {content.links.length > 0 && (
        <div className="mt-5 flex flex-col gap-2">
          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Learn more</p>
          {content.links.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-cyan-300 underline decoration-cyan-500/40 underline-offset-4 transition hover:text-cyan-200"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={onContinue}
        className="mt-7 w-full rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400"
      >
        {isFinalLevel ? 'Finish' : 'Continue'}
      </button>
    </div>
  </div>
  )
}

export default LevelClearedModal
