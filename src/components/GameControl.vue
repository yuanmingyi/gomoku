<template>
  <div class="game-control">
    <div class="control-panel">
      <div class="header">
        <h1 class="title">🎮 五子棋</h1>
        <p class="subtitle">Gomoku Game</p>
      </div>

      <!-- 游戏状态 -->
      <div v-if="!gameStarted" class="setup-section">
        <div class="setup-card">
          <h3 class="setup-title">🎯 选择你的棋子</h3>
          <div class="color-selector">
            <button
              class="color-btn black"
              :class="{ active: selectedColor === 'black' }"
              @click="selectColor('black')"
            >
              <div class="piece-preview black"></div>
              <span>黑棋 ⚫</span>
            </button>
            <button
              class="color-btn white"
              :class="{ active: selectedColor === 'white' }"
              @click="selectColor('white')"
            >
              <div class="piece-preview white"></div>
              <span>白棋 ⚪</span>
            </button>
          </div>
          <button class="start-btn" @click="startGame" :disabled="!selectedColor">
            🎮 开始游戏
          </button>
        </div>

        <div class="rules-card">
          <h3 class="rules-title">📜 游戏规则</h3>
          <ul class="rules-list">
            <li>🎯 率先连成五子者获胜</li>
            <li>⚫ 黑棋先行，有禁手规则</li>
            <li>🚫 黑棋禁手：三三、四四、长连</li>
            <li>⚪ 白棋无禁手限制</li>
          </ul>
        </div>
      </div>

      <!-- 游戏中状态 -->
      <div v-else class="game-status">
        <div class="status-card">
          <div class="current-turn">
            <h3 class="turn-title">当前回合</h3>
            <div class="turn-indicator" :class="currentPlayer">
              <div class="turn-piece" :class="currentPlayer"></div>
              <span class="turn-text">
                {{ currentPlayer === 'black' ? '黑棋' : '白棋' }}
                <span v-if="isAITurn" class="ai-badge">AI</span>
                <span v-else class="player-badge">你</span>
              </span>
            </div>
            <div v-if="isAIThinking" class="ai-thinking">
              🤔 AI思考中...
            </div>
          </div>

          <div v-if="gameOver" class="game-over">
            <div class="winner-display">
              <h2 class="winner-text">
                {{ winner === 'black' ? '🎉 黑棋获胜!' : '🎉 白棋获胜!' }}
              </h2>
            </div>
            <button class="restart-btn" @click="restartGame">
              🔄 再来一局
            </button>
          </div>

          <div v-if="forbiddenWarning" class="forbidden-warning">
            ⚠️ {{ forbiddenWarning }}
          </div>
        </div>

        <div class="actions-card">
          <button class="action-btn undo" @click="handleUndo" :disabled="!canUndo">
            ↩️ 悔棋
          </button>
          <button class="action-btn restart" @click="restartGame">
            🔄 重新开始
          </button>
          <button class="action-btn quit" @click="quitGame">
            🏠 返回主页
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { PlayerColor } from '../types/game';

const props = defineProps<{
  gameStarted: boolean;
  currentPlayer: PlayerColor;
  gameOver: boolean;
  winner: PlayerColor | null;
  playerColor: PlayerColor;
  isAITurn?: boolean;
  isAIThinking?: boolean;
  canUndo?: boolean;
}>();

const emit = defineEmits<{
  (e: 'selectColor', color: PlayerColor): void;
  (e: 'startGame'): void;
  (e: 'restartGame'): void;
  (e: 'quitGame'): void;
  (e: 'undoMove'): void;
}>();

const selectedColor = ref<PlayerColor | null>(null);

const forbiddenWarning = computed(() => {
  if (props.currentPlayer === 'black' && !props.gameOver) {
    return '注意：黑棋有禁手规则';
  }
  return '';
});

const selectColor = (color: PlayerColor) => {
  selectedColor.value = color;
  emit('selectColor', color);
};

const startGame = () => {
  if (selectedColor.value) {
    emit('startGame');
  }
};

const restartGame = () => {
  emit('restartGame');
};

const quitGame = () => {
  selectedColor.value = null;
  emit('quitGame');
};

const handleUndo = () => {
  emit('undoMove');
};
</script>

<style scoped>
.game-control {
  max-width: 500px;
  margin: 0 auto;
}

