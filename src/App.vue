<template>
  <div id="app">
    <div class="app-container">
      <GameControl
        :gameStarted="gameStarted"
        :currentPlayer="currentPlayer"
        :gameOver="gameOver"
        :winner="winner"
        :playerColor="playerColor"
        :isAITurn="isAITurn"
        :isAIThinking="isAIThinking"
        @selectColor="handleSelectColor"
        @startGame="handleStartGame"
        @restartGame="handleRestartGame"
        @quitGame="handleQuitGame"
      />

      <div v-if="gameStarted" class="game-section">
        <GameBoard
          :board="board"
          :boardSize="BOARD_SIZE"
          :lastMove="lastMove"
          :currentPlayer="currentPlayer"
          :showForbidden="showForbidden"
          :isPlayerTurn="!isAITurn"
          :threePositions="blackThreePositions"
          :fourPositions="blackFourPositions"
          @move="handleMove"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import GameBoard from './components/GameBoard.vue';
import GameControl from './components/GameControl.vue';
import {
  createInitialBoard,
  checkWin,
  checkForbiddenMove,
  isBoardFull,
  getOpponent,
  getThreePositions,
  getFourPositions
} from './utils/gameLogic';
import { getAIMove } from './utils/aiPlayer';
import type { PieceType, PlayerColor, Position } from './types/game';

const BOARD_SIZE = 15;

const gameStarted = ref(false);
const board = ref<PieceType[][]>(createInitialBoard());
const currentPlayer = ref<PlayerColor>('black');
const playerColor = ref<PlayerColor>('black');
const gameOver = ref(false);
const winner = ref<PlayerColor | null>(null);
const lastMove = ref<Position | null>(null);
const showForbidden = ref(true);
const isAIThinking = ref(false);

// AI的颜色
const aiColor = computed(() => getOpponent(playerColor.value));

// 是否是AI的回合
const isAITurn = computed(() => currentPlayer.value === aiColor.value && gameStarted.value && !gameOver.value);

// 计算黑棋的活三和活四位置（用于调试）
const blackThreePositions = computed(() => {
  if (currentPlayer.value !== 'black') return [];
  return getThreePositions(board.value, 'black');
});

const blackFourPositions = computed(() => {
  if (currentPlayer.value !== 'black') return [];
  return getFourPositions(board.value, 'black');
});

const handleSelectColor = (color: PlayerColor) => {
  playerColor.value = color;
};

const handleStartGame = () => {
  gameStarted.value = true;
  resetGame();
};

const handleRestartGame = () => {
  resetGame();
};

const handleQuitGame = () => {
  gameStarted.value = false;
  resetGame();
};

const resetGame = () => {
  board.value = createInitialBoard();
  currentPlayer.value = 'black';
  gameOver.value = false;
  winner.value = null;
  lastMove.value = null;
  isAIThinking.value = false;

  // 如果玩家选择白棋，AI（黑棋）先手
  if (playerColor.value === 'white') {
    setTimeout(() => makeAIMove(), 500);
  }
};

const handleMove = (row: number, col: number) => {
  if (gameOver.value) return;
  if (isAITurn.value) return; // AI回合时禁止玩家操作
  if (!board.value[row] || board.value[row]?.[col] !== null) return;

  // 检查禁手
  if (currentPlayer.value === 'black') {
    const forbidden = checkForbiddenMove(board.value, row, col, currentPlayer.value);
    if (forbidden) {
      alert(`禁手！不能在此处落子（${forbidden.type}）`);
      return;
    }
  }

  makeMove(row, col);
};

// 执行落子
const makeMove = (row: number, col: number) => {
  if (board.value[row]) {
    board.value[row][col] = currentPlayer.value;
  }
  lastMove.value = { row, col };

  // 检查胜负
  if (checkWin(board.value, row, col, currentPlayer.value)) {
    gameOver.value = true;
    winner.value = currentPlayer.value;
    return;
  }

  // 检查平局
  if (isBoardFull(board.value)) {
    gameOver.value = true;
    winner.value = null;
    return;
  }

  // 切换玩家
  currentPlayer.value = getOpponent(currentPlayer.value);

  // 如果切换后是AI的回合，让AI下棋
  if (isAITurn.value && !gameOver.value) {
    setTimeout(() => makeAIMove(), 500);
  }
};

// AI下棋
const makeAIMove = () => {
  if (gameOver.value) return;

  isAIThinking.value = true;

  // 使用setTimeout让UI有时间更新
  setTimeout(() => {
    const aiMove = getAIMove(board.value, aiColor.value);

    if (aiMove) {
      makeMove(aiMove.row, aiMove.col);
    }

    isAIThinking.value = false;
  }, 300);
};
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background: linear-gradient(135deg, #fff5e6 0%, #ffeaa7 50%, #fdcb6e 100%);
  min-height: 100vh;
}

#app {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
}

.app-container {
  width: 100%;
  max-width: 1200px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.game-section {
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

@media (min-width: 1024px) {
  .app-container {
    flex-direction: row;
    align-items: flex-start;
  }

  .game-section {
    flex: 1;
  }
}
</style>
