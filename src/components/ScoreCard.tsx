import type { LevelContent } from '../data/levels'

type ScoreCardProps = {
  content: LevelContent
  collected: number[]
  revealed: boolean
}

// Shows the collected letters; each collected letter (by reading-order index) lights up.
// The concept name stays hidden until every letter is collected, then it is revealed.
const ScoreCard = ({ content, collected, revealed }: ScoreCardProps) => {
  const collectedSet = new Set(collected)

  return (
    <div className="flex items-center gap-3">
      <p className="whitespace-nowrap text-xs uppercase tracking-[0.3em] text-cyan-300">
        {revealed ? `Exposing: ${content.concept}` : 'Exposing'}
      </p>
      <div className="flex flex-wrap gap-1">
        {content.points.map((letter, index) => {
          const lit = collectedSet.has(index)
          return (
            <span
              key={index}
              className={`flex h-7 w-7 items-center justify-center rounded border text-xs font-bold uppercase transition ${
                lit
                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.4)]'
                  : 'border-slate-700 bg-slate-900/60 text-slate-700'
              }`}
            >
              {lit ? letter : '_'}
            </span>
          )
        })}
      </div>
    </div>
  )
}

export default ScoreCard
