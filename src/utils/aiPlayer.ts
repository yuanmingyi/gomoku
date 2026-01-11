import type { PieceType, PlayerColor, Position } from '../types/game';
import { isValidPosition, isEmptyPosition, getOpponent, checkWin, checkForbiddenMove } from './gameLogic';

const BOARD_SIZE = 15;
const SEARCH_DEPTH = 4; // 搜索深度
const MAX_CANDIDATES = 10; // 每层评估的候选位置数

// 评估分数常量
const SCORE_WIN = 100000000;
const SCORE_FIVE = 10000000;
const SCORE_LIVE_FOUR = 1000000;
const SCORE_RUSH_FOUR = 100000;
const SCORE_LIVE_THREE = 10000;
const SCORE_SLEEP_THREE = 1000;
const SCORE_LIVE_TWO = 100;
const SCORE_SLEEP_TWO = 10;

// 新增：组合威胁分数
const SCORE_THREE_FOUR = 20000000; // 三四组合（一三一四）
const SCORE_THREE_THREE_WHITE = 15000000; // 白棋三三（非禁手）
const SCORE_FOUR_FOUR_WHITE = 15000000; // 白棋四四（非禁手）

// 防守权重：阻止对手获胜的优先级
const DEFENSE_MULTIPLIER = 1.5; // 防守权重更高
const SCORE_OPPONENT_FIVE = 50000000; // 对手即将五连，必须防守
const SCORE_OPPONENT_LIVE_FOUR = 30000000; // 对手活四，必须立即防守
const SCORE_OPPONENT_RUSH_FOUR = 5000000; // 对手冲四，需要防守
const SCORE_OPPONENT_LIVE_THREE = 500000; // 对手活三，值得关注

// 方向数组
const DIRECTIONS: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];

// 模式类型
interface Pattern {
  score: number;
  type: string;
}

// 候选移动
interface CandidateMove {
  pos: Position;
  score: number;
  attackScore: number;
  defenseScore: number;
  multiThreatBonus: number; // 多重威胁奖励
}

// 威胁统计
interface ThreatCount {
  liveFours: number;      // 活四数量
  rushFours: number;      // 冲四数量
  liveThrees: number;     // 活三数量
  totalThreats: number;   // 总威胁数
  isForcingWin: boolean;  // 是否形成必胜（三四、三三、四四）
}

// AI选择最佳位置
export function getAIMove(board: PieceType[][], aiColor: PlayerColor): Position | null {
  // 第一手：如果棋盘为空，下在中心
  if (isBoardEmpty(board)) {
    return { row: 7, col: 7 };
  }

  const opponent = getOpponent(aiColor);
  const candidates = getCandidateMoves(board, aiColor);

  if (candidates.length === 0) {
    return findCenterMove(board);
  }

  // ===== 紧急胜负判断（0-1步）=====

  // 1. AI现在能五连 → 立即获胜
  for (const c of candidates) {
    if (c.attackScore >= SCORE_FIVE) {
      return c.pos;
    }
  }

  // 2. 对手下一步能五连 → 必须防守（否则下回合对手就赢）
  for (const c of candidates) {
    if (c.defenseScore >= SCORE_OPPONENT_FIVE) {
      return c.pos;
    }
  }

  // 3. 对手有活四 → 必须立即防守（对手下回合就赢，优先于AI的任何进攻）
  // 原因：即使AI有活四或活三，对手先走一步就能五连获胜
  for (const c of candidates) {
    if (c.defenseScore >= SCORE_OPPONENT_LIVE_FOUR) {
      return c.pos;
    }
  }

  // ===== 强威胁创造（对手没有立即获胜手段时）=====

  // 4. AI多重威胁必胜（三四、三三白、四四白）
  // 这些组合让对手无法同时防守所有威胁，是极强的攻击手段
  const multiThreatThreshold = Math.min(SCORE_THREE_FOUR, SCORE_THREE_THREE_WHITE, SCORE_FOUR_FOUR_WHITE);
  for (const c of candidates) {
    if (c.multiThreatBonus >= multiThreatThreshold) {
      return c.pos;
    }
  }

  // 5. AI能形成活四 → 仅次于多重威胁
  // 活四几乎必胜（对手只能挡一边）
  for (const c of candidates) {
    if (c.attackScore >= SCORE_LIVE_FOUR) {
      return c.pos;
    }
  }

  // ===== 次级攻防 =====

  // 6. AI能形成冲四
  for (const c of candidates) {
    if (c.attackScore >= SCORE_RUSH_FOUR) {
      return c.pos;
    }
  }

  // 7. 对手有冲四 → 需要防守
  for (const c of candidates) {
    if (c.defenseScore >= SCORE_OPPONENT_RUSH_FOUR) {
      return c.pos;
    }
  }

  // 8. AI能形成活三 → 重要的进攻手段
  for (const c of candidates) {
    if (c.attackScore >= SCORE_LIVE_THREE) {
      return c.pos;
    }
  }

  // ===== 深度搜索 =====
  // Minimax搜索最佳位置
  let bestScore = -Infinity;
  let bestMove: Position | null = null;

  for (const candidate of candidates.slice(0, MAX_CANDIDATES)) {
    const { pos } = candidate;

    const newBoard = simulateMove(board, pos.row, pos.col, aiColor);
    if (!newBoard) continue;

    // 黑棋禁手检查
    if (aiColor === 'black') {
      const forbidden = checkForbiddenMove(newBoard, pos.row, pos.col, 'black');
      if (forbidden) continue;
    }

    // 检查获胜（双重检查）
    if (checkWin(newBoard, pos.row, pos.col, aiColor)) {
      return pos;
    }

    const score = minimax(newBoard, SEARCH_DEPTH - 1, -Infinity, Infinity, false, aiColor, opponent);

    if (score > bestScore) {
      bestScore = score;
      bestMove = pos;
    }
  }

  return bestMove || candidates[0]?.pos || null;
}

