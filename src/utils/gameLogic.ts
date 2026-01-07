import type { PieceType, PlayerColor, Position, ForbiddenMove } from '../types/game';
import { ForbiddenType } from '../types/game';

const BOARD_SIZE = 15;

// 创建初始棋盘
export function createInitialBoard(): PieceType[][] {
  return Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null));
}

// 检查位置是否在棋盘内
export function isValidPosition(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

// 检查位置是否为空
export function isEmptyPosition(board: PieceType[][], row: number, col: number): boolean {
  return isValidPosition(row, col) && board[row]![col] === null;
}

// 获取相反的玩家
export function getOpponent(player: PlayerColor): PlayerColor {
  return player === 'black' ? 'white' : 'black';
}

// 检查是否获胜（五连珠）
export function checkWin(board: PieceType[][], row: number, col: number, player: PlayerColor): boolean {
  const directions: Array<[number, number]> = [
    [0, 1],   // 水平
    [1, 0],   // 垂直
    [1, 1],   // 对角线
    [1, -1]   // 反对角线
  ];

  for (const [dr, dc] of directions) {
    let count = 1;

    // 正方向计数
    for (let i = 1; i < 5; i++) {
      const newRow = row + dr * i;
      const newCol = col + dc * i;
      if (isValidPosition(newRow, newCol) && board[newRow]![newCol] === player) {
        count++;
      } else {
        break;
      }
    }

    // 反方向计数
    for (let i = 1; i < 5; i++) {
      const newRow = row - dr * i;
      const newCol = col - dc * i;
      if (isValidPosition(newRow, newCol) && board[newRow]![newCol] === player) {
        count++;
      } else {
        break;
      }
    }

    if (count >= 5) {
      return true;
    }
  }

  return false;
}

// 检查是否长连（超过5子）
export function checkOverline(board: PieceType[][], row: number, col: number, player: PlayerColor): boolean {
  const directions: Array<[number, number]> = [
    [0, 1],   // 水平
    [1, 0],   // 垂直
    [1, 1],   // 对角线
    [1, -1]   // 反对角线
  ];

  for (const [dr, dc] of directions) {
    let count = 1;

    // 正方向计数
    for (let i = 1; i < 6; i++) {
      const newRow = row + dr * i;
      const newCol = col + dc * i;
      if (isValidPosition(newRow, newCol) && board[newRow]![newCol] === player) {
        count++;
      } else {
        break;
      }
    }

    // 反方向计数
    for (let i = 1; i < 6; i++) {
      const newRow = row - dr * i;
      const newCol = col - dc * i;
      if (isValidPosition(newRow, newCol) && board[newRow]![newCol] === player) {
        count++;
      } else {
        break;
      }
    }

    if (count > 5) {
      return true;
    }
  }

  return false;
}

// 检查特定方向是否形成四（活四或冲四）
function checkFourInDirection(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): boolean {
  // 检查连续四子
  const continuous = countContinuous(board, row, col, dr, dc, player);
  if (continuous.count === 4 && continuous.openEnds >= 1) {
    return true;
  }

  // 检查跳过一个空位的四子模式（如 ●●●○●）
  const withGap = countWithOneGap(board, row, col, dr, dc, player);
  return withGap.count === 4 && withGap.openEnds >= 1;
}

// 检查特定方向是否形成活三
function checkThreeInDirection(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): boolean {
  // 检查连续三子，且两端开放
  const continuous = countContinuous(board, row, col, dr, dc, player);
  if (continuous.count === 3 && continuous.openEnds === 2) {
    return true;
  }

  // 检查跳过一个空位的三子模式（如 ●●○●），且两端开放
  const withGap = countWithOneGap(board, row, col, dr, dc, player);
  if (withGap.count === 3 && withGap.openEnds === 2) {
    return true;
  }

  return false;
}

// 计算连续的棋子数和两端状态
function countContinuous(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): { count: number; openEnds: number } {
  let count = 0;
  let openEnds = 0;

  // 正方向
  let i = 1;
  while (i < 5) {
    const newRow = row + dr * i;
    const newCol = col + dc * i;
    if (!isValidPosition(newRow, newCol)) {
      break;
    }
    if (board[newRow]?.[newCol] === player) {
      count++;
    } else if (board[newRow]?.[newCol] === null) {
      openEnds++;
      break;
    } else {
      break;
    }
    i++;
  }

  // 反方向
  let j = 1;
  while (j < 5) {
    const newRow = row - dr * j;
    const newCol = col - dc * j;
    if (!isValidPosition(newRow, newCol)) {
      break;
    }
    if (board[newRow]?.[newCol] === player) {
      count++;
    } else if (board[newRow]?.[newCol] === null) {
      openEnds++;
      break;
    } else {
      break;
    }
    j++;
  }

  return { count: count + 1, openEnds };
}

// 计算允许一个空位的棋子数和两端状态
function countWithOneGap(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): { count: number; openEnds: number } {
  let count = 0;
  let positions: Array<{row: number, col: number}> = [];
  let gapUsed = false;

  // 向正方向查找
  let i = 0;
  while (i <= 5) {
    const newRow = row + dr * i;
    const newCol = col + dc * i;
    if (!isValidPosition(newRow, newCol)) break;

    const cell = board[newRow]?.[newCol];
    if (cell === player) {
      positions.push({ row: newRow, col: newCol });
      count++;
    } else if (cell === null && !gapUsed) {
      gapUsed = true;
    } else {
      break;
    }
    i++;
  }

  // 向反方向查找
  gapUsed = false;
  let j = 1;
  while (j <= 5) {
    const newRow = row - dr * j;
    const newCol = col - dc * j;
    if (!isValidPosition(newRow, newCol)) break;

    const cell = board[newRow]?.[newCol];
    if (cell === player) {
      positions.push({ row: newRow, col: newCol });
      count++;
    } else if (cell === null && !gapUsed) {
      gapUsed = true;
    } else {
      break;
    }
    j++;
  }

  // 找到最左和最右的位置
  if (positions.length === 0) return { count: 0, openEnds: 0 };

  // 排序位置
  positions.sort((a, b) => {
    const valA = a.row * dc + a.col * dr;
    const valB = b.row * dc + b.col * dr;
    return valA - valB;
  });

  const first = positions[0]!;
  const last = positions[positions.length - 1]!;

  // 检查两端是否开放
  let openEnds = 0;

  // 检查一端
  const beforeFirst = {
    row: first.row - dr,
    col: first.col - dc
  };
  if (isValidPosition(beforeFirst.row, beforeFirst.col) &&
      board[beforeFirst.row]?.[beforeFirst.col] === null) {
    openEnds++;
  }

  // 检查另一端
  const afterLast = {
    row: last.row + dr,
    col: last.col + dc
  };
  if (isValidPosition(afterLast.row, afterLast.col) &&
      board[afterLast.row]?.[afterLast.col] === null) {
    openEnds++;
  }

  return { count, openEnds };
}

// 检查某个位置是否是禁手
export function checkForbiddenMove(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): ForbiddenMove | null {
  // 只有黑棋有禁手规则
  if (player !== 'black') {
    return null;
  }

  // 创建 board 的深拷贝，避免直接修改原始 board
  const boardCopy = board.map(row => [...row]);

  // 临时放置棋子
  boardCopy[row]![col] = player;

  const forbiddenTypes: ForbiddenType[] = [];

  // 检查长连禁手
  if (checkOverline(boardCopy, row, col, player)) {
    forbiddenTypes.push(ForbiddenType.OVERLINE);
  }

  // 检查四四禁手
  let fourCount = 0;
  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of directions) {
    if (checkFourInDirection(boardCopy, row, col, dr, dc, player)) {
      fourCount++;
    }
  }
  if (fourCount >= 2) {
    forbiddenTypes.push(ForbiddenType.FOUR_FOUR);
  }

  // 检查三三禁手 - 使用更全面的方法
  if (checkThreeThree(boardCopy, row, col, player)) {
    forbiddenTypes.push(ForbiddenType.THREE_THREE);
  }

  if (forbiddenTypes.length > 0) {
    return {
      position: { row, col },
      type: forbiddenTypes[0]!
    };
  }

  return null;
}

