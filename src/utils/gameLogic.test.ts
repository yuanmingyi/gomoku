import { describe, it, expect } from 'vitest';
import { createInitialBoard, checkForbiddenMove } from './gameLogic';
import { ForbiddenType } from '../types/game';
import type { PieceType } from '../types/game';

// 辅助函数：安全地设置棋子
function setPiece(board: PieceType[][], row: number, col: number, color: 'black' | 'white'): void {
  if (board[row]) {
    board[row][col] = color;
  }
}

// 辅助函数：从简单字符串模式创建棋盘
// 格式：使用多行字符串，B=黑，W=白，.=空
function createBoardFromString(pattern: string): PieceType[][] {
  const board = createInitialBoard();
  const lines = pattern.trim().split('\n');

  for (let row = 0; row < lines.length; row++) {
    const line = lines[row]?.trim() ?? '';
    const boardRow = board[row];
    if (!boardRow) continue;
    for (let col = 0; col < line.length; col++) {
      const char = line[col];
      if (char === 'B') {
        boardRow[col] = 'black';
      } else if (char === 'W') {
        boardRow[col] = 'white';
      }
    }
  }

  return board;
}

describe('禁手检测 - 长连 (Overline)', () => {
  it('正向：应该检测到长连禁手（6连）', () => {
    const board = createInitialBoard();

    // 在水平方向形成5个黑子，再加1个形成6连
    setPiece(board, 0, 0, 'black');
    setPiece(board, 0, 1, 'black');
    setPiece(board, 0, 2, 'black');
    setPiece(board, 0, 3, 'black');
    setPiece(board, 0, 4, 'black');

    // 在(0,5)下子会形成6连
    const result = checkForbiddenMove(board, 0, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.OVERLINE);
  });

  it('正向：应该检测到长连禁手（7连及以上）', () => {
    const board = createInitialBoard();

    // 在水平方向形成6个黑子，再加1个形成7连
    setPiece(board, 0, 0, 'black');
    setPiece(board, 0, 1, 'black');
    setPiece(board, 0, 2, 'black');
    setPiece(board, 0, 3, 'black');
    setPiece(board, 0, 4, 'black');
    setPiece(board, 0, 5, 'black');

    // 在(0,6)下子会形成7连
    const result = checkForbiddenMove(board, 0, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.OVERLINE);
  });

  it('反向：5连不是长连禁手（正常获胜）', () => {
    const board = createBoardFromString(`
      ....BBBBB.....
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
    `);

    const result = checkForbiddenMove(board, 0, 6, 'black');
    expect(result).toBeNull();
  });

  it('反向：被对手阻挡的不是长连', () => {
    const board = createBoardFromString(`
      ....BBB.W.....
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
    `);

    const result = checkForbiddenMove(board, 0, 5, 'black');
    expect(result).toBeNull();
  });
});

