import { GameConfig } from '../config/GameConfig.js';
import { audioInstance } from '../managers/AudioManager.js';

export class Screens {
  constructor(container, gameManager) {
    this.container = container;
    this.game = gameManager; // Reference to GameManager
    this.activeScreen = null;
    
    this.initHTML();
  }

  // Inject all UI screens into container
  initHTML() {
    this.container.innerHTML = `
      <!-- Loading Screen -->
      <div id="loading-screen" class="ui-screen active">
        <div class="loader-content">
          <div class="logo" style="margin-bottom: 15px;">Arrow Puzzle</div>
          <div class="loader-bar-container">
            <div class="loader-bar" id="loader-bar"></div>
          </div>
          <div class="loader-status" id="loader-status">Loading SDK...</div>
        </div>
      </div>

      <!-- Main Menu Screen -->
      <div id="main-menu" class="ui-screen">
        <div class="panel">
          <h1 class="logo">Arrow Puzzle</h1>
          <button id="btn-play" class="btn btn-primary">PLAY GAME</button>
          
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; width: 100%; margin-top: 16px;">
            <button id="btn-open-shop" class="btn btn-secondary" title="Skins Shop" style="padding: 12px 0;">🎨</button>
            <button id="btn-open-daily" class="btn btn-secondary" title="Daily Rewards" style="padding: 12px 0;">🎁</button>
            <button id="btn-open-ach" class="btn btn-secondary" title="Achievements" style="padding: 12px 0;">🏆</button>
            <button id="btn-open-settings" class="btn btn-secondary" title="Settings" style="padding: 12px 0;">⚙️</button>
          </div>
        </div>
      </div>

      <!-- Settings Menu -->
      <div id="settings-menu" class="ui-screen">
        <div class="panel">
          <h2 class="screen-title">Settings</h2>
          <button id="btn-toggle-sound" class="btn btn-secondary">Sound: ON</button>
          <button id="btn-toggle-music" class="btn btn-secondary">Music: ON</button>
          <button id="btn-settings-back" class="btn btn-primary" style="margin-top: 20px;">BACK</button>
        </div>
      </div>

      <!-- Shop Menu -->
      <div id="shop-menu" class="ui-screen">
        <div class="panel">
          <h2 class="screen-title">Skins Shop</h2>
          <div class="hud-item" style="margin-bottom: 15px;">🪙 <span id="shop-coins-display">0</span></div>
          <div class="scroll-area">
            <div class="shop-grid" id="shop-grid"></div>
          </div>
          <button id="btn-shop-back" class="btn btn-primary">BACK</button>
        </div>
      </div>

      <!-- Daily Rewards Menu -->
      <div id="daily-menu" class="ui-screen">
        <div class="panel">
          <h2 class="screen-title">Daily Login</h2>
          <div class="daily-grid" id="daily-grid"></div>
          <button id="btn-claim-daily" class="btn btn-accent">CLAIM REWARD</button>
          <button id="btn-daily-back" class="btn btn-primary" style="margin-top: 10px;">BACK</button>
        </div>
      </div>

      <!-- Achievements Menu -->
      <div id="achievements-menu" class="ui-screen">
        <div class="panel">
          <h2 class="screen-title">Achievements</h2>
          <div class="scroll-area">
            <div id="achievements-list"></div>
          </div>
          <button id="btn-ach-back" class="btn btn-primary">BACK</button>
        </div>
      </div>

      <!-- Game HUD Screen (HUD sits on top during gameplay) -->
      <div id="hud-overlay">
        <div class="hud-group">
          <button id="btn-hud-menu" class="hud-button">☰</button>
          <button id="btn-hud-theme" class="hud-button">🌙</button>
        </div>
        <div class="hud-item" id="hud-level-title">Lv. 1</div>
        <div class="hud-group">
          <div class="hud-item heart-container" id="hud-hearts">
            <span class="heart">❤️</span>
            <span class="heart">❤️</span>
            <span class="heart">❤️</span>
          </div>
          <div class="hud-item">🪙 <span id="hud-coins">0</span></div>
        </div>
      </div>


      <!-- Bottom HUD Bar for Hint -->
      <div id="hud-bottom-bar" style="position: absolute; bottom: 20px; left: 0; width: 100%; display: flex; justify-content: center; align-items: center; pointer-events: none; z-index: 5;">
        <button id="btn-hud-hint" class="hud-button" style="width: 52px; height: 52px; border-radius: 50%; font-size: 22px; background: var(--panel-bg); border: 1px solid var(--panel-border); pointer-events: auto; box-shadow: var(--shadow); cursor: pointer; display: flex; align-items: center; justify-content: center;" title="Show Hint">💡</button>
      </div>

      <!-- Level Win Screen -->
      <div id="level-win-screen" class="ui-screen">
        <div class="panel" style="border-color: var(--success);">
          <h2 class="screen-title" style="background: linear-gradient(135deg, var(--success), #059669); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Level Clear!</h2>
          <div style="font-size: 54px; margin: 15px 0;">🎉</div>
          <p style="color: var(--text-muted); margin-bottom: 20px;">You earned <span id="win-coins-earned" style="font-weight:800; color:var(--accent);">+20</span> coins!</p>
          <button id="btn-claim-double" class="btn btn-accent">CLAIM 2X COINS (AD) 📺</button>
          <button id="btn-next-level" class="btn btn-primary">NEXT LEVEL</button>
        </div>
      </div>

      <!-- Game Over Screen -->
      <div id="game-over-screen" class="ui-screen">
        <div class="panel" style="border-color: var(--danger);">
          <h2 class="screen-title" style="background: linear-gradient(135deg, var(--danger), #dc2626); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Out of Hearts!</h2>
          <div style="font-size: 54px; margin: 15px 0;">💔</div>
          <button id="btn-ad-revive" class="btn btn-accent">WATCH AD TO REVIVE (+3 ❤️) 📺</button>
          <button id="btn-restart-level" class="btn btn-primary">RESTART LEVEL</button>
        </div>
      </div>

    `;

    this.bindButtons();
    this.hideAll();
  }