// Minimax算法 + Alpha-Beta剪枝
function minimax(
  board: PieceType[][],
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean,
  aiColor: PlayerColor,
  currentColor: PlayerColor
): number {
  // 检查终局状态
  const gameState = evaluateGameState(board);
  if (gameState.winner) {
    return gameState.winner === aiColor ? SCORE_WIN : -SCORE_WIN;
  }
  if (gameState.isFull) {
    return 0;
  }

  // 达到搜索深度
  if (depth === 0) {
    return evaluateBoard(board, aiColor);
  }

  const candidates = getCandidateMoves(board, currentColor);

  if (candidates.length === 0) {
    return evaluateBoard(board, aiColor);
  }

  const searchCandidates = candidates.slice(0, MAX_CANDIDATES);

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const candidate of searchCandidates) {
      const { pos } = candidate;
      const newBoard = simulateMove(board, pos.row, pos.col, currentColor);
      if (!newBoard) continue;

      // 黑棋禁手检查
      if (currentColor === 'black') {
        const forbidden = checkForbiddenMove(newBoard, pos.row, pos.col, 'black');
        if (forbidden) continue;
      }

      // 检查获胜
      if (checkWin(newBoard, pos.row, pos.col, currentColor)) {
        return currentColor === aiColor ? SCORE_WIN : -SCORE_WIN;
      }

      const evalScore = minimax(
        newBoard,
        depth - 1,
        alpha,
        beta,
        false,
        aiColor,
        getOpponent(currentColor)
      );

      maxEval = Math.max(maxEval, evalScore);
      alpha = Math.max(alpha, evalScore);
      if (beta <= alpha) break; // Beta剪枝
    }
    return maxEval === -Infinity ? evaluateBoard(board, aiColor) : maxEval;
  } else {
    let minEval = Infinity;
    for (const candidate of searchCandidates) {
      const { pos } = candidate;
      const newBoard = simulateMove(board, pos.row, pos.col, currentColor);
      if (!newBoard) continue;

      // 黑棋禁手检查
      if (currentColor === 'black') {
        const forbidden = checkForbiddenMove(newBoard, pos.row, pos.col, 'black');
        if (forbidden) {
          // 黑棋下禁手，对AI有利
          minEval = Math.min(minEval, SCORE_WIN);
          continue;
        }
      }

      // 检查获胜
      if (checkWin(newBoard, pos.row, pos.col, currentColor)) {
        return currentColor === aiColor ? SCORE_WIN : -SCORE_WIN;
      }

      const evalScore = minimax(
        newBoard,
        depth - 1,
        alpha,
        beta,
        true,
        aiColor,
        getOpponent(currentColor)
      );

      minEval = Math.min(minEval, evalScore);
      beta = Math.min(beta, evalScore);
      if (beta <= alpha) break; // Alpha剪枝
    }
    return minEval === Infinity ? evaluateBoard(board, aiColor) : minEval;
  }
}