describe('禁手检测 - 四四 (Four-Four)', () => {
  it('正向：应该检测到双四禁手（活四+活四）', () => {
    const board = createInitialBoard();

    // 水平方向：●●●○ (7,3)-(7,5)，在(7,6)下子形成●●●●○
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    // 垂直方向：●●●○ (4,6)-(6,6)，在(7,6)下子形成●●●●○
    setPiece(board, 4, 6, 'black');
    setPiece(board, 5, 6, 'black');
    setPiece(board, 6, 6, 'black');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到双四禁手（不同位置）', () => {
    const board = createInitialBoard();

    // 水平方向：●●● (5,2)-(5,4)，在(5,5)下子形成●●●●
    setPiece(board, 5, 2, 'black');
    setPiece(board, 5, 3, 'black');
    setPiece(board, 5, 4, 'black');

    // 垂直方向：●●● (2,5)-(4,5)，在(5,5)下子形成●●●●
    setPiece(board, 2, 5, 'black');
    setPiece(board, 3, 5, 'black');
    setPiece(board, 4, 5, 'black');

    const result = checkForbiddenMove(board, 5, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到双四禁手（一端被阻挡）', () => {
    const board = createInitialBoard();

    // 水平方向：●●●○ (6,3)-(6,5)，左端被白子阻挡，在(6,6)下子
    setPiece(board, 6, 2, 'white');  // 左端阻挡
    setPiece(board, 6, 3, 'black');
    setPiece(board, 6, 4, 'black');
    setPiece(board, 6, 5, 'black');

    // 垂直方向：●●●○ (3,6)-(5,6)，在(6,6)下子形成●●●●○
    setPiece(board, 3, 6, 'black');
    setPiece(board, 4, 6, 'black');
    setPiece(board, 5, 6, 'black');

    const result = checkForbiddenMove(board, 6, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('反向：单个四不是四四禁手', () => {
    const board = createInitialBoard();

    // 水平方向：●●●○
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).toBeNull();
  });

  it('反向：四和三的组合不是四四禁手', () => {
    const board = createInitialBoard();

    // 水平方向：●●●○ (冲四)
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    // 垂直方向：●●○○ (活三)
    setPiece(board, 4, 7, 'black');
    setPiece(board, 5, 7, 'black');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).toBeNull();
  });

  it('正向：应该检测到四四禁手（中间位置落子）', () => {
    const board = createInitialBoard();

    // 水平方向：●●○● (7,3), (7,4), (7,6)，在(7,5)下子形成●●●●
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 6, 'black');

    // 垂直方向：●●○● (5,5), (6,5), (8,5)，在(7,5)下子形成●●●●
    setPiece(board, 5, 5, 'black');
    setPiece(board, 6, 5, 'black');
    setPiece(board, 8, 5, 'black');

    const result = checkForbiddenMove(board, 7, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到四四禁手（不同中间位置）', () => {
    const board = createInitialBoard();

    // 水平方向：●●○● (5,4), (5,5), (5,7)，在(5,6)下子形成●●●●
    setPiece(board, 5, 4, 'black');
    setPiece(board, 5, 5, 'black');
    setPiece(board, 5, 7, 'black');

    // 垂直方向：●●○● (3,6), (4,6), (6,6)，在(5,6)下子形成●●●●
    setPiece(board, 3, 6, 'black');
    setPiece(board, 4, 6, 'black');
    setPiece(board, 6, 6, 'black');

    const result = checkForbiddenMove(board, 5, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到四四禁手（一边中间一边边缘落子）', () => {
    const board = createInitialBoard();

    // 水平方向：●●○● (7,3), (7,4), (7,6)，在(7,5)下子形成●●●●（中间）
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 6, 'black');

    // 垂直方向：●●● (4,5), (5,5), (6,5)，在(7,5)下子形成●●●●○（边缘）
    setPiece(board, 4, 5, 'black');
    setPiece(board, 5, 5, 'black');
    setPiece(board, 6, 5, 'black');

    const result = checkForbiddenMove(board, 7, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到四四禁手（一边边缘一边中间落子）', () => {
    const board = createInitialBoard();

    // 水平方向：●●● (6,3), (6,4), (6,5)，在(6,6)下子形成●●●●○（边缘）
    setPiece(board, 6, 3, 'black');
    setPiece(board, 6, 4, 'black');
    setPiece(board, 6, 5, 'black');

    // 垂直方向：●●○● (4,6), (5,6), (7,6)，在(6,6)下子形成●●●●（中间）
    setPiece(board, 4, 6, 'black');
    setPiece(board, 5, 6, 'black');
    setPiece(board, 7, 6, 'black');

    const result = checkForbiddenMove(board, 6, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到四四禁手（跳四模式中间落子）', () => {
    const board = createInitialBoard();

    // 水平方向：●● . ●● (7,2), (7,3), (7,6)，在(7,5)下子形成跳四
    setPiece(board, 7, 2, 'black');
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 6, 'black');

    // 垂直方向：●● . ●● (4,5), (5,5), (8,5)，在(7,5)下子形成跳四
    setPiece(board, 4, 5, 'black');
    setPiece(board, 5, 5, 'black');
    setPiece(board, 8, 5, 'black');

    const result = checkForbiddenMove(board, 7, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到四四禁手（另一个跳四模式）', () => {
    const board = createInitialBoard();

    // 水平方向：●● . ●● (6,2), (6,3), (6,6)，在(6,5)下子形成跳四
    setPiece(board, 6, 2, 'black');
    setPiece(board, 6, 3, 'black');
    setPiece(board, 6, 6, 'black');

    // 垂直方向：●● . ●● (3,5), (4,5), (7,5)，在(6,5)下子形成跳四
    setPiece(board, 3, 5, 'black');
    setPiece(board, 4, 5, 'black');
    setPiece(board, 7, 5, 'black');

    const result = checkForbiddenMove(board, 6, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到四四禁手（水平+对角线方向）', () => {
    const board = createInitialBoard();

    // 水平方向：●●● (7,3), (7,4), (7,5)，在(7,6)下子形成●●●●
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    // 对角线方向 [1,1]：(4,3), (5,4), (6,5)，在(7,6)下子形成●●●●
    setPiece(board, 4, 3, 'black');
    setPiece(board, 5, 4, 'black');
    setPiece(board, 6, 5, 'black');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到四四禁手（垂直+反对角线方向）', () => {
    const board = createInitialBoard();

    // 垂直方向：●●● (4,7), (5,7), (6,7)，在(7,7)下子形成●●●●
    setPiece(board, 4, 7, 'black');
    setPiece(board, 5, 7, 'black');
    setPiece(board, 6, 7, 'black');

    // 反对角线方向 [1,-1]：(4,10), (5,9), (6,8)，在(7,7)下子形成●●●●
    setPiece(board, 4, 10, 'black');
    setPiece(board, 5, 9, 'black');
    setPiece(board, 6, 8, 'black');

    const result = checkForbiddenMove(board, 7, 7, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到四四禁手（对角线+反对角线方向）', () => {
    const board = createInitialBoard();

    // 对角线方向 [1,1]：(4,4), (5,5), (6,6)，在(7,7)下子形成●●●●
    setPiece(board, 4, 4, 'black');
    setPiece(board, 5, 5, 'black');
    setPiece(board, 6, 6, 'black');

    // 反对角线方向 [1,-1]：(4,10), (5,9), (6,8)，在(7,7)下子形成●●●●
    setPiece(board, 4, 10, 'black');
    setPiece(board, 5, 9, 'black');
    setPiece(board, 6, 8, 'black');

    const result = checkForbiddenMove(board, 7, 7, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });

  it('正向：应该检测到四四禁手（对角线+反对角线方向-另一位置）', () => {
    const board = createInitialBoard();

    // 对角线方向 [1,1]：(3,3), (4,4), (5,5)，在(6,6)下子形成●●●●
    setPiece(board, 3, 3, 'black');
    setPiece(board, 4, 4, 'black');
    setPiece(board, 5, 5, 'black');

    // 反对角线方向 [1,-1]：(3,9), (4,8), (5,7)，在(6,6)下子形成●●●●
    setPiece(board, 3, 9, 'black');
    setPiece(board, 4, 8, 'black');
    setPiece(board, 5, 7, 'black');

    const result = checkForbiddenMove(board, 6, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.FOUR_FOUR);
  });
});

describe('禁手检测 - 三三 (Three-Three)', () => {
  it('正向：应该检测到双连续活三禁手', () => {
    const board = createInitialBoard();

    // 水平方向：○●●○ (7,4)-(7,5)，在(7,6)下子形成○●●●○
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    // 垂直方向：○●●○ (5,6)-(6,6)，在(7,6)下子形成○●●●○
    setPiece(board, 5, 6, 'black');
    setPiece(board, 6, 6, 'black');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到连续活三和跳活三的组合禁手', () => {
    const board = createInitialBoard();

    // 水平方向：连续活三 ○●●○ (6,4)-(6,5)，在(6,6)下子形成○●●●○
    setPiece(board, 6, 4, 'black');
    setPiece(board, 6, 5, 'black');

    // 垂直方向：跳活三 ○●○●○ (3,6)-(5,6)，在(6,6)下子形成○●○●●○
    setPiece(board, 3, 6, 'black');
    setPiece(board, 5, 6, 'black');

    const result = checkForbiddenMove(board, 6, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到不同位置的双连续活三禁手', () => {
    const board = createInitialBoard();

    // 水平方向：○●●○ (7,5)-(7,6)，在(7,7)下子形成○●●●○
    setPiece(board, 7, 5, 'black');
    setPiece(board, 7, 6, 'black');

    // 垂直方向：○●●○ (5,7)-(6,7)，在(7,7)下子形成○●●●○
    setPiece(board, 5, 7, 'black');
    setPiece(board, 6, 7, 'black');

    const result = checkForbiddenMove(board, 7, 7, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('反向：单个活三不是三三禁手', () => {
    const board = createInitialBoard();

    // 水平方向：○●●●○
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).toBeNull();
  });

  it('反向：眠三+活三不是三三禁手', () => {
    const board = createInitialBoard();

    // 水平方向：活三 ○●●●○
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    // 垂直方向：眠三 ●●●○W (被白子堵住一端)
    setPiece(board, 4, 7, 'black');
    setPiece(board, 5, 7, 'black');
    setPiece(board, 6, 7, 'black');
    setPiece(board, 8, 7, 'white');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).toBeNull();
  });

  it('反向：两端不开放的三三不是禁手', () => {
    const board = createInitialBoard();

    // 水平方向：W●●●● (被白子堵住)
    setPiece(board, 7, 2, 'white');
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    // 垂直方向：●●●○
    setPiece(board, 4, 7, 'black');
    setPiece(board, 5, 7, 'black');
    setPiece(board, 6, 7, 'black');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).toBeNull();
  });

  it('正向：应该检测到三三禁手（中间位置落子）', () => {
    const board = createInitialBoard();

    // 水平方向：○●○● (6,4)和(6,6)，在(6,5)下子形成●●●
    setPiece(board, 6, 4, 'black');
    setPiece(board, 6, 6, 'black');

    // 垂直方向：○●○● (4,5)和(7,5)，在(6,5)下子形成跳三
    setPiece(board, 4, 5, 'black');
    setPiece(board, 7, 5, 'black');

    const result = checkForbiddenMove(board, 6, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到三三禁手（两个方向都在中间落子）', () => {
    const board = createInitialBoard();

    // 水平方向：○●○● (7,4)和(7,6)，在(7,5)下子形成●●●
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 6, 'black');

    // 垂直方向：○●○● (6,5)和(8,5)，在(7,5)下子形成●●●
    setPiece(board, 6, 5, 'black');
    setPiece(board, 8, 5, 'black');

    const result = checkForbiddenMove(board, 7, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到三三禁手（一边中间一边边缘落子）', () => {
    const board = createInitialBoard();

    // 水平方向：○●○● (6,4)和(6,6)，在(6,5)下子形成●●●（中间）
    setPiece(board, 6, 4, 'black');
    setPiece(board, 6, 6, 'black');

    // 垂直方向：●●○ (3,5)和(4,5)，在(6,5)下子形成●●●○（边缘）
    setPiece(board, 3, 5, 'black');
    setPiece(board, 4, 5, 'black');

    const result = checkForbiddenMove(board, 6, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到三三禁手（一边边缘一边中间落子）', () => {
    const board = createInitialBoard();

    // 水平方向：○●● (7,4)和(7,5)，在(7,6)下子形成○●●●（边缘）
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    // 垂直方向：○●○● (6,6)和(8,6)，在(7,6)下子形成●●●（中间）
    setPiece(board, 6, 6, 'black');
    setPiece(board, 8, 6, 'black');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到三三禁手（跳三模式中间落子）', () => {
    const board = createInitialBoard();

    // 水平方向：○● . ● . ○ (6,4)和(6,7)，在(6,5)下子形成跳三
    setPiece(board, 6, 4, 'black');
    setPiece(board, 6, 7, 'black');

    // 垂直方向：● . ●● (4,5)和(7,5)，在(6,5)下子形成跳三
    setPiece(board, 4, 5, 'black');
    setPiece(board, 7, 5, 'black');

    const result = checkForbiddenMove(board, 6, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到三三禁手（另一个跳三模式）', () => {
    const board = createInitialBoard();

    // 水平方向：● . ●● (7,3)和(7,6)，在(7,5)下子形成跳三
    setPiece(board, 7, 3, 'black');
    setPiece(board, 7, 6, 'black');

    // 垂直方向：● . ●● (5,5)和(8,5)，在(7,5)下子形成跳三
    setPiece(board, 5, 5, 'black');
    setPiece(board, 8, 5, 'black');

    const result = checkForbiddenMove(board, 7, 5, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到三三禁手（水平+对角线方向）', () => {
    const board = createInitialBoard();

    // 水平方向：○●●○ (7,4)和(7,5)，在(7,6)下子形成○●●●○
    setPiece(board, 7, 4, 'black');
    setPiece(board, 7, 5, 'black');

    // 对角线方向 [1,1]：(5,4)和(6,5)，在(7,6)下子形成○●●●○
    setPiece(board, 5, 4, 'black');
    setPiece(board, 6, 5, 'black');

    const result = checkForbiddenMove(board, 7, 6, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到三三禁手（垂直+对角线方向）', () => {
    const board = createInitialBoard();

    // 垂直方向：○●●○ (4,7)和(5,7)，在(6,7)下子形成○●●●○
    setPiece(board, 4, 7, 'black');
    setPiece(board, 5, 7, 'black');

    // 对角线方向 [1,1]：(4,5)和(5,6)，在(6,7)下子形成○●●●○
    setPiece(board, 4, 5, 'black');
    setPiece(board, 5, 6, 'black');

    const result = checkForbiddenMove(board, 6, 7, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到三三禁手（水平+反对角线方向）', () => {
    const board = createInitialBoard();

    // 水平方向：○●●○ (5,5)和(5,6)，在(5,7)下子形成○●●●○
    setPiece(board, 5, 5, 'black');
    setPiece(board, 5, 6, 'black');

    // 反对角线方向 [1,-1]：(3,9)和(4,8)，在(5,7)下子形成○●●●○
    setPiece(board, 3, 9, 'black');
    setPiece(board, 4, 8, 'black');

    const result = checkForbiddenMove(board, 5, 7, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });

  it('正向：应该检测到三三禁手（对角线+反对角线方向）', () => {
    const board = createInitialBoard();

    // 对角线方向 [1,1]：(5,5)和(6,6)，在(7,7)下子形成○●●●○
    setPiece(board, 5, 5, 'black');
    setPiece(board, 6, 6, 'black');

    // 反对角线方向 [1,-1]：(5,9)和(6,8)，在(7,7)下子形成○●●●○
    setPiece(board, 5, 9, 'black');
    setPiece(board, 6, 8, 'black');

    const result = checkForbiddenMove(board, 7, 7, 'black');
    expect(result).not.toBeNull();
    expect(result?.type).toBe(ForbiddenType.THREE_THREE);
  });
});

describe('禁手检测 - 白棋无禁手', () => {
  it('白棋下长连不应该被判禁手', () => {
    const board = createInitialBoard();

    // 白棋形成6连
    setPiece(board, 0, 0, 'white');
    setPiece(board, 0, 1, 'white');
    setPiece(board, 0, 2, 'white');
    setPiece(board, 0, 3, 'white');
    setPiece(board, 0, 4, 'white');

    const result = checkForbiddenMove(board, 0, 5, 'white');
    expect(result).toBeNull();
  });

  it('白棋形成双三不应该被判禁手', () => {
    const board = createInitialBoard();

    // 白棋两个方向的活三
    setPiece(board, 7, 3, 'white');
    setPiece(board, 7, 4, 'white');
    setPiece(board, 7, 5, 'white');

    setPiece(board, 4, 7, 'white');
    setPiece(board, 5, 7, 'white');
    setPiece(board, 6, 7, 'white');

    const result = checkForbiddenMove(board, 7, 6, 'white');
    expect(result).toBeNull();
  });

  it('白棋形成双四不应该被判禁手', () => {
    const board = createInitialBoard();

    // 白棋两个方向的四
    setPiece(board, 7, 0, 'white');
    setPiece(board, 7, 1, 'white');
    setPiece(board, 7, 2, 'white');
    setPiece(board, 7, 4, 'white');
    setPiece(board, 7, 5, 'white');

    setPiece(board, 0, 7, 'white');
    setPiece(board, 1, 7, 'white');
    setPiece(board, 2, 7, 'white');
    setPiece(board, 4, 7, 'white');
    setPiece(board, 5, 7, 'white');

    const result = checkForbiddenMove(board, 7, 3, 'white');
    expect(result).toBeNull();
  });
});

describe('禁手检测 - 边界情况', () => {
  it('棋盘边缘的落子检测', () => {
    const board = createInitialBoard();

    setPiece(board, 0, 0, 'black');
    setPiece(board, 0, 1, 'black');
    setPiece(board, 0, 2, 'black');

    const result = checkForbiddenMove(board, 0, 3, 'black');
    expect(result).toBeNull();
  });

  it('棋盘角落的落子检测', () => {
    const board = createInitialBoard();

    setPiece(board, 0, 0, 'black');
    setPiece(board, 0, 1, 'black');
    setPiece(board, 1, 0, 'black');

    const result = checkForbiddenMove(board, 0, 2, 'black');
    expect(result).toBeNull();
  });

  it('空棋盘的第一个落子', () => {
    const board = createInitialBoard();

    const result = checkForbiddenMove(board, 7, 7, 'black');
    expect(result).toBeNull();
  });
});
