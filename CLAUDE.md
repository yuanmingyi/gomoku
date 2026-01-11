# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Vue 3 + TypeScript web application implementing Gomoku (Five in a Row) with complete forbidden move rules for black pieces. The game features an AI opponent, warm-toned cute UI design, and responsive layout.

## Development Commands

```bash
# Start development server
npm run dev

# Build for production (TypeScript check + Vite build)
npm run build

# Preview production build
npm run preview
```

## Tech Stack

- **Vue 3** with Composition API and `<script setup>`
- **TypeScript** with strict type checking
- **Vite** for fast development and optimized builds
- No external UI frameworks - custom CSS implementation

## Architecture

### Directory Structure

```
src/
├── components/
│   ├── GameBoard.vue      # SVG-based 15x15 game board
│   └── GameControl.vue    # Game controls and status display
├── types/
│   └── game.ts            # Core TypeScript types
├── utils/
│   ├── gameLogic.ts       # Game rules, win detection, forbidden moves
│   └── aiPlayer.ts        # AI opponent logic
├── App.vue                # Main app with centralized state management
├── main.ts                # Vue app entry point
└── style.css              # Global styles
```

### Component Architecture

**App.vue** (src/App.vue:1) - Central state management using Vue 3 Composition API. Manages game state including board, current player, winner, AI turn coordination, and game flow. The app handles player vs AI gameplay with automatic turn switching.

**GameBoard.vue** (src/components/GameBoard.vue:1) - SVG-based rendering of the 15x15 grid with traditional star points. Displays pieces with animations, forbidden move indicators (X marks), and last move marker (red dot). Handles user interaction for piece placement.

**GameControl.vue** (src/components/GameControl.vue:1) - Player color selection, game controls (start/restart/quit), game status display, and AI thinking indicator.

### Core Game Logic (src/utils/gameLogic.ts)

**Board Management**: 15x15 grid with `PieceType[][]` (null | 'black' | 'white')

**Win Detection** (src/utils/gameLogic.ts:27) - Checks 4 directions (horizontal, vertical, diagonal, anti-diagonal) for 5+ consecutive pieces

**Forbidden Move Detection** (src/utils/gameLogic.ts:299) - Complete implementation for black pieces:
- **Three-three** (三三): Two open threes simultaneously
- **Four-four** (四四): Two fours (live or broken) simultaneously
- **Overline** (长连): More than 5 consecutive pieces

**Performance Optimization**: Functions like `getThreePositionsAround()` and `getFourPositionsAround()` (src/utils/gameLogic.ts:549) only check around the last move instead of scanning the entire board.

### AI Implementation (src/utils/aiPlayer.ts)

**Position Evaluation** (src/utils/aiPlayer.ts:7) - Scoring system based on:
- Line patterns (5-in-a-row, live-4, broken-4, live-3, etc.)
- Open ends count
- Attack vs defense weighting (1.0:0.9)
- Center position preference

**Neighbor Optimization** (src/utils/aiPlayer.ts:193) - Only considers positions within 2 cells of existing pieces for performance.

## Key Types (src/types/game.ts)

```typescript
PieceType = 'black' | 'white' | null
PlayerColor = 'black' | 'white'
Position { row: number; col: number }
GameState { board, currentPlayer, playerColor, gameOver, winner, lastMove, forbiddenMoves }
ForbiddenType = '三三' | '四四' | '长连'
```

## Forbidden Move Rules (Important!)

Only **black pieces** have forbidden moves. When black plays a forbidden move, they **lose immediately** (white wins). White has no restrictions.

The forbidden move detection must:
1. Temporarily place the black piece
2. Check all four directions for patterns
3. Return the first forbidden type found

## Debug Output

The app logs move analysis to console after black's moves (src/App.vue:126), showing detection of overlines, fours, and threes for debugging forbidden move logic.

## AI Turn Flow

When it's AI's turn:
1. `isAIThinking` set to true (shows UI indicator)
2. 300ms delay via `setTimeout` for UI update
3. `getAIMove()` evaluates positions and selects best move
4. `makeMove()` executes the AI move
5. `isAIThinking` set to false
