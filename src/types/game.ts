export type PieceType = 'black' | 'white' | null;
export type PlayerColor = 'black' | 'white';

export interface Position {
  row: number;
  col: number;
}

export interface GameState {
  board: PieceType[][];
  currentPlayer: PlayerColor;
  playerColor: PlayerColor;
  gameOver: boolean;
  winner: PlayerColor | null;
  lastMove: Position | null;
  forbiddenMoves: Position[];
}

export const ForbiddenType = {
  THREE_THREE: '三三',
  FOUR_FOUR: '四四',
  OVERLINE: '长连'
} as const;

export type ForbiddenType = typeof ForbiddenType[keyof typeof ForbiddenType];

export interface ForbiddenMove {
  position: Position;
  type: ForbiddenType;
}
