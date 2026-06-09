import { Router } from 'express'
import prisma from '../prisma.js'

const router = Router()

router.get('/', async (req, res) => {
  const level = Number(req.query.level ?? 1)
  try {
    const cards = await prisma.newsCard.findMany({
      where: { level },
      orderBy: { createdAt: 'asc' },
    })
    res.json(cards)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to load news cards' })
  }
})

export default router
