import { Router } from 'express'
import prisma from '../prisma.js'
import { ActionChoice, SessionStatus } from '@prisma/client'

const router = Router()

const DEFAULT_USER_EMAIL = 'guest@editorinchief.local'

function computeScore(credibility: number, budget: number, views: number) {
  return views + credibility * 10 + budget * 2
}

async function ensureGuestUser() {
  return prisma.user.upsert({
    where: { email: DEFAULT_USER_EMAIL },
    update: { name: 'Guest Editor', updatedAt: new Date() },
    create: {
      email: DEFAULT_USER_EMAIL,
      name: 'Guest Editor',
      passwordHash: 'guest-placeholder',
    },
  })
}

router.post('/', async (req, res) => {
  try {
    const user = await ensureGuestUser()
    const session = await prisma.gameSession.create({
      data: {
        userId: user.id,
        currentLevel: 1,
        credibility: 80,
        budget: 80,
        views: 30,
      },
    })
    res.status(201).json(session)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Could not start game session' })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const session = await prisma.gameSession.findUnique({
      where: { id: req.params.id },
    })
    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }
    res.json(session)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Could not load session' })
  }
})

router.post('/:id/actions', async (req, res) => {
  const { newsCardId, choice } = req.body as { newsCardId: string; choice: 'publish' | 'fact_check' }

  if (!newsCardId || !choice) {
    return res.status(400).json({ error: 'newsCardId and choice are required' })
  }

  try {
    const session = await prisma.gameSession.findUnique({
      where: { id: req.params.id },
      include: { user: true },
    })
    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }
    if (session.status !== SessionStatus.PLAYING) {
      return res.status(400).json({ error: 'Session is already completed' })
    }

    const card = await prisma.newsCard.findUnique({ where: { id: newsCardId } })
    if (!card) {
      return res.status(404).json({ error: 'News card not found' })
    }

    const isPublish = choice === 'publish'
    const deltaCredibility = isPublish ? card.publishCredibilityDelta : card.checkCredibilityDelta
    const deltaBudget = isPublish ? card.publishBudgetDelta : card.checkBudgetDelta
    const deltaViews = isPublish ? card.publishViewsDelta : card.checkViewsDelta

    const updatedCredibility = Math.max(0, session.credibility + deltaCredibility)
    const updatedBudget = Math.max(0, session.budget + deltaBudget)
    const updatedViews = Math.max(0, session.views + deltaViews)
    let nextLevel = session.currentLevel
    let resultingStatus = SessionStatus.PLAYING

    if (updatedCredibility <= 0 || updatedBudget <= 0) {
      resultingStatus = SessionStatus.LOST
    } else {
      const actionsThisLevel = await prisma.sessionAction.count({
        where: {
          gameSessionId: session.id,
          newsCard: { level: session.currentLevel },
        },
      })
      const levelComplete = actionsThisLevel + 1 >= 3
      nextLevel = levelComplete ? Math.min(3, session.currentLevel + 1) : session.currentLevel
      if (session.currentLevel === 3 && levelComplete) {
        resultingStatus = SessionStatus.WON
      }
    }

    const resultLabel = isPublish ? 'risky publish' : 'careful fact-check'
    const action = await prisma.sessionAction.create({
      data: {
        gameSessionId: session.id,
        newsCardId: card.id,
        choice: isPublish ? ActionChoice.PUBLISH : ActionChoice.FACT_CHECK,
        deltaCredibility,
        deltaBudget,
        deltaViews,
        result: resultLabel,
      },
    })

    const updatedSession = await prisma.gameSession.update({
      where: { id: session.id },
      data: {
        credibility: updatedCredibility,
        budget: updatedBudget,
        views: updatedViews,
        currentLevel: nextLevel,
        status: resultingStatus,
        endedAt: resultingStatus === SessionStatus.PLAYING ? undefined : new Date(),
      },
    })

    if (resultingStatus !== SessionStatus.PLAYING) {
      const score = computeScore(updatedCredibility, updatedBudget, updatedViews)
      await prisma.leaderboardEntry.create({
        data: {
          userId: session.userId,
          gameSessionId: session.id,
          score,
          levelReached: nextLevel,
          outcome: resultingStatus === SessionStatus.WON ? 'WIN' : 'LOSS',
        },
      })
    }

    res.json({
      session: updatedSession,
      action,
      outcome: {
        choice,
        deltaCredibility,
        deltaBudget,
        deltaViews,
        nextLevel,
        status: resultingStatus,
        message: card.outcomeText,
      },
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Could not apply action' })
  }
})

export default router
