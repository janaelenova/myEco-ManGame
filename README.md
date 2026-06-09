# Eco-Man Arcade

An arcade maze game built with React, TypeScript, and Vite. Players navigate a grid maze collecting letter tiles that spell out environmental concepts — Greenwashing, Carbon Offsetting, and Sustainability — while avoiding ghosts. Each level ends with a short explanation of the concept and an award badge.

## Getting started

**Prerequisites:** Node.js 18+

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Other scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server with hot module reload |
| `npm run build` | Type-check and build for production (`dist/`) |
| `npm run preview` | Locally preview the production build |
| `npm run lint` | Run ESLint across the whole project |

## How to play

- **Arrow keys** — move Player 1
- **W A S D** — move Player 2 (Co-op mode only)
- **P** — pause / resume
- **X** — stop and return to the start screen
- Collect all letter tiles on the board to clear the level
- Avoid the coloured ghosts — getting caught ends the run
- After a game over, **Try Again** replays the same level (progress is not lost on earlier levels)

## Project structure

```
src/
├── App.tsx                  # Main game component — all game logic, loop, and layout
├── main.tsx                 # React entry point
├── utils.ts                 # Shared helpers (formatTime)
│
├── components/
│   ├── ScoreCard.tsx        # Header letter-tile strip; reveals concept name on completion
│   ├── LevelClearedModal.tsx# Shown when a level is cleared; award badge + ELI5 + best time
│   └── VictoryModal.tsx     # Shown after all three levels; trophy + all badges + best times
│
└── data/
    ├── levels.ts            # Re-exports all level content; shared LevelContent type
    ├── level1.json          # Concept: Greenwashing — letters, explanation, links, award
    ├── level2.json          # Concept: Carbon Offsetting
    └── level3.json          # Concept: Sustainability
```

### Adding a new level

1. Create `src/data/level4.json` following the same shape as the existing files:
   ```json
   {
     "concept": "Your Concept",
     "points": ["A", "B", "C", ...],
     "explanation": "ELI5 explanation...",
     "award": { "title": "Badge Name", "description": "Short line.", "icon": "🌿" },
     "links": [{ "label": "Source", "url": "https://..." }]
   }
   ```
2. Import and add it to the `levelContent` array in `src/data/levels.ts`.
3. Add a matching maze entry to the `levels` array in `src/App.tsx`.

## Tech stack

| Tool | Version | Role |
|---|---|---|
| React | 19 | UI and component model |
| TypeScript | 6 | Type safety |
| Vite | 8 | Build tool and dev server |
| Tailwind CSS | 4 | Styling (CSS-based `@import "tailwindcss"`) |
| React Compiler | 1.0 | Automatic memoisation via Babel plugin |
| HTML5 Canvas | — | Maze rendering and animation |

Best times per level are persisted in `localStorage` under the key `eco-man-best-times`.