.control-panel {
  background: linear-gradient(135deg, #fff5e6 0%, #ffeaa7 100%);
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 10px 30px rgba(253, 203, 110, 0.3);
  min-height: 600px;
  display: flex;
  flex-direction: column;
}

.header {
  text-align: center;
  margin-bottom: 24px;
}

.title {
  font-size: 32px;
  font-weight: bold;
  background: linear-gradient(135deg, #e17055 0%, #d63031 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0 0 8px 0;
}

.subtitle {
  font-size: 14px;
  color: #b7791f;
  margin: 0;
}

.setup-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
  flex: 1;
}

.setup-card,
.rules-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 12px rgba(253, 203, 110, 0.2);
}

.setup-title,
.rules-title {
  font-size: 18px;
  font-weight: bold;
  color: #e17055;
  margin: 0 0 16px 0;
  text-align: center;
}

.color-selector {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.color-btn {
  flex: 1;
  padding: 16px;
  border: 3px solid #ffeaa7;
  border-radius: 12px;
  background: white;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
  font-size: 16px;
  font-weight: 600;
  color: #2d3436;
}

.color-btn:hover {
  border-color: #fdcb6e;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(253, 203, 110, 0.3);
}

.color-btn.active {
  border-color: #e17055;
  background: linear-gradient(135deg, #fff5e6 0%, #ffeaa7 100%);
}

.piece-preview {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.piece-preview.black {
  background: linear-gradient(135deg, #636e72 0%, #2d3436 100%);
}

.piece-preview.white {
  background: linear-gradient(135deg, #ffffff 0%, #dfe6e9 100%);
}

.start-btn {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #e17055 0%, #d63031 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
}

.start-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(225, 112, 85, 0.4);
}

.start-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.rules-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.rules-list li {
  padding: 8px 0;
  font-size: 14px;
  color: #636e72;
  line-height: 1.6;
}

.game-status {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex: 1;
}

.actions-card {
  margin-top: auto;
}

.status-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 12px rgba(253, 203, 110, 0.2);
}

.actions-card {
  margin-top: auto;
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 12px rgba(253, 203, 110, 0.2);
  display: flex;
  gap: 12px;
}

.turn-title {
  font-size: 16px;
  color: #636e72;
  margin: 0 0 12px 0;
  text-align: center;
}

.turn-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, #fff5e6 0%, #ffeaa7 100%);
}

.turn-piece {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.turn-piece.black {
  background: linear-gradient(135deg, #636e72 0%, #2d3436 100%);
}

.turn-piece.white {
  background: linear-gradient(135deg, #ffffff 0%, #dfe6e9 100%);
}

.turn-text {
  font-size: 20px;
  font-weight: bold;
  color: #2d3436;
  display: flex;
  align-items: center;
  gap: 8px;
}

.ai-badge,
.player-badge {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 600;
}

.ai-badge {
  background: linear-gradient(135deg, #6c5ce7 0%, #a29bfe 100%);
  color: white;
}

.player-badge {
  background: linear-gradient(135deg, #00b894 0%, #00cec9 100%);
  color: white;
}

.ai-thinking {
  margin-top: 12px;
  padding: 10px;
  background: linear-gradient(135deg, #a29bfe 0%, #6c5ce7 100%);
  border-radius: 8px;
  text-align: center;
  color: white;
  font-weight: 600;
  font-size: 14px;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}

.game-over {
  margin-top: 16px;
  text-align: center;
}

.winner-text {
  font-size: 24px;
  font-weight: bold;
  background: linear-gradient(135deg, #00b894 0%, #00cec9 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0 0 16px 0;
}

.restart-btn {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #00b894 0%, #00cec9 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
}

.restart-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 184, 148, 0.3);
}

.forbidden-warning {
  margin-top: 12px;
  padding: 12px;
  background: linear-gradient(135deg, #ffeaa7 0%, #fdcb6e 100%);
  border-radius: 8px;
  text-align: center;
  color: #d63031;
  font-weight: 600;
  font-size: 14px;
}

.action-btn {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn.undo {
  background: linear-gradient(135deg, #a29bfe 0%, #6c5ce7 100%);
  color: white;
}

.action-btn.undo:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(108, 92, 231, 0.3);
}

.action-btn.restart {
  background: linear-gradient(135deg, #74b9ff 0%, #0984e3 100%);
  color: white;
}

.action-btn.restart:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(9, 132, 227, 0.3);
}

.action-btn.quit {
  background: linear-gradient(135deg, #fab1a0 0%, #e17055 100%);
  color: white;
}

.action-btn.quit:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(225, 112, 85, 0.3);
}
</style>