// 获取候选移动
function getCandidateMoves(board: PieceType[][], player: PlayerColor): CandidateMove[] {
  const moves: CandidateMove[] = [];
  const opponent = getOpponent(player);

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!isEmptyPosition(board, row, col)) continue;
      if (!hasNeighbor(board, row, col)) continue;

      const attackScore = evaluatePosition(board, row, col, player);

      // 防守分数：评估对手在这个位置下子能获得什么
      // 需要转换为防守紧迫性分数
      const opponentAttackScore = evaluatePosition(board, row, col, opponent);
      const defenseScore = convertAttackScoreToDefenseUrgency(opponentAttackScore);

      // 计算多重威胁奖励
      const multiThreatBonus = calculateMultiThreatBonus(board, row, col, player);

      // 防守权重稍高，多重威胁获得额外加分
      const score = Math.max(attackScore, defenseScore) + multiThreatBonus;

      moves.push({
        pos: { row, col },
        score,
        attackScore,
        defenseScore,
        multiThreatBonus
      });
    }
  }

  moves.sort((a, b) => b.score - a.score);
  return moves;
}

// 将对手的攻击分数转换为防守紧迫性分数
function convertAttackScoreToDefenseUrgency(opponentAttackScore: number): number {
  // 如果对手能五连，这是最高优先级的防守
  if (opponentAttackScore >= SCORE_FIVE) {
    return SCORE_OPPONENT_FIVE;
  }
  // 如果对手能形成活四，必须立即防守
  if (opponentAttackScore >= SCORE_LIVE_FOUR) {
    return SCORE_OPPONENT_LIVE_FOUR;
  }
  // 如果对手能形成冲四，需要防守
  if (opponentAttackScore >= SCORE_RUSH_FOUR) {
    return SCORE_OPPONENT_RUSH_FOUR;
  }
  // 如果对手能形成活三，值得关注
  if (opponentAttackScore >= SCORE_LIVE_THREE) {
    return SCORE_OPPONENT_LIVE_THREE;
  }
  // 其他威胁按比例降低
  return opponentAttackScore * DEFENSE_MULTIPLIER;
}

// 评估某个位置的得分
function evaluatePosition(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): number {
  if (!isEmptyPosition(board, row, col)) return 0;

  const boardCopy = board.map(r => [...r]);
  if (boardCopy[row]) {
    boardCopy[row][col] = player;
  }

  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let maxScore = 0;

  for (const [dr, dc] of directions) {
    const pattern = analyzePattern(boardCopy, row, col, dr, dc, player);
    maxScore = Math.max(maxScore, pattern.score);
  }

  return maxScore;
}

// 分析某个方向的棋型
function analyzePattern(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): Pattern {
  const line = getLine(board, row, col, dr, dc, player);
  const { count, openEnds, spaceAfter } = line;

  // 五连
  if (count >= 5) return { score: SCORE_FIVE, type: 'five' };

  // 活四
  if (count === 4 && openEnds === 2) {
    return { score: SCORE_LIVE_FOUR, type: 'liveFour' };
  }

  // 冲四
  if (count === 4 && openEnds === 1) {
    return { score: SCORE_RUSH_FOUR, type: 'rushFour' };
  }

  // 跳四（能形成活四）
  if (count === 3 && openEnds === 2 && spaceAfter) {
    return { score: SCORE_RUSH_FOUR * 0.8, type: 'jumpFour' };
  }

  // 活三
  if (count === 3 && openEnds === 2) {
    return { score: SCORE_LIVE_THREE, type: 'liveThree' };
  }

  // 眠三
  if (count === 3 && openEnds === 1) {
    return { score: SCORE_SLEEP_THREE, type: 'sleepThree' };
  }

  // 跳三
  if (count === 2 && openEnds === 2 && spaceAfter) {
    return { score: SCORE_SLEEP_THREE * 0.5, type: 'jumpThree' };
  }

  // 活二
  if (count === 2 && openEnds === 2) {
    return { score: SCORE_LIVE_TWO, type: 'liveTwo' };
  }

  // 眠二
  if (count === 2 && openEnds === 1) {
    return { score: SCORE_SLEEP_TWO, type: 'sleepTwo' };
  }

  return { score: 0, type: 'none' };
}

