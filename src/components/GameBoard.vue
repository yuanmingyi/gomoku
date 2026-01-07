<template>
  <div class="game-board-container">
    <div class="board-wrapper">
      <div class="game-board">
        <svg class="board-lines" viewBox="0 0 530 530" preserveAspectRatio="xMidYMid meet">
          <!-- 横线 -->
          <line v-for="i in 15" :key="'h-' + i"
            :x1="20" :y1="20 + (i - 1) * 35"
            :x2="510" :y2="20 + (i - 1) * 35"
            stroke="#5d4037" stroke-width="1.5"/>
          <!-- 竖线 -->
          <line v-for="i in 15" :key="'v-' + i"
            :x1="20 + (i - 1) * 35" :y1="20"
            :x2="20 + (i - 1) * 35" :y2="510"
            stroke="#5d4037" stroke-width="1.5"/>
          <!-- 星位点：五子棋标准星位在(3,3), (3,11), (7,7), (11,3), (11,11) -->
          <!-- 坐标计算：20 + index * 35 -->
          <circle cx="125" cy="125" r="5" fill="#5d4037"/>
          <circle cx="125" cy="405" r="5" fill="#5d4037"/>
          <circle cx="265" cy="265" r="5" fill="#5d4037"/>
          <circle cx="405" cy="125" r="5" fill="#5d4037"/>
          <circle cx="405" cy="405" r="5" fill="#5d4037"/>
        </svg>

        <div class="pieces-layer">
          <template v-for="(row, rowIndex) in board" :key="rowIndex">
            <div
              v-for="(cell, colIndex) in row"
              :key="`${rowIndex}-${colIndex}`"
              class="intersection"
              :style="{
                left: (20 + colIndex * 35) + 'px',
                top: (20 + rowIndex * 35) + 'px'
              }"
              :class="{
                'last-move': isLastMove(rowIndex, colIndex),
                'forbidden': isForbiddenMove(rowIndex, colIndex),
                'clickable': isPlayerTurn !== false
              }"
              @click="handleCellClick(rowIndex, colIndex)"
            >
              <div v-if="cell" class="piece" :class="cell">
                <div class="piece-inner"></div>
                <div v-if="isThreePosition(rowIndex, colIndex)" class="line-mark three-mark">三</div>
                <div v-if="isFourPosition(rowIndex, colIndex)" class="line-mark four-mark">四</div>
              </div>
              <div v-else-if="showForbidden && isForbiddenMove(rowIndex, colIndex)" class="forbidden-mark">
                ✕
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PieceType, Position } from '../types/game';
import { checkForbiddenMove } from '../utils/gameLogic';

const props = defineProps<{
  board: PieceType[][];
  boardSize: number;
  lastMove: Position | null;
  currentPlayer: 'black' | 'white';
  showForbidden?: boolean;
  isPlayerTurn?: boolean;
  threePositions?: Position[];
  fourPositions?: Position[];
}>();

const emit = defineEmits<{
  (e: 'move', row: number, col: number): void;
}>();

const isLastMove = (row: number, col: number): boolean => {
  return props.lastMove?.row === row && props.lastMove?.col === col;
};

const isForbiddenMove = (row: number, col: number): boolean => {
  if (props.currentPlayer !== 'black') return false;
  if (!props.board[row] || props.board[row][col] !== null) return false;

  const forbidden = checkForbiddenMove(props.board, row, col, props.currentPlayer);
  return forbidden !== null;
};

// 检查是否是活三位置
const isThreePosition = (row: number, col: number): boolean => {
  if (!props.threePositions) return false;
  return props.threePositions.some(pos => pos.row === row && pos.col === col);
};

// 检查是否是活四位置
const isFourPosition = (row: number, col: number): boolean => {
  if (!props.fourPositions) return false;
  return props.fourPositions.some(pos => pos.row === row && pos.col === col);
};

const handleCellClick = (row: number, col: number) => {
  // 非玩家回合时不响应点击
  if (props.isPlayerTurn === false) return;
  emit('move', row, col);
};
</script>

<style scoped>
.game-board-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
}

.board-wrapper {
  background: linear-gradient(135deg, #ffeaa7 0%, #fdcb6e 100%);
  padding: 20px;
  border-radius: 20px;
  box-shadow: 0 10px 30px rgba(253, 203, 110, 0.4);
}

.game-board {
  position: relative;
  width: 530px;
  height: 530px;
  background: #e8c896;
  border-radius: 8px;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.1);
}

.board-lines {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.pieces-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.intersection {
  position: absolute;
  width: 32px;
  height: 32px;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  transform: translate(-50%, -50%);
  transition: all 0.2s ease;
  border-radius: 50%;
}

.intersection.clickable:hover {
  background: rgba(255, 255, 255, 0.3);
}

.intersection:not(.clickable) {
  cursor: not-allowed;
}

.intersection.forbidden {
  cursor: not-allowed;
  opacity: 0.7;
}

.intersection.last-move::before {
  content: '';
  position: absolute;
  width: 10px;
  height: 10px;
  background: #d63031;
  border-radius: 50%;
  z-index: 1;
  box-shadow: 0 0 4px rgba(214, 48, 49, 0.5);
}

.piece {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: all 0.3s ease;
  animation: placepiece 0.3s ease;
}

@keyframes placepiece {
  0% {
    transform: scale(0);
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
  }
}

.piece-inner {
  width: 24px;
  height: 24px;
  border-radius: 50%;
}

.piece.black {
  background: linear-gradient(135deg, #636e72 0%, #2d3436 100%);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3), inset 0 -2px 4px rgba(0, 0, 0, 0.2);
}

.piece.black .piece-inner {
  background: linear-gradient(135deg, #2d3436 0%, #000000 100%);
  box-shadow: inset 0 2px 4px rgba(255, 255, 255, 0.1);
}

.line-mark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 10px;
  font-weight: bold;
  color: white;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
  pointer-events: none;
  z-index: 5;
}

.three-mark {
  color: #ffeaa7;
  font-size: 12px;
}

.four-mark {
  color: #fdcb6e;
  font-size: 12px;
}

.piece.white {
  background: linear-gradient(135deg, #ffffff 0%, #dfe6e9 100%);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2), inset 0 -2px 4px rgba(0, 0, 0, 0.1);
}

.piece.white .piece-inner {
  background: linear-gradient(135deg, #ffffff 0%, #f5f6fa 100%);
  box-shadow: inset 0 2px 4px rgba(255, 255, 255, 0.8);
}

.forbidden-mark {
  font-size: 20px;
  color: #d63031;
  font-weight: bold;
  pointer-events: none;
  opacity: 0.5;
}
</style>
