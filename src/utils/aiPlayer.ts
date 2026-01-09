import type { PieceType, PlayerColor, Position } from '../types/game';
import {
  isValidPosition,
  isEmptyPosition,
  getOpponent,
  checkWin,
  checkForbiddenMove,
  isBoardFull
} from './gameLogic';

const BOARD_SIZE = 15;

// 分数常量
const SCORE = {
  FIVE: 1000000,
  LIVE_FOUR: 100000,
  RUSH_FOUR: 50000,
  LIVE_THREE: 10000,
  RUSH_THREE: 1000,
  LIVE_TWO: 500,
  SLEEP_TWO: 100,
  LIVE_ONE: 50,
  FORBIDDEN: -1000000,
};

// AI配置
const AI_CONFIG = {
  MAX_DEPTH: 3,        // 搜索深度
  MAX_BREADTH: 15,     // 每层最大搜索节点数
  NEIGHBOR_RADIUS: 2,  // 邻居搜索半径
};

// 评估结果类型
interface EvaluationResult {
  score: number;
  threats: Threat[];
}

// 威胁类型
interface Threat {
  type: 'five' | 'live_four' | 'rush_four' | 'live_three' | 'rush_three';
  positions: Position[];
}

// 生成候选移动位置
function generateCandidateMoves(
  board: PieceType[][],
  player: PlayerColor
): Array<{ pos: Position; score: number }> {
  const moves: Array<{ pos: Position; score: number }> = [];

  // 如果棋盘为空，返回中心位置
  let isEmpty = true;
  for (let i = 0; i < BOARD_SIZE; i++) {
    for (let j = 0; j < BOARD_SIZE; j++) {
      if (board[i]![j] !== null) {
        isEmpty = false;
        break;
      }
    }
    if (!isEmpty) break;
  }

  if (isEmpty) {
    return [{ pos: { row: 7, col: 7 }, score: 0 }];
  }

  // 统计棋子数量决定搜索策略
  let pieceCount = 0;
  for (let i = 0; i < BOARD_SIZE; i++) {
    for (let j = 0; j < BOARD_SIZE; j++) {
      if (board[i]![j] !== null) pieceCount++;
    }
  }

  // 开局阶段：只考虑已有棋子周围的位置
  if (pieceCount < 10) {
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (!isEmptyPosition(board, row, col)) continue;
        if (!hasNeighbor(board, row, col, 2)) continue;

        const score = quickEvaluate(board, row, col, player);
        moves.push({ pos: { row, col }, score });
      }
    }
  } else {
    // 中后期：使用更全面的评估
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (!isEmptyPosition(board, row, col)) continue;
        if (!hasNeighbor(board, row, col)) continue;

        const score = quickEvaluate(board, row, col, player);
        moves.push({ pos: { row, col }, score });
      }
    }
  }

  // 按分数排序并限制数量
  moves.sort((a, b) => b.score - a.score);
  return moves.slice(0, AI_CONFIG.MAX_BREADTH);
}

// 快速评估函数（用于候选节点排序）
function quickEvaluate(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): number {
  const opponent = getOpponent(player);
  let attackScore = evaluateForPlayer(board, row, col, player);
  let defenseScore = evaluateForPlayer(board, row, col, opponent);

  // 检查是否是禁手
  if (player === 'black' && checkForbiddenMove(board, row, col, player)) {
    attackScore = SCORE.FORBIDDEN;
  }

  return Math.max(attackScore, defenseScore * 0.9);
}

// 为特定玩家评估位置
function evaluateForPlayer(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): number {
  if (!isEmptyPosition(board, row, col)) return 0;

  const boardCopy = board.map(r => [...r]);
  boardCopy[row]![col] = player;

  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let maxScore = 0;

  for (const [dr, dc] of directions) {
    const score = evaluateDirection(boardCopy, row, col, dr, dc, player);
    maxScore = Math.max(maxScore, score);
  }

  return maxScore;
}

