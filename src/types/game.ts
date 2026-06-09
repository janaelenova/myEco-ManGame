export type NewsCard = {
  id: string
  title: string
  snippet: string
  source: string
  level: number
  type: string
  publishCredibilityDelta: number
  publishBudgetDelta: number
  publishViewsDelta: number
  checkCredibilityDelta: number
  checkBudgetDelta: number
  checkViewsDelta: number
  outcomeText: string
}

export type GameSession = {
  id: string
  currentLevel: number
  credibility: number
  budget: number
  views: number
  status: 'PLAYING' | 'WON' | 'LOST'
  startedAt: string
  endedAt?: string | null
}

export type ActionOutcome = {
  choice: 'publish' | 'fact_check'
  deltaCredibility: number
  deltaBudget: number
  deltaViews: number
  nextLevel: number
  status: 'PLAYING' | 'WON' | 'LOST'
  message: string
}

export type LeaderboardEntry = {
  id: string
  userName: string
  score: number
  levelReached: number
  outcome: 'WIN' | 'LOSS'
  createdAt: string
}
