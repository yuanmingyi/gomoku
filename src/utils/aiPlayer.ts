import type { PieceType, PlayerColor, Position } from '../types/game';
import { isValidPosition, isEmptyPosition, getOpponent } from './gameLogic';

const BOARD_SIZE = 15;

// 评估某个位置的得分
function evaluatePosition(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): number {
  if (!isEmptyPosition(board, row, col)) return 0;

  const opponent = getOpponent(player);
  let score = 0;

  // 临时放置棋子
  if (board[row]) {
    board[row][col] = player;
  }

  // 检查四个方向
  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (const [dr, dc] of directions) {
    const { count, openEnds } = countLine(board, row, col, dr, dc, player);
    score += getLineScore(count, openEnds, true);
  }

  // 移除临时棋子
  if (board[row]) {
    board[row][col] = null;
  }

  // 同时评估阻挡对手的重要性
  if (board[row]) {
    board[row][col] = opponent;
  }
  let blockScore = 0;
  for (const [dr, dc] of directions) {
    const { count, openEnds } = countLine(board, row, col, dr, dc, opponent);
    blockScore += getLineScore(count, openEnds, false);
  }
  if (board[row]) {
    board[row][col] = null;
  }

  // 进攻和防守的权重
  score = score * 1.0 + blockScore * 0.9;

  // 位置优势：越靠近中心越好
  const centerDist = Math.abs(row - 7) + Math.abs(col - 7);
  score += (14 - centerDist) * 2;

  return score;
}

// 计算某个方向的连子数和开放端
function countLine(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): { count: number; openEnds: number } {
  let count = 1;
  let openEnds = 0;

  // 正方向
  let i = 1;
  let blocked = false;
  while (i < 5) {
    const newRow = row + dr * i;
    const newCol = col + dc * i;
    if (!isValidPosition(newRow, newCol)) {
      blocked = true;
      break;
    }
    const cell = board[newRow]?.[newCol];
    if (cell === player) {
      count++;
    } else if (cell === null) {
      openEnds++;
      break;
    } else {
      blocked = true;
      break;
    }
    i++;
  }
  if (!blocked && i < 5) openEnds++;

  // 反方向
  let j = 1;
  blocked = false;
  while (j < 5) {
    const newRow = row - dr * j;
    const newCol = col - dc * j;
    if (!isValidPosition(newRow, newCol)) {
      blocked = true;
      break;
    }
    const cell = board[newRow]?.[newCol];
    if (cell === player) {
      count++;
    } else if (cell === null) {
      openEnds++;
      break;
    } else {
      blocked = true;
      break;
    }
    j++;
  }
  if (!blocked && j < 5) openEnds++;

  return { count, openEnds };
}

// 根据连子数和开放端计算分数
function getLineScore(count: number, openEnds: number, isAttack: boolean): number {
  if (count >= 5) return isAttack ? 1000000 : 900000; // 必胜/必防
  if (count === 4) {
    if (openEnds === 2) return isAttack ? 100000 : 80000; // 活四
    if (openEnds === 1) return isAttack ? 10000 : 50000; // 冲四
  }
  if (count === 3) {
    if (openEnds === 2) return isAttack ? 5000 : 3000; // 活三
    if (openEnds === 1) return isAttack ? 500 : 400; // 眠三
  }
  if (count === 2) {
    if (openEnds === 2) return isAttack ? 200 : 100; // 活二
    if (openEnds === 1) return isAttack ? 50 : 30; // 眠二
  }
  if (count === 1) {
    if (openEnds === 2) return isAttack ? 10 : 5;
  }
  return 0;
}

// AI选择最佳位置
export function getAIMove(board: PieceType[][], aiColor: PlayerColor): Position | null {
  let bestScore = -Infinity;
  let bestMove: Position | null = null;
  const moves: Array<{ pos: Position; score: number }> = [];

  // 第一手：如果棋盘为空，下在中心
  let isEmpty = true;
  for (let i = 0; i < BOARD_SIZE; i++) {
    for (let j = 0; j < BOARD_SIZE; j++) {
      if (board[i]?.[j] !== null) {
        isEmpty = false;
        break;
      }
    }
    if (!isEmpty) break;
  }

  if (isEmpty) {
    return { row: 7, col: 7 };
  }

  // 评估所有可能的落子位置
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (isEmptyPosition(board, row, col)) {
        // 只考虑周围有棋子的位置（优化性能）
        if (!hasNeighbor(board, row, col)) continue;

        const score = evaluatePosition(board, row, col, aiColor);
        moves.push({ pos: { row, col }, score });

        if (score > bestScore) {
          bestScore = score;
          bestMove = { row, col };
        }
      }
    }
  }

  // 如果没有好的位置，下在中心附近的空位
  if (bestMove === null) {
    for (let row = 6; row <= 8; row++) {
      for (let col = 6; col <= 8; col++) {
        if (isEmptyPosition(board, row, col)) {
          return { row, col };
        }
      }
    }
  }

  return bestMove;
}

// 检查周围是否有棋子（用于优化搜索范围）
function hasNeighbor(board: PieceType[][], row: number, col: number, radius: number = 2): boolean {
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      if (dr === 0 && dc === 0) continue;
      const newRow = row + dr;
      const newCol = col + dc;
      if (isValidPosition(newRow, newCol) && board[newRow]?.[newCol] !== null) {
        return true;
      }
    }
  }
  return false;
}
