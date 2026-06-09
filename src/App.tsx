import { useEffect, useRef, useState } from 'react'
import { levelContent } from './data/levels'
import ScoreCard from './components/ScoreCard'
import LevelClearedModal from './components/LevelClearedModal'
import VictoryModal from './components/VictoryModal'
import { formatTime } from './utils'

type Vec2 = { x: number; y: number }
type Direction = Vec2
type Difficulty = 'easy' | 'hard'
type PlayerMode = 'solo' | 'duo'

type Ghost = {
  id: string
  x: number
  y: number
  dx: number
  dy: number
  color: string
  speed: number
}

type Level = {
  title: string
  speed: number
  map: number[][]
  portalTiles?: Vec2[]
  movingWalls?: Vec2[]
}

const TILE_SIZE = 30
const COLUMNS = 21
const ROWS = 13
const TILE_CENTER = TILE_SIZE / 2
const GRID_WIDTH = COLUMNS * TILE_SIZE
const GRID_HEIGHT = ROWS * TILE_SIZE

const directionMap: Record<string, Direction> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
}

const parseMaze = (rows: string[]) => rows.map((row) => row.split('').map(Number))

const levels: Level[] = [
  {
    title: 'Level 1',
    speed: 52,
    map: parseMaze([
      '111111111111111111111',
      '100000000020000000001',
      '101110111010111011101',
      '102000100000001000201',
      '101010101110101010101',
      '100010100000001010001',
      '111010101011101010111',
      '100000100000001000001',
      '101110111010111011101',
      '102000000010000000201',
      '101011101111101110101',
      '100000000000000000001',
      '111111111111111111111',
    ]),
  },
  {
    title: 'Level 2',
    speed: 70,
    portalTiles: [
      { x: 1, y: 1 },
      { x: 19, y: 1 },
      { x: 1, y: 11 },
      { x: 19, y: 11 },
    ],
    map: parseMaze([
      '111111111111111111111',
      '103000000020000000301',
      '101110111010111011101',
      '102000100000001000201',
      '101010101110101010101',
      '100010100000001010001',
      '111010101011101010111',
      '100000100000001000001',
      '101110111010111011101',
      '102000000010000000201',
      '101011701111101710101',
      '103000000020000000301',
      '111111111111111111111',
    ]),
  },
  {
    title: 'Level 3',
    speed: 88,
    movingWalls: [
      { x: 7, y: 3 },
      { x: 13, y: 3 },
      { x: 7, y: 9 },
      { x: 13, y: 9 },
    ],
    map: parseMaze([
      '111111111111111111111',
      '100020020020020020001',
      '101110111011101110101',
      '102007100070001000201',
      '101010101110101010101',
      '100010100000001010001',
      '111010101011101010111',
      '100000100000001000001',
      '101110111010111011101',
      '102000000010000000201',
      '101013101111101310101',
      '100020020020020020001',
      '111111111111111111111',
    ]),
  },
]

const distSquared = (a: Vec2, b: Vec2) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
const countDots = (map: number[][]) => {
  let total = 0
  for (const row of map) for (const tile of row) if (tile === 2) total += 1
  return total
}

// Dev-time guard: each level's word must have at least as many letters as the board has
// pellets, and there must be one content entry per maze level.
if (import.meta.env.DEV) {
  if (levelContent.length !== levels.length) {
    console.error(`[level-content] ${levelContent.length} content entries for ${levels.length} levels.`)
  }
  levels.forEach((level, index) => {
    const pellets = countDots(level.map)
    const letters = levelContent[index]?.points.length ?? 0
    if (letters < pellets) {
      console.error(`[level-content] Level ${index + 1}: ${pellets} pellets but only ${letters} letters in the word.`)
    }
  })
}
// Randomness lives at module scope so it isn't flagged as impure inside render-phase functions.
const randomIndex = (length: number) => Math.floor(Math.random() * length)

