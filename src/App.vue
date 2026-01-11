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
        :canUndo="canUndo"
        @selectColor="handleSelectColor"
        @startGame="handleStartGame"
        @restartGame="handleRestartGame"
        @quitGame="handleQuitGame"
        @undoMove="undoMove"
      />

      <div v-if="gameStarted" class="game-section">
        <GameBoard
          :board="board"
          :boardSize="BOARD_SIZE"
          :lastMove="lastMove"
          :currentPlayer="currentPlayer"
          :showForbidden="showForbidden"
          :isPlayerTurn="!isAITurn"
          @move="handleMove"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import GameBoard from './components/GameBoard.vue';
import GameControl from './components/GameControl.vue';
import {
  createInitialBoard,
  checkWin,
  checkForbiddenMove,
  checkOverline,
  isBoardFull,
  getOpponent,
  getThreePositionsAround,
  getFourPositionsAround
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

// 游戏历史记录（用于悔棋）
interface GameHistoryState {
  board: PieceType[][];
  currentPlayer: PlayerColor;
  gameOver: boolean;
  winner: PlayerColor | null;
  lastMove: Position | null;
}
const gameHistory = ref<GameHistoryState[]>([]);

// AI的颜色
const aiColor = computed(() => getOpponent(playerColor.value));

// 是否是AI的回合
const isAITurn = computed(() => currentPlayer.value === aiColor.value && gameStarted.value && !gameOver.value);

// 是否可以悔棋
const canUndo = computed(() => gameHistory.value.length > 0 && gameStarted.value);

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
  gameHistory.value = []; // 清空历史记录

  // 如果玩家选择白棋，AI（黑棋）先手
  if (playerColor.value === 'white') {
    setTimeout(() => makeAIMove(), 500);
  }
};

const handleMove = (row: number, col: number) => {
  if (gameOver.value) return;
  if (isAITurn.value) return; // AI回合时禁止玩家操作
  if (!board.value[row] || board.value[row]?.[col] !== null) return;

  makeMove(row, col);
};