  // Bind all UI button event listeners
  bindButtons() {
    // Audio trigger on button clicks
    const playClickSound = () => audioInstance.playClick();
    
    // Main Menu
    document.getElementById('btn-play').onclick = () => { playClickSound(); this.game.startGame(); };
    document.getElementById('btn-open-shop').onclick = () => { playClickSound(); this.showScreen('shop'); };
    document.getElementById('btn-open-daily').onclick = () => { playClickSound(); this.showScreen('daily'); };
    document.getElementById('btn-open-ach').onclick = () => { playClickSound(); this.showScreen('achievements'); };
    document.getElementById('btn-open-settings').onclick = () => { playClickSound(); this.showScreen('settings'); };

    // Settings
    document.getElementById('btn-toggle-sound').onclick = () => {
      audioInstance.init();
      audioInstance.setSoundEnabled(!audioInstance.soundEnabled);
      playClickSound();
      this.updateSettingsButtons();
    };
    document.getElementById('btn-toggle-music').onclick = () => {
      audioInstance.init();
      audioInstance.setMusicEnabled(!audioInstance.musicEnabled);
      playClickSound();
      this.updateSettingsButtons();
    };
    document.getElementById('btn-settings-back').onclick = () => { playClickSound(); this.showScreen('menu'); };

    // Shop
    document.getElementById('btn-shop-back').onclick = () => { playClickSound(); this.showScreen('menu'); };

    // Daily Rewards
    document.getElementById('btn-claim-daily').onclick = () => {
      playClickSound();
      this.game.claimDailyReward();
    };
    document.getElementById('btn-daily-back').onclick = () => { playClickSound(); this.showScreen('menu'); };

    // Achievements
    document.getElementById('btn-ach-back').onclick = () => { playClickSound(); this.showScreen('menu'); };

    // HUD controls
    document.getElementById('btn-hud-menu').onclick = () => {
      playClickSound();
      this.game.exitToMenu();
    };
    document.getElementById('btn-hud-theme').onclick = () => {
      playClickSound();
      this.toggleTheme();
    };


    // Hint Button
    document.getElementById('btn-hud-hint').onclick = () => {
      playClickSound();
      this.game.requestHint();
    };

    // Level Win
    document.getElementById('btn-next-level').onclick = () => { playClickSound(); this.game.loadNextLevel(); };
    document.getElementById('btn-claim-double').onclick = () => {
      playClickSound();
      this.game.claimDoubleCoins();
    };

    // Game Over
    document.getElementById('btn-restart-level').onclick = () => { playClickSound(); this.game.restartCurrentLevel(); };
    document.getElementById('btn-ad-revive').onclick = () => {
      playClickSound();
      this.game.revivePlayer();
    };
  }

