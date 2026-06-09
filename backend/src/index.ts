import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import newsCardRoutes from './routes/newsCards.js'
import gameSessionRoutes from './routes/gameSessions.js'
import leaderboardRoutes from './routes/leaderboard.js'
import { seedDefaultNewsCards } from './lib/seed.js'

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'editor-in-chief-backend' })
})

app.use('/api/news-cards', newsCardRoutes)
app.use('/api/game-sessions', gameSessionRoutes)
app.use('/api/leaderboard', leaderboardRoutes)

app.post('/api/seed-news-cards', async (_req, res) => {
  try {
    await seedDefaultNewsCards()
    res.status(200).json({ message: 'News cards seeded successfully' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Could not seed news cards' })
  }
})

const port = Number(process.env.PORT ?? 4000)
app.listen(port, () => {
  console.log(`Editor-in-Chief backend running on http://localhost:${port}`)
})
