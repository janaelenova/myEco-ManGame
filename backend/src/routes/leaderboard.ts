import { Router } from 'express'
import prisma from '../prisma.js'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const entries = await prisma.leaderboardEntry.findMany({
      orderBy: { score: 'desc' },
      take: 10,
      include: { user: true, gameSession: true },
    })
    res.json(entries.map((entry) => ({
      id: entry.id,
      userName: entry.user.name,
      score: entry.score,
      levelReached: entry.levelReached,
      outcome: entry.outcome,
      createdAt: entry.createdAt,
    })))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to load leaderboard' })
  }
})

export default router