// 检查三三禁手（更全面的检查）
function checkThreeThree(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): boolean {
  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let threeCount = 0;

  for (const [dr, dc] of directions) {
    // 检查这个方向是否形成活三
    if (isLiveThreeInDirection(board, row, col, dr, dc, player)) {
      threeCount++;
    }
  }

  return threeCount >= 2;
}

// 检查特定方向是否形成活三（更精确的判断）
function isLiveThreeInDirection(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): boolean {
  // 检查连续活三
  const continuous = countContinuous(board, row, col, dr, dc, player);
  if (continuous.count === 3 && continuous.openEnds === 2) {
    return true;
  }

  // 检查跳过一个空位的活三
  const withGap = countWithOneGap(board, row, col, dr, dc, player);
  if (withGap.count === 3 && withGap.openEnds === 2) {
    return true;
  }

  return false;
}

// 获取所有禁手位置
export function getAllForbiddenMoves(board: PieceType[][], player: PlayerColor): Position[] {
  const forbiddenMoves: Position[] = [];

  if (player !== 'black') {
    return forbiddenMoves;
  }

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (isEmptyPosition(board, row, col)) {
        const forbidden = checkForbiddenMove(board, row, col, player);
        if (forbidden) {
          forbiddenMoves.push(forbidden.position);
        }
      }
    }
  }

  return forbiddenMoves;
}

