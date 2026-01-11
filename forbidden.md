# Gomoku Forbidden Move Rules (禁手规则)

## Overview

In Gomoku (Five-in-a-Row), **only black pieces** have forbidden move restrictions. When black plays a forbidden move, they **lose immediately** (white wins). White has no restrictions.

## Three Types of Forbidden Moves

### 1. Three-Three (三三)

A position is three-three forbidden when placing a black piece creates **two or more directions** with "live threes" simultaneously.

#### What is a Live Three? (活三)

A live three is **3 black pieces** with **both ends open** (empty spaces). There are two types:

**a) Consecutive Live Three (连续活三)**
```
Pattern: ○●●●○ (3 consecutive pieces, both ends open)
Visual:  empty, B, B, B, empty
```

**b) Jump Live Three (跳活三)**
```
Pattern: ○●●○●○ (jump pattern with one gap)
Visual:  empty, B, B, empty, B, empty

Pattern: ○●○●●○ (reverse jump pattern)
Visual:  empty, B, empty, B, B, empty
```

**Key Requirements:**
- Exactly 3 black pieces in the direction
- Both ends of the pattern must be empty (not blocked by white or board edge)
- For jump three: exactly one gap between pieces

#### Three-Three Example

```
Board position (9,3):

Horizontal: (9,2)=empty, (9,3)=B, (9,4)=empty, (9,5)=B, (9,6)=B, (9,7)=empty
           Pattern: empty, B, empty, B, B, empty → JUMP THREE ✅

Diagonal [1,1]: (8,2)=empty, (9,3)=B, (10,4)=B, (11,5)=B, (12,6)=empty
               Pattern: empty, B, B, B, empty → CONSECUTIVE THREE ✅

Result: 2 live threes = THREE-THREE forbidden!
```

### 2. Four-Four (四四)

A position is four-four forbidden when placing a black piece creates **two or more directions** with "fours" simultaneously.

#### What is a Four? (四)

A four is **4 black pieces** in a direction with **at least one end open**. It can be:

**a) Continuous Four (连四)**
```
Pattern: ○●●●●○ (4 consecutive, one end open)
Pattern: ○●●●●W (4 consecutive, blocked at one end)
```

**b) Jump Four (跳四)**
```
Pattern: ○●●○●○ (4 pieces with one gap)
Pattern: ○●○●●○ (4 pieces with one gap, different position)
```

**Key Requirements:**
- 4 black pieces total (consecutive or with exactly one gap)
- At least one end must be open (can form five-in-a-row)

#### Four-Four Example

```
Horizontal: 4 consecutive blacks, one end blocked
Vertical: 4 consecutive blacks with one gap, one end open

Result: 2 fours = FOUR-FOUR forbidden!
```

### 3. Overline (长连)

A position is overline forbidden when placing a black piece creates **6 or more consecutive pieces** in a direction.

```
Pattern: ●●●●●● (6 consecutive blacks)
Pattern: ●●●●●●● (7 consecutive blacks)
etc.
```

**Key Point:** Exactly 5 consecutive is a WIN (not forbidden). 6+ is forbidden.

## Forbidden Move Detection Algorithm

The detection process:

1. **Temporarily place** the black piece on the board
2. **Check all 4 directions**: horizontal, vertical, diagonal [1,1], diagonal [1,-1]
3. **Count patterns** in each direction:
   - For three-three: Count directions with live threes
   - For four-four: Count directions with fours
   - For overline: Check if any direction has 6+ consecutive
4. **Return result**:
   - If 2+ directions have live threes → THREE-THREE
   - If 2+ directions have fours → FOUR-FOUR
   - If any direction has 6+ consecutive → OVERLINE
   - If multiple conditions met, return first detected (priority: overline > four-four > three-three)

## Important Notes

### Only Black Has Forbidden Moves

- White pieces have **NO restrictions**
- White can play anywhere (including positions that would be three-three for black)
- White wins by forcing black to play a forbidden move

### Edge Cases

**Board Edge:**
- If a pattern reaches the board edge, that end is considered BLOCKED
- Edge-blocked patterns are NOT live threes

**Example:**
```
Row 0: B, B, B (at board edge)
This is NOT a live three (left edge blocked)
```

**White Blocking:**
- If white piece is adjacent to the pattern, that end is BLOCKED
- White-blocked patterns are NOT live threes

**Example:**
```
W, B, B, B, empty
This is NOT a live three (left side blocked by white)
```

### Live Three vs Four

| Pattern | Piece Count | Open Ends | Type |
|---------|-------------|-----------|------|
| Live three | 3 | 2 (both) | Can become four |
| Four | 4 | ≥1 (at least one) | Can become five |

A live three with both ends open is more dangerous than a four with one end blocked!

## Implementation in Code

The forbidden move detection is implemented in `src/utils/gameLogic.ts`:

```typescript
export function checkForbiddenMove(
  board: PieceType[][],
  row: number,
  col: number,
  player: PlayerColor
): ForbiddenMove | null
```

Returns:
- `null` if position is not forbidden
- `{ position: {row, col}, type: ForbiddenType }` if forbidden

## Testing

Test cases are in `src/utils/gameLogic.test.ts`:
- Three-three detection: edge placement, middle placement, jump patterns, diagonal combinations
- Four-four detection: edge placement, middle placement, jump patterns, diagonal combinations
- Overline detection: 6+ consecutive pieces

Run tests:
```bash
npm run test
```

## References

- [Renju Rules](https://en.wikipedia.org/wiki/Renju) - Traditional Gomoku with forbidden moves
- Game Logic: `src/utils/gameLogic.ts`
- Types: `src/types/game.ts`