// 获取某个方向的连线信息
function getLine(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): { count: number; openEnds: number; spaceAfter: boolean } {
  let count = 1;
  let openEnds = 0;
  let spaceAfter = false;

  // 正方向
  let i = 1;
  let foundEmpty = false;
  while (i <= 6) {
    const newRow = row + dr * i;
    const newCol = col + dc * i;
    if (!isValidPosition(newRow, newCol)) break;

    const cell = board[newRow]?.[newCol];
    if (cell === player) {
      if (foundEmpty) break;
      count++;
    } else if (cell === null) {
      if (!foundEmpty) {
        foundEmpty = true;
        // 检查空位后面是否还有空间
        const nextRow = row + dr * (i + 1);
        const nextCol = col + dc * (i + 1);
        if (isValidPosition(nextRow, nextCol) && board[nextRow]?.[nextCol] === null) {
          spaceAfter = true;
        }
      } else {
        break;
      }
    } else {
      break;
    }
    i++;
  }

  if (!foundEmpty && i <= 6) {
    const nextRow = row + dr * i;
    const nextCol = col + dc * i;
    if (isValidPosition(nextRow, nextCol) && board[nextRow]?.[nextCol] === null) {
      openEnds++;
    }
  } else if (foundEmpty) {
    openEnds++;
  }

  // 反方向
  let j = 1;
  foundEmpty = false;
  while (j <= 6) {
    const newRow = row - dr * j;
    const newCol = col - dc * j;
    if (!isValidPosition(newRow, newCol)) break;

    const cell = board[newRow]?.[newCol];
    if (cell === player) {
      if (foundEmpty) break;
      count++;
    } else if (cell === null) {
      if (!foundEmpty) {
        foundEmpty = true;
        const nextRow = row - dr * (j + 1);
        const nextCol = col - dc * (j + 1);
        if (isValidPosition(nextRow, nextCol) && board[nextRow]?.[nextCol] === null) {
          spaceAfter = spaceAfter || true;
        }
      } else {
        break;
      }
    } else {
      break;
    }
    j++;
  }

  if (!foundEmpty && j <= 6) {
    const nextRow = row - dr * j;
    const nextCol = col - dc * j;
    if (isValidPosition(nextRow, nextCol) && board[nextRow]?.[nextCol] === null) {
      openEnds++;
    }
  } else if (foundEmpty) {
    openEnds++;
  }

  return { count, openEnds, spaceAfter };
}

// 评估棋盘整体局面
function evaluateBoard(board: PieceType[][], aiColor: PlayerColor): number {
  let aiScore = 0;
  let opponentScore = 0;
  const opponent = getOpponent(aiColor);

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const cell = board[row]?.[col];
      if (cell === aiColor) {
        aiScore += evaluatePieceAt(board, row, col, aiColor);
      } else if (cell === opponent) {
        opponentScore += evaluatePieceAt(board, row, col, opponent);
      }
    }
  }

  // 中心位置加分
  const centerBonus = evaluateCenterControl(board, aiColor) - evaluateCenterControl(board, opponent);

  // 防守权重稍高
  return (aiScore - opponentScore * 1.1) + centerBonus * 10;
}

// 评估棋子价值
function evaluatePieceAt(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): number {
  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let totalScore = 0;

  for (const [dr, dc] of directions) {
    const pattern = analyzePattern(board, row, col, dr, dc, player);
    totalScore += pattern.score;
  }

  return totalScore;
}

// 评估中心控制
function evaluateCenterControl(board: PieceType[][], player: PlayerColor): number {
  let score = 0;
  const center = 7;
  const radius = 4;

  for (let row = center - radius; row <= center + radius; row++) {
    for (let col = center - radius; col <= center + radius; col++) {
      if (row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE) {
        if (board[row]?.[col] === player) {
          const dist = Math.abs(row - center) + Math.abs(col - center);
          score += (radius * 2 - dist) * 2;
        }
      }
    }
  }

  return score;
}

