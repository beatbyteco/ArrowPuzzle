export const GameConfig = {
  // Level grid configuration rules
  getLevelConfig: (level) => {
    // Determine grid size based on level (faster progression)
    let size = 4;
    if (level >= 50) size = 10;
    else if (level >= 30) size = 9;
    else if (level >= 20) size = 8;
    else if (level >= 10) size = 7;
    else if (level >= 5) size = 6;
    else if (level >= 3) size = 5;

    const width = size;
    const height = size;

    // Number of arrows (snakes) growing faster
    let snakeCount = 3 + Math.floor(level * 1.25);
    
    // Higher density cap (allow up to 43% cells to be occupied)
    const maxSnakes = Math.floor((width * height) / 2.3);
    snakeCount = Math.min(snakeCount, maxSnakes);

    // Dynamic length ranges
    let minLength = 1;
    let maxLength = 2;
    if (level >= 8) maxLength = 3;
    if (level >= 15) maxLength = 4;

    return {
      width,
      height,
      snakeCount,
      minLength,
      maxLength
    };
  },

  // Easing & timing constants
  physics: {
    slideSpeed: 0.15,         // Grid units per frame
    recoilSpeed: 0.12,        // Recoil back speed
    bounceFactor: 0.25,       // Maximum offset when bouncing on collision
    particleCount: 15,        // Number of particles on win/impact
  },

  // Unlockable skins list
  skins: [
    { id: 'default', name: 'Classic Dark', colors: ['#1e293b', '#1e293b'], price: 0 },
    { id: 'sunset', name: 'Sunset Glow', colors: ['#f43f5e', '#eab308'], price: 100 },
    { id: 'neon', name: 'Neon Cyber', colors: ['#06b6d4', '#d946ef'], price: 200 },
    { id: 'forest', name: 'Emerald Forest', colors: ['#10b981', '#047857'], price: 300 },
    { id: 'magma', name: 'Volcanic Magma', colors: ['#ea580c', '#ef4444'], price: 400 },
    { id: 'rainbow', name: 'Chroma Rainbow', colors: ['#8b5cf6', '#ec4899', '#3b82f6', '#10b981'], price: 600 }
  ],

  // Achievements definitions
  achievements: [
    { id: 'first_win', title: 'First Steps', desc: 'Clear level 1', icon: '🐣', reward: 50 },
    { id: 'level_10', title: 'Puzzle Apprentice', desc: 'Clear level 10', icon: '🧠', reward: 150 },
    { id: 'level_30', title: 'Grid Master', desc: 'Clear level 30', icon: '🏆', reward: 300 },
    { id: 'first_skin', title: 'Styling Up', desc: 'Unlock your first skin', icon: '🎨', reward: 100 },
    { id: 'perfect_win', title: 'Flawless Mind', desc: 'Clear a level without losing any lives', icon: '💎', reward: 100 },
    { id: 'ad_watcher', title: 'Supporter', desc: 'Watch a rewarded video ad', icon: '📺', reward: 50 }
  ],

  // Daily rewards schedule (Days 1 - 7)
  dailyRewards: [
    { day: 1, reward: 50 },
    { day: 2, reward: 75 },
    { day: 3, reward: 100 },
    { day: 4, reward: 125 },
    { day: 5, reward: 150 },
    { day: 6, reward: 200 },
    { day: 7, reward: 350 }
  ]
};