  // Show a specific UI screen overlay
  showScreen(screenName) {
    this.hideAll();
    this.hideHUD();

    const menu = document.getElementById('main-menu');
    const settings = document.getElementById('settings-menu');
    const shop = document.getElementById('shop-menu');
    const daily = document.getElementById('daily-menu');
    const ach = document.getElementById('achievements-menu');
    const win = document.getElementById('level-win-screen');
    const over = document.getElementById('game-over-screen');
    const loader = document.getElementById('loading-screen');

    switch (screenName) {
      case 'menu':
        menu.classList.add('active');
        break;
      case 'settings':
        settings.classList.add('active');
        this.updateSettingsButtons();
        break;
      case 'shop':
        shop.classList.add('active');
        this.renderShop();
        break;
      case 'daily':
        daily.classList.add('active');
        this.renderDailyCalendar();
        break;
      case 'achievements':
        ach.classList.add('active');
        this.renderAchievements();
        break;
      case 'gameplay':
        this.showHUD();
        break;
      case 'win':
        this.showHUD();
        win.classList.add('active');
        // Render coin earnings
        document.getElementById('win-coins-earned').textContent = `+${this.game.currentLevelCoins}`;
        break;
      case 'gameover':
        this.showHUD();
        over.classList.add('active');
        break;
      case 'loader':
        loader.classList.add('active');
        break;
    }
    this.activeScreen = screenName;
  }

  hideAll() {
    document.querySelectorAll('.ui-screen').forEach(scr => {
      scr.classList.remove('active');
    });
  }

  showHUD() {
    document.getElementById('hud-overlay').style.display = 'flex';
    document.getElementById('hud-bottom-bar').style.display = 'flex';
    this.updateHUD();
  }

  hideHUD() {
    document.getElementById('hud-overlay').style.display = 'none';
    document.getElementById('hud-bottom-bar').style.display = 'none';
  }

