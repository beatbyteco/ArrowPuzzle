import { GameConfig } from '../config/GameConfig.js';
import { saveInstance } from './SaveManager.js';
import { audioInstance } from './AudioManager.js';
import { adInstance } from './AdManager.js';
import { sdkInstance } from '../sdk/PokiSDK.js';
import { GridSystem } from '../systems/GridSystem.js';
import { LevelGenerator } from '../systems/LevelGenerator.js';
import { InputSystem } from '../systems/InputSystem.js';
import { AnimationSystem } from '../systems/AnimationSystem.js';
import { Screens } from '../ui/Screens.js';

export class GameManager {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.saveManager = saveInstance;
    
    // Core game state
    this.state = 'loader'; // 'loader', 'menu', 'playing', 'win', 'gameover'
    this.hearts = 3;
    this.currentLevelCoins = 0;
    this.activeSnakes = [];
    this.selectedSnake = null;
    
    // Hint highlight tracker
    this.hintSnakeId = null;
    this.hintTimer = 0;

    // Initialize systems
    this.gridSystem = new GridSystem(this.canvas);
    this.levelGenerator = new LevelGenerator();
    this.animationSystem = new AnimationSystem(this.canvas);
    this.screens = new Screens(document.getElementById('ui-container'), this);
    this.inputSystem = new InputSystem(this.canvas, this.gridSystem, (gridPos) => this.handleGridClick(gridPos));
    
