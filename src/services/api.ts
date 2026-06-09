import axios from 'axios'
import type { ActionOutcome, GameSession, LeaderboardEntry, NewsCard } from '../types/game'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api',
})

export async function createGameSession() {
  const response = await api.post<GameSession>('/game-sessions')
  return response.data
}

export async function loadGameSession(sessionId: string) {
  const response = await api.get<GameSession>(`/game-sessions/${sessionId}`)
  return response.data
}

export async function fetchNewsCards(level: number) {
  const response = await api.get<NewsCard[]>('/news-cards', { params: { level } })
  return response.data
}

export async function submitSessionAction(sessionId: string, newsCardId: string, choice: 'publish' | 'fact_check') {
  const response = await api.post<{ session: GameSession; action: unknown; outcome: ActionOutcome }>(
    `/game-sessions/${sessionId}/actions`,
    { newsCardId, choice },
  )
  return response.data
}

export async function fetchLeaderboard() {
  const response = await api.get<LeaderboardEntry[]>('/leaderboard')
  return response.data
}
