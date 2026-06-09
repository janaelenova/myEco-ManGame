import level1 from './level1.json'
import level2 from './level2.json'
import level3 from './level3.json'

export type LevelLink = { label: string; url: string }

export type LevelAward = { title: string; description: string; icon: string }

export type LevelContent = {
  concept: string
  points: string[]
  explanation: string
  award: LevelAward
  links: LevelLink[]
}

// Index-aligned with the `levels` maze array in App.tsx (level 0 -> level1.json).
export const levelContent: LevelContent[] = [level1, level2, level3]