    this.setupResize();
    this.startLoop();
  }

  // Auto-resize canvas to match layout
  setupResize() {
    const resizeCanvas = () => {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      // Adjust canvas resolution for crisp scaling on high DPI screens
      const dpi = window.devicePixelRatio || 1;
      this.canvas.width = rect.width * dpi;
      this.canvas.height = rect.height * dpi;
      
      this.gridSystem.resize(this.gridSystem.gridWidth, this.gridSystem.gridHeight);
    };

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    
    // Trigger double resize to settle canvas layout offsets correctly
    setTimeout(resizeCanvas, 100);
  }

  // Bootstraps Yandex SDK & Loads Player Save Data
  async boot() {
    this.screens.showScreen('loader');
    
    // 1. Init SDK
    document.getElementById('loader-status').textContent = 'Initializing Poki SDK...';
    await this.saveManager.load();
    
    // 2. Load Save File & initialize Audio Context
    document.getElementById('loader-status').textContent = 'Loading Progress...';
    
    // Trigger audio initialization on first window interaction
    const initAudioContext = () => {
      audioInstance.init();
      window.removeEventListener('click', initAudioContext);
      window.removeEventListener('touchstart', initAudioContext);
    };
    window.addEventListener('click', initAudioContext);
    window.addEventListener('touchstart', initAudioContext);

    // 3. Load Main Menu Screen
    this.state = 'menu';
    this.screens.showScreen('menu');
  }

  // Start the level gameplay
  startGame() {
    audioInstance.init();
    audioInstance.resume();
    
    const save = this.saveManager.state;
    this.loadLevel(save.level);
  }

  // Clear states and load specific level
  loadLevel(levelNumber) {
    this.hearts = 3;
    this.selectedSnake = null;
    this.hintSnakeId = null;
    this.hintTimer = 0;
    
    // 1. Generate Solvable Board
    const board = this.levelGenerator.generate(levelNumber);
    this.gridSystem.resize(board.width, board.height);
    this.activeSnakes = board.snakes;
    
    // 2. Calculate Level Coin Rewards
    this.currentLevelCoins = 10 + Math.floor(levelNumber * 1.5);
    
    // 3. Update State
    this.state = 'playing';
    this.screens.showScreen('gameplay');
    this.screens.updateHUD();
    
    sdkInstance.gameplayStart(); // Mark gameplay start for Poki
    console.log(`Level ${levelNumber} loaded. Snakes: ${this.activeSnakes.length}`);
  }

  // Handle click on grid coordinates
  handleGridClick(gridPos) {
    if (this.state !== 'playing' || this.selectedSnake) return;
    
    // 1. Find clicked snake
    const clicked = this.inputSystem.findClickedSnake(gridPos, this.activeSnakes);
    if (!clicked) return;

    // Remove any active hint highlight upon manual action
    this.hintSnakeId = null;

    // 2. Pre-calculate collision path
    let firstCollisionIdx = -1;
    const length = clicked.length;
    
    // Exit path cells start from index (length + 1) to end of trajectory
    for (let i = length + 1; i < clicked.trajectory.length; i++) {
      const cell = clicked.trajectory[i];
      
      // Check if this cell overlaps with any OTHER active snake
      const hitsOther = this.activeSnakes.some(other => {
        if (other.id === clicked.id) return false;
        return other.points.some(pt => pt.x === cell.x && pt.y === cell.y);
      });

      if (hitsOther) {
        firstCollisionIdx = i;
        break;
      }
    }

    // 3. Set slide animation config
    if (firstCollisionIdx !== -1) {
      clicked.hasCollision = true;
      clicked.collisionLimit = firstCollisionIdx - length;
    } else {
      clicked.hasCollision = false;
    }

    clicked.animOffset = 0;
    clicked.state = 'sliding';
    this.selectedSnake = clicked;
    
    audioInstance.playSlide();
  }

  // Callback when a snake exits screen completely
  onSnakeCleared(snake) {
    this.selectedSnake = null;
    
    // Remove from active rendering list
    this.activeSnakes = this.activeSnakes.filter(s => s.id !== snake.id);
    this.screens.updateHUD();

    // Check if level clear
    if (this.activeSnakes.length === 0) {
      this.handleLevelWin();
    }
  }

  // Callback when a snake collides during slide
  onSnakeCollision(snake) {
    this.hearts--;
    this.screens.updateHUD();
    
    // Check if game over
    if (this.hearts <= 0) {
      // Wait for recoil to finish before showing Game Over popup
      // Handled in main loop after recoil completes
    }
  }

  // Triggers level victory
  handleLevelWin() {
    this.state = 'win';
    audioInstance.playWin();
    this.animationSystem.spawnConfetti();
    
    // Check achievements
    const save = this.saveManager.state;
    this.checkAchievement('first_win');
    if (save.level >= 10) this.checkAchievement('level_10');
    if (save.level >= 30) this.checkAchievement('level_30');
    if (this.hearts === 3) this.checkAchievement('perfect_win');

    // Update screen
    this.screens.showScreen('win');
    sdkInstance.gameplayStop(); // Mark gameplay stop for Poki
  }

  // Proceed to next level
  loadNextLevel() {
    // Save normal coins
    this.saveManager.addCoins(this.currentLevelCoins);
    
    const nextLevel = this.saveManager.state.level + 1;
    this.saveManager.setLevel(nextLevel);
    
    // Show interstitial ad every 2 levels completed
    if (nextLevel % 2 === 0) {
      adInstance.showInterstitial(() => {
        this.loadLevel(nextLevel);
      });
    } else {
      this.loadLevel(nextLevel);
    }
  }

  // Double rewards video ad integration
  claimDoubleCoins() {
    adInstance.showRewarded(
      () => {
        // Double reward coins
        this.saveManager.addCoins(this.currentLevelCoins * 2);
        this.checkAchievement('ad_watcher');
      },
      (wasRewarded) => {
        // Backup save coins if skipped
        if (!wasRewarded) {
          this.saveManager.addCoins(this.currentLevelCoins);
        }
        // Load next level
        const nextLevel = this.saveManager.state.level + 1;
        this.saveManager.setLevel(nextLevel);
        this.loadLevel(nextLevel);
      }
    );
  }

  // Revive player from Game Over screen
  revivePlayer() {
    adInstance.showRewarded(
      () => {
        this.hearts = 3;
        this.selectedSnake = null;
        this.state = 'playing';
        this.screens.showScreen('gameplay');
        this.screens.updateHUD();
        this.checkAchievement('ad_watcher');
        sdkInstance.gameplayStart(); // Resume gameplay on revive
      },
      () => {
        // If canceled, do nothing (keep on game over screen)
      }
    );
  }

  // Restart level
  restartCurrentLevel() {
    this.loadLevel(this.saveManager.state.level);
  }

  // Auto solver search (Hint helper)
  requestHint() {
    if (this.state !== 'playing' || this.selectedSnake) return;

    // Find any snake with a clear exit path
    let clearSnake = null;

    for (const snake of this.activeSnakes) {
      let clear = true;
      const length = snake.length;

      // Scan exit cells
      for (let i = length + 1; i < snake.trajectory.length; i++) {
        const cell = snake.trajectory[i];
        const hitsOther = this.activeSnakes.some(other => {
          if (other.id === snake.id) return false;
          return other.points.some(pt => pt.x === cell.x && pt.y === cell.y);
        });

        if (hitsOther) {
          clear = false;
          break;
        }
      }

      if (clear) {
        clearSnake = snake;
        break;
      }
    }

    if (clearSnake) {
      this.hintSnakeId = clearSnake.id;
      this.hintTimer = 120; // Highlight for 2 seconds (120 frames)
      console.log(`Hint active for snake: ${clearSnake.id}`);
    } else {
      console.warn("No clear moves found. Solvable generator error or deadlocked state.");
    }
  }

  // Handle skin selections
  handleSkinClick(skin) {
    const save = this.saveManager.state;
    const isUnlocked = save.unlockedSkins.includes(skin.id);
    const isSelected = save.currentSkin === skin.id;
    
    if (isSelected) return;
    
    if (isUnlocked) {
      this.saveManager.setSkin(skin.id);
      this.screens.renderShop();
    } else {
      // Attempt purchase
      if (save.coins >= skin.price) {
        this.saveManager.addCoins(-skin.price);
        this.saveManager.unlockSkin(skin.id);
        this.saveManager.setSkin(skin.id);
        this.checkAchievement('first_skin');
        this.screens.renderShop();
      } else {
        this.screens.showToast("Not enough coins!");
      }
    }
  }

  // Handles daily rewards calendar claiming
  claimDailyReward() {
    const save = this.saveManager.state;
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    
    const lastClaim = save.lastDailyClaim;
    const isClaimable = now >= lastClaim + oneDayMs || lastClaim === 0;
    
    if (!isClaimable) return;

    let currentDayIndex = save.dailyStreak;
    // Reset streak if missed
    if (lastClaim > 0 && now - lastClaim > oneDayMs * 2) {
      currentDayIndex = 0;
    }
    
    if (currentDayIndex >= 7) {
      currentDayIndex = 0;
    }

    const reward = GameConfig.dailyRewards[currentDayIndex];
    this.saveManager.addCoins(reward.reward);
    this.saveManager.setDailyClaim(now, currentDayIndex + 1);
    
    this.screens.showToast(`Claimed Day ${reward.day} reward: +🪙${reward.reward} coins!`);
    
    this.screens.renderDailyCalendar();
    this.screens.updateHUD();
  }

  // Achievement unlock trigger
  checkAchievement(achId) {
    const unlocked = this.saveManager.unlockAchievement(achId);
    if (unlocked) {
      const ach = GameConfig.achievements.find(a => a.id === achId);
      this.saveManager.addCoins(ach.reward);
      
      // Push subtle notification overlay visually in Canvas or DOM
      this.screens.showToast(`🏆 Achievement Unlocked: ${ach.title}\n${ach.desc}\n+🪙${ach.reward} coins!`);
    }
  }

  exitToMenu() {
    this.state = 'menu';
    this.screens.showScreen('menu');
    sdkInstance.gameplayStop(); // Mark gameplay stop for Poki
  }

  // Core RequestAnimationFrame Loop (60 FPS rendering & logic)
  startLoop() {
    const tick = () => {
      this.update();
      this.draw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  update() {
    if (this.state === 'playing') {
      // 1. Process active animations
      this.animationSystem.updateSnakes(
        this.activeSnakes,
        this.gridSystem,
        (snake) => this.onSnakeCollision(snake),
        (snake) => this.onSnakeCleared(snake)
      );

      // Check if selected snake has returned to idle after recoil
      if (this.selectedSnake && this.selectedSnake.state === 'idle') {
        if (this.hearts <= 0) {
          this.selectedSnake = null;
          this.state = 'gameover';
          this.screens.showScreen('gameover');
          audioInstance.playLose();
          sdkInstance.gameplayStop(); // Mark gameplay stop on loss
        } else {
          this.selectedSnake = null; // Reset selected snake so user can click again!
        }
      }

      // 2. Decrement hint timers
      if (this.hintTimer > 0) {
        this.hintTimer--;
        if (this.hintTimer <= 0) {
          this.hintSnakeId = null;
        }
      }
    }
    
    // Particle updates run globally for smooth transitions
    this.animationSystem.updateParticles();
  }

  draw() {
    const isDarkMode = document.body.classList.contains('dark-mode');
    
    // Clear the entire physical canvas space to avoid rendering trails
    this.gridSystem.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Calculate screen shake offsets
    const shake = this.animationSystem.updateShake();
    
    this.gridSystem.ctx.save();
    const dpi = window.devicePixelRatio || 1;
    this.gridSystem.ctx.scale(dpi, dpi);
    this.gridSystem.ctx.translate(shake.x, shake.y);

    if (this.state === 'playing' || this.state === 'win' || this.state === 'gameover') {
      // 1. Render board grid dots
      this.gridSystem.drawGrid(isDarkMode);

      // 2. Draw static snakes (reverse order to resolve overlapping overlays)
      const currentSkinId = this.saveManager.state.currentSkin;
      const skinColors = GameConfig.skins.find(s => s.id === currentSkinId).colors;
      
      this.activeSnakes.forEach(snake => {
        // Apply special flash highlight if hint is active
        const isHintHighlighted = this.hintSnakeId === snake.id && Math.floor(Date.now() / 150) % 2 === 0;
        const colors = isHintHighlighted ? ['#fbbf24', '#f59e0b'] : skinColors;
        
        this.gridSystem.drawSnake(snake, isDarkMode, colors);
      });
    } else if (this.state === 'menu') {
      // Draw grid in menu for visual depth
      this.gridSystem.drawGrid(isDarkMode);
    }

    // 3. Render sparks & win confetti
    this.animationSystem.drawParticles();
    
    this.gridSystem.ctx.restore();
  }
}
export default GameManager;