// 评估某个方向
function evaluateDirection(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): number {
  const line = getLineInfo(board, row, col, dr, dc, player);

  if (line.count >= 5) return SCORE.FIVE;
  if (line.count === 4) {
    if (line.openEnds === 2) return SCORE.LIVE_FOUR;
    if (line.openEnds === 1) return SCORE.RUSH_FOUR;
  }
  if (line.count === 3) {
    if (line.openEnds === 2) return SCORE.LIVE_THREE;
    if (line.openEnds === 1) return SCORE.RUSH_THREE;
  }
  if (line.count === 2) {
    if (line.openEnds === 2) return SCORE.LIVE_TWO;
    if (line.openEnds === 1) return SCORE.SLEEP_TWO;
  }

  return 0;
}

// 获取某条线的信息
function getLineInfo(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): { count: number; openEnds: number } {
  let count = 1;
  let openEnds = 0;
  let blocked = false;

  // 正方向
  let i = 1;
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
  blocked = false;
  let j = 1;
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

// 完整评估函数
function fullEvaluate(board: PieceType[][], player: PlayerColor): EvaluationResult {
  const opponent = getOpponent(player);
  let score = 0;
  const threats: Threat[] = [];

  // 检查是否有人已经赢了
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]![col] === player) {
        if (checkWin(board, row, col, player)) {
          return { score: SCORE.FIVE, threats: [] };
        }
      }
    }
  }

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]![col] === player) {
        const evalResult = evaluatePosition(board, row, col, player);
        score += evalResult.score;
        threats.push(...evalResult.threats);
      }
    }
  }

  // 减去对手的威胁分数
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]![col] === opponent) {
        const evalResult = evaluatePosition(board, row, col, opponent);
        score -= evalResult.score * 0.9;
      }
    }
  }

  // 位置优势：越靠近中心越好
  const centerAdvantage = evaluateCenterAdvantage(board, player);
  score += centerAdvantage;

  return { score, threats };
}

// 评估某个位置及其周围
function evaluatePosition(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): EvaluationResult {
  let score = 0;
  const threats: Threat[] = [];
  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (const [dr, dc] of directions) {
    const line = getLineInfo(board, row, col, dr, dc, player);

    if (line.count >= 5) {
      score += SCORE.FIVE;
      threats.push({ type: 'five', positions: [{ row, col }] });
    } else if (line.count === 4 && line.openEnds === 2) {
      score += SCORE.LIVE_FOUR;
      threats.push({ type: 'live_four', positions: [{ row, col }] });
    } else if (line.count === 4 && line.openEnds === 1) {
      score += SCORE.RUSH_FOUR;
      threats.push({ type: 'rush_four', positions: [{ row, col }] });
    } else if (line.count === 3 && line.openEnds === 2) {
      score += SCORE.LIVE_THREE;
      threats.push({ type: 'live_three', positions: [{ row, col }] });
    } else if (line.count === 3 && line.openEnds === 1) {
      score += SCORE.RUSH_THREE;
      threats.push({ type: 'rush_three', positions: [{ row, col }] });
    } else if (line.count === 2 && line.openEnds === 2) {
      score += SCORE.LIVE_TWO;
    } else if (line.count === 2 && line.openEnds === 1) {
      score += SCORE.SLEEP_TWO;
    }
  }

  return { score, threats };
}

// 评估中心优势
function evaluateCenterAdvantage(board: PieceType[][], player: PlayerColor): number {
  let advantage = 0;
  const center = 7;

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]![col] === player) {
        const dist = Math.abs(row - center) + Math.abs(col - center);
        advantage += (14 - dist);
      }
    }
  }

  return advantage * 2;
}