// 执行落子
const makeMove = (row: number, col: number) => {
  // 保存当前状态到历史记录（深拷贝）
  gameHistory.value.push({
    board: board.value.map(row => [...row]),
    currentPlayer: currentPlayer.value,
    gameOver: gameOver.value,
    winner: winner.value,
    lastMove: lastMove.value ? { ...lastMove.value } : null
  });

  if (board.value[row]) {
    board.value[row][col] = currentPlayer.value;
  }
  lastMove.value = { row, col };

  // 检查黑棋是否落在禁手位置（禁手判负）
  if (currentPlayer.value === 'black') {
    const forbidden = checkForbiddenMove(board.value, row, col, currentPlayer.value);
    if (forbidden) {
      gameOver.value = true;
      winner.value = 'white'; // 黑棋禁手，白棋胜
      alert(`黑棋禁手！（${forbidden.type}）白棋获胜！`);
      return;
    }

    // 黑棋落子后，检测并输出活三、四、长连信息（使用局部检测优化性能）
    console.log('═══════════════════════════════════════');
    console.log('⚫ 黑棋落子位置:', { row, col });

    // 检测长连（六个或更多）
    if (checkOverline(board.value, row, col, 'black')) {
      console.log('🚨 检测到长连！:', { row, col });
    }

    // 检测活四和冲四（仅检测落子位置周围）
    const fourPositions = getFourPositionsAround(board.value, row, col, 'black');
    if (fourPositions.length > 0) {
      console.log('4️⃣ 检测到四子位置:', fourPositions);
    } else {
      console.log('4️⃣ 未检测到四子');
    }

    // 检测活三（仅检测落子位置周围）
    const threePositions = getThreePositionsAround(board.value, row, col, 'black');
    if (threePositions.length > 0) {
      console.log('3️⃣ 检测到活三位置:', threePositions);
    } else {
      console.log('3️⃣ 未检测到活三');
    }

    console.log('═══════════════════════════════════════');
  }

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

// 悔棋
const undoMove = () => {
  // 如果没有历史记录，不能悔棋
  if (gameHistory.value.length === 0) return;

  // 如果是AI回合，取消AI的思考
  if (isAITurn.value) {
    isAIThinking.value = false;
  }

  // 悔棋需要撤销2步：AI的落子 + 玩家的落子
  // 这样才能回到玩家上一次落子之前的状态
  let stepsToUndo = 2;

  // 如果历史记录不足2步，则只撤销可用的步数
  if (gameHistory.value.length < stepsToUndo) {
    stepsToUndo = gameHistory.value.length;
  }

  for (let i = 0; i < stepsToUndo; i++) {
    const previousState = gameHistory.value.pop();
    if (previousState) {
      board.value = previousState.board;
      currentPlayer.value = previousState.currentPlayer;
      gameOver.value = previousState.gameOver;
      winner.value = previousState.winner;
      lastMove.value = previousState.lastMove;
    }
  }

  // 悔棋后，确保轮到玩家（不是AI）
  // 因为撤销后的状态可能是AI的回合，但玩家需要重新落子
  currentPlayer.value = playerColor.value;
};

// 打印棋盘状态到控制台
const printBoardState = () => {
  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('📋 当前棋盘状态 (F2)');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log(`游戏状态: ${gameStarted.value ? '进行中' : '未开始'}`);
  console.log(`当前玩家: ${currentPlayer.value === 'black' ? '⚫ 黑棋' : '⚪ 白棋'}`);
  console.log(`玩家颜色: ${playerColor.value === 'black' ? '⚫ 黑棋' : '⚪ 白棋'}`);
  console.log(`游戏结束: ${gameOver.value ? '是' : '否'}`);
  console.log(`获胜者: ${winner.value ? (winner.value === 'black' ? '⚫ 黑棋' : '⚪ 白棋') : '无'}`);
  if (lastMove.value) {
    console.log(`最后落子: (${lastMove.value.row}, ${lastMove.value.col})`);
  }
  console.log(`可悔棋步数: ${gameHistory.value.length}`);
  console.log('');

  // 打印棋盘
  console.log('棋盘布局 (0-14):');
  console.log('   0 1 2 3 4 5 6 7 8 9 0 1 2 3 4');

  const blackPieces: Position[] = [];
  const whitePieces: Position[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let rowStr = `${r.toString().padStart(2)} `;
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board.value[r]?.[c];
      if (piece === 'black') {
        rowStr += '⚫';
        blackPieces.push({ row: r, col: c });
      } else if (piece === 'white') {
        rowStr += '⚪';
        whitePieces.push({ row: r, col: c });
      } else {
        rowStr += '·';
      }
      rowStr += ' ';
    }
    console.log(rowStr);
  }

  console.log('');
  console.log('棋子位置列表:');
  console.log(`⚫ 黑棋 (${blackPieces.length}个):`, blackPieces.map(p => `(${p.row},${p.col})`).join(', '));
  console.log(`⚪ 白棋 (${whitePieces.length}个):`, whitePieces.map(p => `(${p.row},${p.col})`).join(', '));

  // 如果游戏已开始且有最后落子，分析该位置的禁手情况
  if (gameStarted.value && lastMove.value && currentPlayer.value === 'black' && !gameOver.value) {
    console.log('');
    console.log('最后落子位置分析:');
    const { row, col } = lastMove.value;
    const piece = board.value[row]?.[col];
    if (piece === 'black') {
      const forbidden = checkForbiddenMove(board.value, row, col, 'black');
      if (forbidden) {
        console.log(`  ❌ 禁手: ${forbidden.type}`);
      } else {
        console.log(`  ✅ 非禁手`);
      }

      // 检测长连
      if (checkOverline(board.value, row, col, 'black')) {
        console.log(`  🚨 检测到长连`);
      }

      // 检测四子
      const fourPositions = getFourPositionsAround(board.value, row, col, 'black');
      if (fourPositions.length > 0) {
        console.log(`  4️⃣ 四子位置:`, fourPositions.map(p => `(${p.row},${p.col})`).join(', '));
      }

      // 检测活三
      const threePositions = getThreePositionsAround(board.value, row, col, 'black');
      if (threePositions.length > 0) {
        console.log(`  3️⃣ 活三位置:`, threePositions.map(p => `(${p.row},${p.col})`).join(', '));
      }
    }
  }

  console.log('═══════════════════════════════════════════════════════════════\n');
};

// F2 键盘事件处理
const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'F2') {
    event.preventDefault();
    printBoardState();
  }
};

// 组件挂载时添加事件监听
onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
  console.log('💡 提示: 按 F2 键可以打印当前棋盘状态到控制台');
});

// 组件卸载时移除事件监听
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
});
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
