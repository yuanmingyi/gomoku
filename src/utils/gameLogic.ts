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

// 检查特定方向是否形成活三
// 活三定义：两端都开放的三子模式，且再下一子能形成活四
function isLiveThreeInDirection(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): boolean {
  // 检查连续活三: ○●●●○
  if (checkContinuousLiveThree(board, row, col, dr, dc, player)) {
    return true;
  }

  // 检查跳活三: ○●●○●○ 或 ○●○●●○
  if (checkJumpLiveThree(board, row, col, dr, dc, player)) {
    return true;
  }

  return false;
}

// 检查连续活三 (○●●●○)
function checkContinuousLiveThree(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): boolean {
  // 正方向计数
  let forwardCount = 0;
  let i = 1;
  while (i < 5) {
    const newRow = row + dr * i;
    const newCol = col + dc * i;
    if (!isValidPosition(newRow, newCol)) break;
    if (board[newRow]?.[newCol] === player) {
      forwardCount++;
    } else if (board[newRow]?.[newCol] === null) {
      break;
    } else {
      return false; // 被对手阻挡
    }
    i++;
  }

  // 反方向计数
  let backwardCount = 0;
  let j = 1;
  while (j < 5) {
    const newRow = row - dr * j;
    const newCol = col - dc * j;
    if (!isValidPosition(newRow, newCol)) break;
    if (board[newRow]?.[newCol] === player) {
      backwardCount++;
    } else if (board[newRow]?.[newCol] === null) {
      break;
    } else {
      return false; // 被对手阻挡
    }
    j++;
  }

  const totalCount = forwardCount + backwardCount + 1;

  // 必须恰好3个棋子
  if (totalCount !== 3) {
    return false;
  }

  // 检查两端是否开放
  let openEnds = 0;

  // 检查正方向外端
  const afterForward = { row: row + dr * (forwardCount + 1), col: col + dc * (forwardCount + 1) };
  if (isValidPosition(afterForward.row, afterForward.col) && board[afterForward.row]?.[afterForward.col] === null) {
    openEnds++;
  }

  // 检查反方向外端
  const afterBackward = { row: row - dr * (backwardCount + 1), col: col - dc * (backwardCount + 1) };
  if (isValidPosition(afterBackward.row, afterBackward.col) && board[afterBackward.row]?.[afterBackward.col] === null) {
    openEnds++;
  }

  return openEnds === 2;
}

// 检查跳活三 (○●●○●○ 或 ○●○●●○)
function checkJumpLiveThree(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): boolean {
  // 获取这个方向上的线（最多9个位置，中心是当前落子位置）
  const line: Array<'piece' | 'empty' | 'blocked' | null> = [];

  // 从-4到+4构建线
  for (let i = -4; i <= 4; i++) {
    const newRow = row + dr * i;
    const newCol = col + dc * i;
    if (!isValidPosition(newRow, newCol)) {
      line.push(null); // 超出边界
      continue;
    }
    const cell = board[newRow]?.[newCol];
    if (cell === player) {
      line.push('piece');
    } else if (cell === null) {
      line.push('empty');
    } else {
      line.push('blocked');
    }
  }

  // 找到所有连续的piece（包括被empty隔开的）
  // 检查是否有3个piece，且pattern匹配跳三
  const pieceIndices = line
    .map((v, i) => v === 'piece' ? i : -1)
    .filter(i => i !== -1);

  if (pieceIndices.length !== 3) {
    return false;
  }

  // 检查pattern是否匹配跳三
  // pieceIndices[i] 是第i个piece在line中的索引
  // line数组索引0对应-4位置，索引4对应0位置（当前落子点）
  const firstIdx = pieceIndices[0]!;
  const lastIdx = pieceIndices[pieceIndices.length - 1]!;

  // 检查两端是否开放
  let openEnds = 0;

  // 检查第一piece之前是否为empty
  if (firstIdx > 0 && line[firstIdx - 1] === 'empty') {
    openEnds++;
  }

  // 检查最后piece之后是否为empty
  if (lastIdx < 8 && line[lastIdx + 1] === 'empty') {
    openEnds++;
  }

  if (openEnds !== 2) {
    return false;
  }

  // 检查pattern：必须是00-0或0-00（中间恰好一个空位）
  const gaps: number[] = [];
  for (let i = 0; i < pieceIndices.length - 1; i++) {
    gaps.push(pieceIndices[i + 1]! - pieceIndices[i]! - 1);
  }

  // 必须恰好有一个空位的gap
  const hasSingleGap = gaps.some(g => g === 1) && gaps.every(g => g <= 1);
  if (!hasSingleGap) {
    return false;
  }

  // 验证填补空位后能形成活四
  return canBecomeLiveFourInLine(board, row, col, dr, dc, player);
}

// 检查填补空位后能否在该方向形成活四
function canBecomeLiveFourInLine(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): boolean {
  // 找到该方向上的所有空位
  const emptyPositions: Array<{row: number, col: number}> = [];

  for (let i = -4; i <= 4; i++) {
    const newRow = row + dr * i;
    const newCol = col + dc * i;
    if (isValidPosition(newRow, newCol) && board[newRow]?.[newCol] === null) {
      emptyPositions.push({ row: newRow, col: newCol });
    }
  }

  // 对每个空位，模拟落子并检查是否能形成活四
  for (const empty of emptyPositions) {
    const newBoard = board.map(r => [...r]);
    const boardRow = newBoard[empty.row];
    if (boardRow) {
      boardRow[empty.col] = player;
    }

    // 检查该方向是否形成活四
    if (isLiveFourInDirection(newBoard, empty.row, empty.col, dr, dc, player)) {
      return true;
    }
  }

  return false;
}

// 检查落子后是否在指定方向形成活四
function isLiveFourInDirection(
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: PlayerColor
): boolean {
  let count = 1;
  let openEnds = 0;

  // 正方向
  let i = 1;
  while (i <= 5) {
    const newRow = row + dr * i;
    const newCol = col + dc * i;
    if (!isValidPosition(newRow, newCol)) break;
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
  while (j <= 5) {
    const newRow = row - dr * j;
    const newCol = col - dc * j;
    if (!isValidPosition(newRow, newCol)) break;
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

  // 活四：4个棋子且两端都开放
  return count === 4 && openEnds === 2;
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