// Minimax算法与Alpha-Beta剪枝
function minimax(
  board: PieceType[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizingPlayer: boolean,
  player: PlayerColor
): number {
  // 检查终局状态
  if (depth === 0 || isBoardFull(board)) {
    const currentPlayer = maximizingPlayer ? player : getOpponent(player);
    return fullEvaluate(board, currentPlayer).score;
  }

  const currentPlayer = maximizingPlayer ? player : getOpponent(player);
  const candidates = generateCandidateMoves(board, currentPlayer);

  if (candidates.length === 0) {
    return 0;
  }

  if (maximizingPlayer) {
    let maxEval = -Infinity;
    for (const move of candidates) {
      const { row, col } = move.pos;

      // 检查禁手
      if (currentPlayer === 'black' && checkForbiddenMove(board, row, col, currentPlayer)) {
        continue;
      }

      // 模拟落子
      const newBoard = board.map(r => [...r]);
      newBoard[row]![col] = currentPlayer;

      // 检查是否获胜
      if (checkWin(newBoard, row, col, currentPlayer)) {
        return SCORE.FIVE;
      }

      const evalScore = minimax(newBoard, depth - 1, alpha, beta, false, player);
      maxEval = Math.max(maxEval, evalScore);
      alpha = Math.max(alpha, evalScore);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of candidates) {
      const { row, col } = move.pos;

      // 检查禁手
      if (currentPlayer === 'black' && checkForbiddenMove(board, row, col, currentPlayer)) {
        continue;
      }

      // 模拟落子
      const newBoard = board.map(r => [...r]);
      newBoard[row]![col] = currentPlayer;

      // 检查是否获胜
      if (checkWin(newBoard, row, col, currentPlayer)) {
        return -SCORE.FIVE;
      }

      const evalScore = minimax(newBoard, depth - 1, alpha, beta, true, player);
      minEval = Math.min(minEval, evalScore);
      beta = Math.min(beta, evalScore);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

// AI选择最佳位置（对外接口）
export function getAIMove(board: PieceType[][], aiColor: PlayerColor): Position | null {
  // 第一手：如果棋盘为空，下在中心
  let isEmpty = true;
  for (let i = 0; i < BOARD_SIZE; i++) {
    for (let j = 0; j < BOARD_SIZE; j++) {
      if (board[i]![j] !== null) {
        isEmpty = false;
        break;
      }
    }
    if (!isEmpty) break;
  }

  if (isEmpty) {
    return { row: 7, col: 7 };
  }

  // 检查是否有必胜/必防的招数
  const criticalMove = findCriticalMove(board, aiColor);
  if (criticalMove) {
    return criticalMove;
  }

  // 生成候选移动
  const candidates = generateCandidateMoves(board, aiColor);

  if (candidates.length === 0) {
    // 如果没有好的位置，下在中心附近的空位
    for (let row = 6; row <= 8; row++) {
      for (let col = 6; col <= 8; col++) {
        if (isEmptyPosition(board, row, col)) {
          return { row, col };
        }
      }
    }
    return null;
  }

  // 使用Minimax选择最佳移动
  let bestScore = -Infinity;
  let bestMove: Position | null = null;

  for (const move of candidates) {
    const { row, col } = move.pos;

    // 检查禁手
    if (aiColor === 'black' && checkForbiddenMove(board, row, col, aiColor)) {
      continue;
    }

    const newBoard = board.map(r => [...r]);
    newBoard[row]![col] = aiColor;

    // 检查是否获胜
    if (checkWin(newBoard, row, col, aiColor)) {
      return { row, col };
    }

    const score = minimax(newBoard, AI_CONFIG.MAX_DEPTH - 1, -Infinity, Infinity, false, aiColor);

    if (score > bestScore) {
      bestScore = score;
      bestMove = { row, col };
    }
  }

  return bestMove || candidates[0]!.pos;
}

// 查找关键招数（必胜或必防）
function findCriticalMove(board: PieceType[][], player: PlayerColor): Position | null {
  const opponent = getOpponent(player);

  // 首先检查是否能直接获胜
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!isEmptyPosition(board, row, col)) continue;
      if (!hasNeighbor(board, row, col)) continue;

      // 检查禁手
      if (player === 'black' && checkForbiddenMove(board, row, col, player)) {
        continue;
      }

      const boardCopy = board.map(r => [...r]);
      boardCopy[row]![col] = player;

      if (checkWin(boardCopy, row, col, player)) {
        return { row, col };
      }
    }
  }

  // 检查对手是否能获胜，如果能则必须防守
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!isEmptyPosition(board, row, col)) continue;
      if (!hasNeighbor(board, row, col)) continue;

      const boardCopy = board.map(r => [...r]);
      boardCopy[row]![col] = opponent;

      if (checkWin(boardCopy, row, col, opponent)) {
        return { row, col };
      }
    }
  }

  return null;
}

// 检查周围是否有棋子（用于优化搜索范围）
function hasNeighbor(board: PieceType[][], row: number, col: number, radius: number = AI_CONFIG.NEIGHBOR_RADIUS): boolean {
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