const nearestPlayer = (from: Vec2, players: Array<{ x: number; y: number }>): Vec2 => {
  let best = { x: players[0].x, y: players[0].y }
  let bestDist = Infinity
  for (const player of players) {
    const distance = distSquared(player, from)
    if (distance < bestDist) {
      bestDist = distance
      best = { x: player.x, y: player.y }
    }
  }
  return best
}

const App = () => {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const animationRef = useRef<number | null>(null)
  const gameStateRef = useRef<'ready' | 'playing' | 'paused' | 'victory' | 'gameover' | 'cleared'>('ready')
  const mazeRef = useRef<number[][]>([])
  const playersRef = useRef<Array<{ x: number; y: number }>>([])
  const ghostsRef = useRef<Ghost[]>([])
  const audioContextRef = useRef<AudioContext | null>(null)
  const timeRef = useRef(0)
  const lastTimeRef = useRef(0)
  const ghostAccRef = useRef(0)
  const dotsLeftRef = useRef(0)
  const levelIndexRef = useRef(0)
  const pausedRef = useRef(false)
  const difficultyRef = useRef<Difficulty>('easy')
  const playerModeRef = useRef<PlayerMode>('solo')
  const letterIndexByCellRef = useRef<Map<string, number>>(new Map())
  const collectedLettersRef = useRef<Set<number>>(new Set())
  const levelTimeRef = useRef(0)
  const lastDisplayedSecondRef = useRef(-1)
  const bestTimesRef = useRef<Record<number, number>>((() => {
    try { return JSON.parse(localStorage.getItem('eco-man-best-times') ?? '{}') as Record<number, number> } catch { return {} }
  })())

  const [gameState, setGameState] = useState<'ready' | 'playing' | 'paused' | 'victory' | 'gameover' | 'cleared'>('ready')
  const [paused, setPaused] = useState(false)
  const [levelIndex, setLevelIndex] = useState(0)
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [collectedLetters, setCollectedLetters] = useState<number[]>([])
  const [message, setMessage] = useState('Press Start to begin the full-screen arcade run.')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [playerMode, setPlayerMode] = useState<PlayerMode>('solo')
  const [completedLevels, setCompletedLevels] = useState<number[]>([])
  const [bestTimes, setBestTimes] = useState<Record<number, number>>(bestTimesRef.current)
  const [displayTime, setDisplayTime] = useState(0)
  const [levelTime, setLevelTime] = useState(0)

  const currentLevel = levels[levelIndex]
  const wordRevealed = collectedLetters.length >= countDots(currentLevel.map)

  useEffect(() => {
    gameStateRef.current = gameState
  }, [gameState])

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    levelIndexRef.current = levelIndex
  }, [levelIndex])

  useEffect(() => {
    difficultyRef.current = difficulty
  }, [difficulty])

  useEffect(() => {
    playerModeRef.current = playerMode
  }, [playerMode])

  const ensureAudio = () => {
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      audioContextRef.current = new AudioContextClass()
    }
    const ctx = audioContextRef.current
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }

  const playTone = (frequency: number, duration: number, volume = 0.14) => {
    const ctx = ensureAudio()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = frequency
    gain.gain.value = volume
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + duration)
  }

  const playSFX = (type: 'collect' | 'hit' | 'level' | 'victory' | 'start') => {
    if (type === 'start') return playTone(520, 0.1, 0.14)
    if (type === 'collect') return playTone(860, 0.08, 0.12)
    if (type === 'hit') return playTone(180, 0.18, 0.14)
    if (type === 'level') return playTone(560, 0.12, 0.12)
    if (type === 'victory') return playTone(780, 0.24, 0.14)
  }

  const isWall = (x: number, y: number, time: number) => {
    if (y < 0 || y >= ROWS || x < 0 || x >= COLUMNS) return true
    const tile = mazeRef.current[y]?.[x] ?? 1
    if (tile === 1) return true
    const movingWalls = levels[levelIndexRef.current].movingWalls
    if (movingWalls) {
      for (const wall of movingWalls) {
        if (wall.x === x && wall.y === y) {
          return Math.floor(time / 400) % 2 === 0
        }
      }
    }
    return false
  }

  const isPortal = (x: number, y: number) => levels[levelIndexRef.current].portalTiles?.some((tile) => tile.x === x && tile.y === y) ?? false

  // Set up the refs (maze, players, ghosts, counters, letter map) for a level.
  // No React state — safe to call from effects and idempotent for StrictMode.
  const initLevelRefs = (index: number) => {
    const map = levels[index].map.map((row) => [...row])
    mazeRef.current = map
    dotsLeftRef.current = countDots(map)
    levelIndexRef.current = index
    ghostAccRef.current = 0
    // Number each pellet in reading order so pellet i carries the word's i-th letter.
    const letterMap = new Map<string, number>()
    let ordinal = 0
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLUMNS; x += 1) {
        if (map[y][x] === 2) {
          letterMap.set(`${x},${y}`, ordinal)
          ordinal += 1
        }
      }
    }
    letterIndexByCellRef.current = letterMap
    collectedLettersRef.current = new Set()
    levelTimeRef.current = 0
    lastDisplayedSecondRef.current = -1
    playersRef.current = playerModeRef.current === 'duo'
      ? [{ x: 1, y: 1 }, { x: 19, y: 11 }]
      : [{ x: 1, y: 1 }]
    ghostsRef.current = [
      { id: 'g1', x: 10, y: 5, dx: 0, dy: 0, color: '#f87171', speed: levels[index].speed },
      { id: 'g2', x: 10, y: 7, dx: 0, dy: 0, color: '#fbbf24', speed: levels[index].speed },
      { id: 'g3', x: 9, y: 6, dx: 0, dy: 0, color: '#38bdf8', speed: levels[index].speed },
    ]
  }

  const loadLevel = (index: number) => {
    initLevelRefs(index)
    setLevelIndex(index)
    setCollectedLetters([])
    setDisplayTime(0)
    setLevelTime(0)
    setMessage(index === 0 ? 'Use the full screen arrow keys and WASD to collect verified eco-facts.' : 'New level loaded. The maze is now harder.')
  }

  useEffect(() => {
    initLevelRefs(0)
  }, [])

  const resetGame = () => {
    loadLevel(0)
    setGameState('ready')
    setPaused(false)
    setCompletedLevels([])
    setMessage('Press Start to begin the full-screen arcade run.')
  }

  const gameOver = (text: string) => {
    setGameState('gameover')
    setPaused(false)
    setMessage(text)
    playSFX('hit')
  }

  const winGame = () => {
    setGameState('victory')
    setMessage('Planet Saved! You exposed the corporate greenwashing.')
    playSFX('victory')
  }

  const startGame = () => {
    if (gameStateRef.current === 'ready' || gameStateRef.current === 'victory') {
      loadLevel(0)
      setGameState('playing')
      setPaused(false)
      setMessage('Go! Collect every verified fact and avoid the lies.')
      playSFX('start')
    } else if (gameStateRef.current === 'gameover') {
      loadLevel(levelIndexRef.current)
      setGameState('playing')
      setPaused(false)
      setMessage(`Back in it! Retry ${levels[levelIndexRef.current].title}.`)
      playSFX('start')
    }
  }

  const handleFullscreenChange = () => {
    setIsFullscreen(Boolean(document.fullscreenElement))
  }

  const enterFullscreen = () => {
    if (!wrapperRef.current) return
    wrapperRef.current.requestFullscreen?.()
  }

  const exitFullscreen = () => {
    document.exitFullscreen?.()
  }

  const toggleFullscreen = () => {
    if (isFullscreen) exitFullscreen()
    else enterFullscreen()
  }

  useEffect(() => {
    window.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => window.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const pauseGame = () => {
    if (gameStateRef.current !== 'playing') return
    setPaused(true)
    setGameState('paused')
    setMessage('Game paused. Press Resume to continue or Stop to restart.')
  }

  const resumeGame = () => {
    if (gameStateRef.current !== 'paused') return
    setPaused(false)
    setGameState('playing')
    setMessage('Game resumed. Keep chasing the facts!')
  }

  const getTile = (x: number, y: number) => mazeRef.current[y]?.[x] ?? 1

  // Board cleared: freeze the game (loop only steps while 'playing') and show the concept modal.
  const handleLevelClear = () => {
    playSFX('level')
    setCompletedLevels((prev) => prev.includes(levelIndexRef.current) ? prev : [...prev, levelIndexRef.current])
    const elapsed = Math.round(levelTimeRef.current / 100) / 10
    const prev = bestTimesRef.current[levelIndexRef.current]
    if (prev === undefined || elapsed < prev) {
      bestTimesRef.current = { ...bestTimesRef.current, [levelIndexRef.current]: elapsed }
      setBestTimes({ ...bestTimesRef.current })
      localStorage.setItem('eco-man-best-times', JSON.stringify(bestTimesRef.current))
    }
    setLevelTime(elapsed)
    setGameState('cleared')
  }

  const handleContinue = () => {
    if (levelIndexRef.current === levels.length - 1) {
      winGame()
      return
    }
    loadLevel(levelIndexRef.current + 1)
    setGameState('playing')
  }

  const collectDot = (index: number) => {
    const player = playersRef.current[index]
    if (!player || getTile(player.x, player.y) !== 2) return
    const ordinal = letterIndexByCellRef.current.get(`${player.x},${player.y}`)
    mazeRef.current[player.y][player.x] = 0
    dotsLeftRef.current = Math.max(0, dotsLeftRef.current - 1)
    if (ordinal !== undefined) {
      collectedLettersRef.current.add(ordinal)
      setCollectedLetters([...collectedLettersRef.current])
    }
    playSFX('collect')
    if (dotsLeftRef.current === 0) handleLevelClear()
  }

  const checkCollisions = () => {
    for (const ghost of ghostsRef.current) {
      for (const player of playersRef.current) {
        if (ghost.x === player.x && ghost.y === player.y) {
          gameOver('Caught by a greenwash ghost — the planet loses this round.')
          return
        }
      }
    }
  }

  // One key press = one tile of movement (discrete grid movement).
  const movePlayer = (index: number, dir: Direction) => {
    if (gameStateRef.current !== 'playing' || pausedRef.current) return
    const player = playersRef.current[index]
    if (!player) return
    const nx = player.x + dir.x
    const ny = player.y + dir.y
    if (isWall(nx, ny, timeRef.current)) return
    player.x = nx
    player.y = ny
    collectDot(index)
    checkCollisions()
  }

  const chooseGhostDir = (ghost: Ghost, time: number) => {
    const directions: Direction[] = [
      { x: 0, y: -1 },
      { x: 0, y: 1 },
      { x: -1, y: 0 },
      { x: 1, y: 0 },
    ]

    const available = directions.filter((dir) => !isWall(ghost.x + dir.x, ghost.y + dir.y, time))
    if (available.length === 0) {
      ghost.dx = 0
      ghost.dy = 0
      return
    }

    const ghostTile = { x: ghost.x, y: ghost.y }
    const players = playersRef.current
    // Spread the hunt so ghosts don't clump: g1 -> player 1, g2 -> player 2, g3 -> nearest.
    let target: Vec2
    if (ghost.id === 'g1' && players[0]) target = { x: players[0].x, y: players[0].y }
    else if (ghost.id === 'g2' && players[1]) target = { x: players[1].x, y: players[1].y }
    else target = nearestPlayer(ghostTile, players)

    // BFS pathfinding on every level (no more greedy straight-line tracking).
    const path = findBestDirection(ghostTile, target, time)
    ghost.dx = path.x
    ghost.dy = path.y
  }

  const findBestDirection = (start: Vec2, target: Vec2, time: number): Direction => {
    const queue: Array<{ x: number; y: number; first: Direction | null }> = []
    const visited = new Set<string>()
    const directions: Direction[] = [
      { x: 0, y: -1 },
      { x: 0, y: 1 },
      { x: -1, y: 0 },
      { x: 1, y: 0 },
    ]

    for (const dir of directions) {
      const nx = start.x + dir.x
      const ny = start.y + dir.y
      if (!isWall(nx, ny, time)) queue.push({ x: nx, y: ny, first: dir })
    }

    while (queue.length) {
      const current = queue.shift()!
      const key = `${current.x},${current.y}`
      if (visited.has(key)) continue
      visited.add(key)
      if (current.x === target.x && current.y === target.y && current.first) return current.first
      for (const dir of directions) {
        const nx = current.x + dir.x
        const ny = current.y + dir.y
        const nextKey = `${nx},${ny}`
        if (visited.has(nextKey) || isWall(nx, ny, time)) continue
        queue.push({ x: nx, y: ny, first: current.first || dir })
      }
    }

    return directions[randomIndex(directions.length)]
  }

  // One tick = one tile of ghost movement, keeping ghosts on the grid like the players.
  const stepGhost = (ghost: Ghost, time: number) => {
    chooseGhostDir(ghost, time)
    ghost.x += ghost.dx
    ghost.y += ghost.dy
    if (isPortal(ghost.x, ghost.y)) {
      const destinations = levels[levelIndexRef.current].portalTiles?.filter((tile) => tile.x !== ghost.x || tile.y !== ghost.y)
      if (destinations && destinations.length) {
        const pick = destinations[randomIndex(destinations.length)]
        ghost.x = pick.x
        ghost.y = pick.y
      }
    }
  }

  const tickGhosts = (time: number) => {
    ghostsRef.current.forEach((ghost) => stepGhost(ghost, time))
    checkCollisions()
  }

  const drawScene = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const cssWidth = canvas.clientWidth
    const cssHeight = canvas.clientHeight
    const scale = Math.min(cssWidth / GRID_WIDTH, cssHeight / GRID_HEIGHT)
    const offsetX = (cssWidth - GRID_WIDTH * scale) / 2
    const offsetY = (cssHeight - GRID_HEIGHT * scale) / 2

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, offsetX * dpr, offsetY * dpr)

    ctx.fillStyle = '#020617'
    ctx.fillRect(0, 0, GRID_WIDTH, GRID_HEIGHT)

    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLUMNS; x += 1) {
        const tile = getTile(x, y)
        const px = x * TILE_SIZE
        const py = y * TILE_SIZE
        if (tile === 1) {
          ctx.fillStyle = '#071826'
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE)
          ctx.strokeStyle = '#0ec9ff'
          ctx.lineWidth = 2
          ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4)
        }
        if (tile === 2) {
          const ordinal = letterIndexByCellRef.current.get(`${x},${y}`)
          const letter = ordinal !== undefined ? levelContent[levelIndexRef.current].points[ordinal] : undefined
          ctx.save()
          ctx.translate(px + TILE_CENTER, py + TILE_CENTER)
          ctx.rotate((15 * Math.PI) / 180)
          const size = 20
          ctx.fillStyle = '#062a22'
          ctx.strokeStyle = '#34d399'
          ctx.lineWidth = 2
          ctx.shadowColor = '#34d399'
          ctx.shadowBlur = 8
          ctx.fillRect(-size / 2, -size / 2, size, size)
          ctx.strokeRect(-size / 2, -size / 2, size, size)
          ctx.shadowBlur = 0
          if (letter) {
            ctx.fillStyle = '#ecfccb'
            ctx.font = 'bold 14px Inter, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(letter.toUpperCase(), 0, 1)
          }
          ctx.restore()
        }
        if (tile === 3) {
          ctx.fillStyle = '#0ea5e9'
          ctx.fillRect(px + 6, py + 6, TILE_SIZE - 12, TILE_SIZE - 12)
        }
        if (tile === 7) {
          ctx.fillStyle = '#facc15'
          ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8)
        }
      }
    }

    ghostsRef.current.forEach((ghost) => {
      ctx.save()
      ctx.translate(ghost.x * TILE_SIZE + TILE_CENTER, ghost.y * TILE_SIZE + TILE_CENTER)
      ctx.fillStyle = ghost.color
      ctx.shadowColor = ghost.color
      ctx.shadowBlur = 18
      ctx.beginPath()
      ctx.arc(0, 0, 12, Math.PI, 0)
      ctx.lineTo(14, 12)
      ctx.quadraticCurveTo(6, 4, 0, 12)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    })

    playersRef.current.forEach((player, index) => {
      ctx.save()
      ctx.translate(player.x * TILE_SIZE + TILE_CENTER, player.y * TILE_SIZE + TILE_CENTER)
      ctx.fillStyle = index === 0 ? '#34d399' : '#60a5fa'
      ctx.shadowColor = ctx.fillStyle
      ctx.shadowBlur = 16
      ctx.beginPath()
      ctx.arc(0, 0, 12, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ecfccb'
      ctx.font = 'bold 12px Inter, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(index === 0 ? 'E' : 'R', 0, 4)
      ctx.restore()
    })
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const parent = canvas.parentElement
    const resizeCanvas = () => {
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.style.width = `${Math.floor(rect.width)}px`
      canvas.style.height = `${Math.floor(rect.height)}px`
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    const frame = (time: number) => {
      timeRef.current = time
      const delta = lastTimeRef.current ? time - lastTimeRef.current : 0
      lastTimeRef.current = time

      if (gameStateRef.current === 'playing' && !pausedRef.current) {
        levelTimeRef.current += delta
        const secs = Math.floor(levelTimeRef.current / 1000)
        if (secs !== lastDisplayedSecondRef.current) {
          lastDisplayedSecondRef.current = secs
          setDisplayTime(secs)
        }
        const difficultyFactor = difficultyRef.current === 'easy' ? 0.65 : 1
        const speed = levels[levelIndexRef.current].speed * difficultyFactor * 0.47
        const stepMs = Math.round(6000 / speed)
        ghostAccRef.current += delta
        let steps = 0
        // Advance ghosts at a fixed cadence; cap steps so a long pause can't spiral.
        while (ghostAccRef.current >= stepMs && steps < 4) {
          ghostAccRef.current -= stepMs
          steps += 1
          tickGhosts(time)
          if (gameStateRef.current !== 'playing') break
        }
      }

      drawScene()
      animationRef.current = requestAnimationFrame(frame)
    }

    animationRef.current = requestAnimationFrame(frame)

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      animationRef.current = null
      window.removeEventListener('resize', resizeCanvas)
    }
    // The loop must start once; it reads live state from refs, so it never needs to re-subscribe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && gameStateRef.current === 'ready') {
        event.preventDefault()
        startGame()
        return
      }
      if (event.key.toLowerCase() === 'p') {
        event.preventDefault()
        if (gameStateRef.current === 'playing') pauseGame()
        else if (gameStateRef.current === 'paused') resumeGame()
        return
      }
      if (event.key.toLowerCase() === 'x') {
        event.preventDefault()
        resetGame()
        return
      }
      const direction = directionMap[event.key]
      if (!direction) return
      event.preventDefault()
      movePlayer(event.key.startsWith('Arrow') ? 0 : 1, direction)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
    // One listener for the page lifetime; handlers act through refs, so stale closures are not a concern.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const buttonClass = 'rounded-full border border-cyan-400/20 bg-slate-950/95 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500/90'

  return (
    <div ref={wrapperRef} className="fixed inset-0 bg-slate-950 text-slate-100">
      <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.16),_transparent_35%),radial-gradient(circle_at_bottom_right,_rgba(16,185,129,0.14),_transparent_30%)]" />
      <div className="relative flex h-full flex-col">
        <header className="z-10 flex flex-col gap-3 border-b border-cyan-500/10 bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">Eco-Man Arcade</p>
            <p className="mt-1 text-lg font-semibold text-white">{currentLevel.title} — {gameState === 'ready' ? 'Ready' : gameState === 'playing' ? 'In Play' : gameState === 'paused' ? 'Paused' : gameState === 'victory' ? 'Victory' : gameState === 'cleared' ? 'Cleared' : 'Game Over'}</p>
          </div>
          <div className="flex items-center gap-3">
            {(gameState === 'ready' || gameState === 'gameover' || gameState === 'victory' || gameState === 'paused') && (
              <button type="button" className={`${buttonClass} bg-emerald-500 hover:bg-emerald-400`} onClick={gameState === 'paused' ? resumeGame : startGame}>
                {gameState === 'paused' ? 'Resume' : gameState === 'gameover' ? 'Try Again' : gameState === 'victory' ? 'Play Again' : 'Start'}
              </button>
            )}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-label="Menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className={`${buttonClass} bg-slate-800 px-4 hover:bg-slate-700`}
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="2" y1="5" x2="16" y2="5" />
                  <line x1="2" y1="9" x2="16" y2="9" />
                  <line x1="2" y1="13" x2="16" y2="13" />
                </svg>
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-cyan-500/20 bg-slate-950/95 p-3 shadow-xl shadow-cyan-500/10 backdrop-blur">
                  <p className="px-1 text-xs uppercase tracking-[0.3em] text-cyan-300">Difficulty</p>
                  <div className="mt-2 flex items-center gap-1 rounded-full border border-cyan-400/20 bg-slate-950/95 p-1">
                    {(['easy', 'hard'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        disabled={gameState === 'playing' || gameState === 'paused'}
                        onClick={() => setDifficulty(level)}
                        className={`flex-1 rounded-full px-3 py-2 text-xs font-semibold capitalize transition disabled:opacity-40 ${
                          difficulty === level ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 px-1 text-xs uppercase tracking-[0.3em] text-cyan-300">Players</p>
                  <div className="mt-2 flex items-center gap-1 rounded-full border border-cyan-400/20 bg-slate-950/95 p-1">
                    {(['solo', 'duo'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        disabled={gameState === 'playing' || gameState === 'paused'}
                        onClick={() => setPlayerMode(mode)}
                        className={`flex-1 rounded-full px-3 py-2 text-xs font-semibold capitalize transition disabled:opacity-40 ${
                          playerMode === mode ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {mode === 'solo' ? 'Solo' : 'Co-op'}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); toggleFullscreen() }}
                    className="mt-2 w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-white transition hover:bg-cyan-500/20"
                  >
                    {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); resetGame() }}
                    className="mt-1 w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20"
                  >
                    Stop
                  </button>
                </div>
              )}
            </div>
          </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ScoreCard content={levelContent[levelIndex]} collected={collectedLetters} revealed={wordRevealed} />
            <div className="flex items-center gap-3">
              {(gameState === 'playing' || gameState === 'paused') && (
                <span className="font-mono text-xs text-slate-400">⏱ {formatTime(displayTime)}</span>
              )}
              {levels.map((_, i) => {
                const done = completedLevels.includes(i)
                return (
                  <div
                    key={i}
                    title={done ? `${levelContent[i].award.title} — best: ${formatTime(bestTimes[i] ?? 0)}` : `Level ${i + 1}`}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border text-base transition ${done ? 'border-amber-400 bg-amber-500/20 shadow-[0_0_10px_rgba(251,191,36,0.5)]' : 'border-slate-700 bg-slate-900/60 text-slate-600 text-xs'}`}
                  >
                    {done ? levelContent[i].award.icon : i + 1}
                  </div>
                )
              })}
            </div>
            <p className="max-w-sm text-right text-sm text-slate-300">{message}</p>
          </div>
        </header>

        <main className="relative flex-1 p-4">
          <div className="absolute inset-4 rounded-[2rem] border border-cyan-500/10 bg-slate-950/90 p-4 shadow-[0_0_80px_rgba(14,165,233,0.12)]">
            <canvas ref={canvasRef} className="h-full w-full rounded-[1.5rem] bg-[#020617]" />
          </div>
          {gameState === 'cleared' && (
            <LevelClearedModal
              content={levelContent[levelIndex]}
              isFinalLevel={levelIndex === levels.length - 1}
              onContinue={handleContinue}
              time={levelTime}
              bestTime={bestTimes[levelIndex]}
            />
          )}
          {gameState === 'victory' && (
            <VictoryModal levelContent={levelContent} bestTimes={bestTimes} onRestart={resetGame} />
          )}
        </main>
      </div>
    </div>
  )
}

export default App