  updateHUD() {
    const save = this.game.saveManager.state;
    // Level Title
    document.getElementById('hud-level-title').textContent = `Lv. ${save.level}`;
    // Coin count
    document.getElementById('hud-coins').textContent = save.coins;
    
    // Heart containers
    const heartContainer = document.getElementById('hud-hearts');
    heartContainer.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const heart = document.createElement('span');
      heart.className = 'heart';
      heart.textContent = i < this.game.hearts ? '❤️' : '🖤';
      heartContainer.appendChild(heart);
    }


  }

  // Toggles browser theme (dark / light mode classes)
  toggleTheme() {
    const body = document.body;
    const themeBtn = document.getElementById('btn-hud-theme');
    
    if (body.classList.contains('light-mode')) {
      body.classList.remove('light-mode');
      body.classList.add('dark-mode');
      themeBtn.textContent = '☀️';
    } else {
      body.classList.remove('dark-mode');
      body.classList.add('light-mode');
      themeBtn.textContent = '🌙';
    }
  }

  updateSettingsButtons() {
    document.getElementById('btn-toggle-sound').textContent = `Sound: ${audioInstance.soundEnabled ? 'ON' : 'OFF'}`;
    document.getElementById('btn-toggle-music').textContent = `Music: ${audioInstance.musicEnabled ? 'ON' : 'OFF'}`;
  }

  // Populate Shop Items
  renderShop() {
    const shopGrid = document.getElementById('shop-grid');
    shopGrid.innerHTML = '';
    
    const save = this.game.saveManager.state;
    document.getElementById('shop-coins-display').textContent = save.coins;

    GameConfig.skins.forEach(skin => {
      const isUnlocked = save.unlockedSkins.includes(skin.id);
      const isSelected = save.currentSkin === skin.id;
      
      const item = document.createElement('div');
      item.className = `shop-item ${isSelected ? 'selected' : ''}`;
      
      // Draw a micro gradient block for skin preview
      const preview = document.createElement('div');
      preview.className = 'skin-preview';
      preview.style.background = `linear-gradient(135deg, ${skin.colors.join(', ')})`;
      
      const name = document.createElement('div');
      name.className = 'skin-name';
      name.textContent = skin.name;
      
      const price = document.createElement('div');
      price.className = 'skin-price';
      if (isSelected) {
        price.textContent = 'EQUIPPED';
        price.style.color = 'var(--primary)';
      } else if (isUnlocked) {
        price.textContent = 'EQUIP';
        price.style.color = 'var(--text-muted)';
      } else {
        price.textContent = `🪙 ${skin.price}`;
      }

      item.appendChild(preview);
      item.appendChild(name);
      item.appendChild(price);

      item.onclick = () => {
        audioInstance.playClick();
        this.game.handleSkinClick(skin);
      };

      shopGrid.appendChild(item);
    });
  }

  // Populate Daily Rewards Streak Calendar
  renderDailyCalendar() {
    const grid = document.getElementById('daily-grid');
    grid.innerHTML = '';
    
    const save = this.game.saveManager.state;
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    
    // Check if daily is claimable today
    const lastClaim = save.lastDailyClaim;
    const nextClaimMin = lastClaim + oneDayMs;
    const isClaimable = now >= nextClaimMin || lastClaim === 0;

    let currentDayIndex = save.dailyStreak;
    // Reset streak if we missed more than 48 hours
    if (lastClaim > 0 && now - lastClaim > oneDayMs * 2) {
      currentDayIndex = 0; // reset
    }
    
    // If we have claimed all 7 days, start streak cycle over
    if (currentDayIndex >= 7) {
      currentDayIndex = 0;
    }

    GameConfig.dailyRewards.forEach((rew, idx) => {
      const dayDiv = document.createElement('div');
      dayDiv.className = 'daily-day';
      
      const isCompleted = idx < currentDayIndex;
      const isToday = idx === currentDayIndex;
      
      if (isCompleted) dayDiv.classList.add('completed');
      if (isToday) dayDiv.classList.add('current');
      
      const dayNum = document.createElement('div');
      dayNum.className = 'day-num';
      dayNum.textContent = `Day ${rew.day}`;
      
      const reward = document.createElement('div');
      reward.className = 'day-reward';
      reward.textContent = `🪙${rew.reward}`;
      
      dayDiv.appendChild(dayNum);
      dayDiv.appendChild(reward);
      grid.appendChild(dayDiv);
    });

    const claimBtn = document.getElementById('btn-claim-daily');
    if (isClaimable) {
      claimBtn.disabled = false;
      claimBtn.textContent = `CLAIM DAY ${currentDayIndex + 1}`;
    } else {
      claimBtn.disabled = true;
      
      // Calculate remaining time
      const timeRemaining = nextClaimMin - now;
      const hours = Math.floor(timeRemaining / (1000 * 60 * 60));
      const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
      claimBtn.textContent = `CLAIM IN ${hours}h ${minutes}m`;
    }
  }

  // Populate Achievements List
  renderAchievements() {
    const list = document.getElementById('achievements-list');
    list.innerHTML = '';
    
    const save = this.game.saveManager.state;
    
    GameConfig.achievements.forEach(ach => {
      const isUnlocked = save.unlockedAchievements.includes(ach.id);
      
      const item = document.createElement('div');
      item.className = `achievement-item ${isUnlocked ? 'unlocked' : ''}`;
      
      const icon = document.createElement('div');
      icon.className = 'achievement-icon';
      icon.textContent = ach.icon;
      
      const details = document.createElement('div');
      details.className = 'achievement-details';
      
      const title = document.createElement('div');
      title.className = 'achievement-title';
      title.textContent = ach.title;
      
      const desc = document.createElement('div');
      desc.className = 'achievement-desc';
      desc.textContent = ach.desc;
      
      details.appendChild(title);
      details.appendChild(desc);
      
      const reward = document.createElement('div');
      reward.className = 'skin-price';
      reward.textContent = isUnlocked ? '✓' : `+🪙${ach.reward}`;
      if (isUnlocked) reward.style.color = 'var(--success)';
      
      item.appendChild(icon);
      item.appendChild(details);
      item.appendChild(reward);
      
      list.appendChild(item);
    });
  }

  // Display custom premium in-game toast notifications (replacing basic alert dialogs)
  showToast(message) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.getElementById('game-container').appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.innerHTML = message.replace(/\n/g, '<br>');

    container.appendChild(toast);

    // Slide up/fade out and remove after 3.5 seconds
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => {
        toast.remove();
      }, 400);
    }, 3500);
  }
}
export default Screens;