// 评估游戏状态
function evaluateGameState(board: PieceType[][]): {
  winner: PlayerColor | null;
  isFull: boolean;
} {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const cell = board[row]?.[col];
      if (cell !== null && cell !== undefined) {
        if (checkWin(board, row, col, cell)) {
          return { winner: cell, isFull: false };
        }
      }
    }
  }

  let isFull = true;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]?.[col] === null || board[row]?.[col] === undefined) {
        isFull = false;
        break;
      }
    }
    if (!isFull) break;
  }

  return { winner: null, isFull };
}

// ==================== 多重威胁检测 ====================

// 计算多重威胁奖励（三四、三三、四四等必胜模式）
function calculateMultiThreatBonus(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): number {
  // 模拟落子
  const boardCopy = board.map(r => [...r]);
  if (boardCopy[row]) {
    boardCopy[row][col] = player;
  }

  // 统计四个方向的威胁
  const threats = countThreatsInAllDirections(boardCopy, row, col, player);

  // 五连直接返回最高分
  if (threats.liveFours >= 1) {
    return SCORE_FIVE; // 已经形成五连（或即将形成）
  }

  // 白棋：三三、四四是必胜模式（非禁手）
  if (player === 'white') {
    if (threats.liveThrees >= 2) {
      return SCORE_THREE_THREE_WHITE; // 白棋双三必胜
    }
    if (threats.rushFours >= 2) {
      return SCORE_FOUR_FOUR_WHITE; // 白棋双四必胜
    }
  }

  // 黑棋：三四是必胜模式（三三和四四是禁手，不能走）
  if (player === 'black') {
    // 三四组合：一个活三 + 一个四（活四或冲四）
    if (threats.liveThrees >= 1 && (threats.liveFours >= 1 || threats.rushFours >= 1)) {
      // 需要检查这不是禁手
      const forbidden = checkForbiddenMove(board, row, col, 'black');
      if (!forbidden) {
        return SCORE_THREE_FOUR;
      }
    }
  } else {
    // 白棋三四组合
    if (threats.liveThrees >= 1 && (threats.liveFours >= 1 || threats.rushFours >= 1)) {
      return SCORE_THREE_FOUR;
    }
  }

  // 多重威胁加分（虽然不是必胜，但很有威胁）
  let bonus = 0;
  if (threats.liveThrees >= 2) {
    bonus += SCORE_LIVE_THREE * 0.5; // 双活三加分
  }
  if (threats.rushFours >= 1 && threats.liveThrees >= 1) {
    bonus += SCORE_RUSH_FOUR * 0.3; // 四三组合加分
  }

  return bonus;
}

// 统计某个位置在所有方向的威胁数量
function countThreatsInAllDirections(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): ThreatCount {
  let liveFours = 0;
  let rushFours = 0;
  let liveThrees = 0;

  for (const [dr, dc] of DIRECTIONS) {
    const pattern = analyzePattern(board, row, col, dr, dc, player);
    if (pattern.type === 'liveFour') liveFours++;
    else if (pattern.type === 'rushFour' || pattern.type === 'jumpFour') rushFours++;
    else if (pattern.type === 'liveThree' || pattern.type === 'jumpThree') liveThrees++;
  }

  const totalThreats = liveFours + rushFours + liveThrees;
  const isForcingWin =
    liveFours >= 1 ||
    rushFours >= 2 ||
    (player === 'white' && liveThrees >= 2) ||
    (player === 'white' && rushFours >= 2);

  return { liveFours, rushFours, liveThrees, totalThreats, isForcingWin };
}

// ==================== 原有函数继续 ====================

// 检查棋盘是否为空
function isBoardEmpty(board: PieceType[][]): boolean {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]?.[col] !== null) {
        return false;
      }
    }
  }
  return true;
}

// 模拟落子
function simulateMove(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): PieceType[][] | null {
  if (!isEmptyPosition(board, row, col)) return null;

  const newBoard = board.map(r => [...r]);
  if (newBoard[row]) {
    newBoard[row][col] = player;
  }
  return newBoard;
}

// 查找中心附近的空位
function findCenterMove(board: PieceType[][]): Position | null {
  const center = 7;
  for (let dist = 0; dist <= 3; dist++) {
    for (let row = center - dist; row <= center + dist; row++) {
      for (let col = center - dist; col <= center + dist; col++) {
        if (row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE) {
          if (isEmptyPosition(board, row, col)) {
            return { row, col };
          }
        }
      }
    }
  }
  return null;
}

// 检查周围是否有棋子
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
