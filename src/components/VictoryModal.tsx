import type { LevelContent } from '../data/levels'
import { formatTime } from '../utils'

type VictoryModalProps = {
  levelContent: LevelContent[]
  bestTimes: Record<number, number>
  onRestart: () => void
}

const VictoryModal = ({ levelContent, bestTimes, onRestart }: VictoryModalProps) => (
  <div className="absolute inset-0 z-30 flex items-start justify-center overflow-y-auto bg-slate-950/85 p-4 backdrop-blur-sm">
    <div className="my-auto w-full max-w-lg rounded-[2rem] border border-amber-500/40 bg-slate-950/98 p-8 shadow-[0_0_100px_rgba(251,191,36,0.3)]">
      <div className="flex flex-col items-center text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/20 text-5xl shadow-[0_0_50px_rgba(251,191,36,0.6)]">
          🏆
        </div>
        <p className="mt-5 text-xs uppercase tracking-[0.4em] text-amber-400">All Levels Complete</p>
        <h2 className="mt-1 text-4xl font-bold text-white">Planet Saved!</h2>
        <p className="mt-2 text-sm text-slate-400">You exposed every eco-myth. Three badges earned:</p>
      </div>
      <div className="mt-6 flex flex-col gap-3">
        {levelContent.map((content, index) => (
          <div
            key={index}
            className="flex items-center gap-4 rounded-2xl border border-amber-500/25 bg-amber-500/8 p-4"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/20 text-xl shadow-[0_0_18px_rgba(251,191,36,0.45)]">
              {content.award.icon}
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-amber-400">{content.concept}</p>
              <p className="font-bold text-white">{content.award.title}</p>
              <p className="text-sm text-slate-400">{content.award.description}</p>
              {bestTimes[index] !== undefined && (
                <p className="mt-0.5 font-mono text-xs text-amber-400">Best: {formatTime(bestTimes[index])}</p>
              )}
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onRestart}
        className="mt-7 w-full rounded-full bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
      >
        Play Again
      </button>
    </div>
  </div>
)

export default VictoryModal