// 检查棋盘是否已满
export function isBoardFull(board: PieceType[][]): boolean {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]![col] === null) {
        return false;
      }
    }
  }
  return true;
}

// 获取所有形成活三的棋子位置
export function getThreePositions(board: PieceType[][], player: PlayerColor): Position[] {
  const positions: Position[] = [];
  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]?.[col] !== player) continue;

      // 检查每个方向是否形成活三
      for (const [dr, dc] of directions) {
        if (checkThreeInDirection(board, row, col, dr, dc, player)) {
          // 收集这个方向上的所有棋子位置
          const linePositions = getLinePositions(board, row, col, dr, dc, player, 3);
          positions.push(...linePositions);
        }
      }
    }
  }

  // 去重
  return removeDuplicates(positions);
}

// 获取所有形成活四或冲四的棋子位置
export function getFourPositions(board: PieceType[][], player: PlayerColor): Position[] {
  const positions: Position[] = [];
  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]?.[col] !== player) continue;

      // 检查每个方向是否形成四
      for (const [dr, dc] of directions) {
        if (checkFourInDirection(board, row, col, dr, dc, player)) {
          // 收集这个方向上的所有棋子位置
          const linePositions = getLinePositions(board, row, col, dr, dc, player, 4);
          positions.push(...linePositions);
        }
      }
    }
  }

  // 去重
  return removeDuplicates(positions);
}

// 获取某个方向上形成N连的棋子位置
function getLinePositions(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor,
  _targetCount: number
): Position[] {
  // 使用与 countWithOneGap 相同的逻辑收集位置
  let positions: Array<{row: number, col: number}> = [];
  let gapUsed = false;

  // 向正方向查找
  let i = 0;
  while (i <= 5) {
    const newRow = row + dr * i;
    const newCol = col + dc * i;
    if (!isValidPosition(newRow, newCol)) break;

    const cell = board[newRow]?.[newCol];
    if (cell === player) {
      positions.push({ row: newRow, col: newCol });
    } else if (cell === null && !gapUsed) {
      gapUsed = true;
    } else {
      break;
    }
    i++;
  }

  // 向反方向查找
  gapUsed = false;
  let j = 1;
  while (j <= 5) {
    const newRow = row - dr * j;
    const newCol = col - dc * j;
    if (!isValidPosition(newRow, newCol)) break;

    const cell = board[newRow]?.[newCol];
    if (cell === player) {
      positions.push({ row: newRow, col: newCol });
    } else if (cell === null && !gapUsed) {
      gapUsed = true;
    } else {
      break;
    }
    j++;
  }

  return positions.map(p => ({ row: p.row, col: p.col }));
}

// 去重
function removeDuplicates(positions: Position[]): Position[] {
  const seen = new Set<string>();
  const result: Position[] = [];

  for (const pos of positions) {
    const key = `${pos.row}-${pos.col}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(pos);
    }
  }

  return result;
}

// ==================== 局部检测函数（性能优化）====================

// 获取落子位置周围形成四的棋子位置（仅检测落子点相关的方向）
export function getFourPositionsAround(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): Position[] {
  const positions: Position[] = [];
  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (const [dr, dc] of directions) {
    if (checkFourInDirection(board, row, col, dr, dc, player)) {
      const linePositions = getLinePositions(board, row, col, dr, dc, player, 4);
      positions.push(...linePositions);
    }
  }

  return removeDuplicates(positions);
}

// 获取落子位置周围形成活三的棋子位置（仅检测落子点相关的方向）
export function getThreePositionsAround(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): Position[] {
  const positions: Position[] = [];
  const directions: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (const [dr, dc] of directions) {
    if (isLiveThreeInDirection(board, row, col, dr, dc, player)) {
      const linePositions = getLinePositions(board, row, col, dr, dc, player, 3);
      positions.push(...linePositions);
    }
  }

  return removeDuplicates(positions);
}
