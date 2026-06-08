import { sdkInstance } from '../sdk/PokiSDK.js';

export class SaveManager {
  constructor() {
    this.state = {
      level: 1,
      coins: 0,
      unlockedSkins: ['default'],
      currentSkin: 'default',
      unlockedAchievements: [],
      lastDailyClaim: 0,      // timestamp
      dailyStreak: 0
    };
  }

  // Load game progress from Yandex cloud or local storage
  async load() {
    // Load local storage first as a quick fallback
    const localData = localStorage.getItem('arrow_puzzle_save');
    if (localData) {
      try {
        this.state = { ...this.state, ...JSON.parse(localData) };
      } catch (e) {
        console.error("Local storage save corrupted:", e);
      }
    }

    // Sync from Yandex Cloud
    try {
      const cloudData = await sdkInstance.loadData(Object.keys(this.state));
      if (cloudData && Object.keys(cloudData).length > 0) {
        // Merge cloud data with state, taking max level/coins for safety
        this.state.level = Math.max(this.state.level, cloudData.level || 1);
        this.state.coins = Math.max(this.state.coins, cloudData.coins || 0);
        
        if (cloudData.unlockedSkins) {
          this.state.unlockedSkins = Array.from(new Set([...this.state.unlockedSkins, ...cloudData.unlockedSkins]));
        }
        if (cloudData.currentSkin) {
          this.state.currentSkin = cloudData.currentSkin;
        }
        if (cloudData.unlockedAchievements) {
          this.state.unlockedAchievements = Array.from(new Set([...this.state.unlockedAchievements, ...cloudData.unlockedAchievements]));
        }
        if (cloudData.lastDailyClaim) {
          this.state.lastDailyClaim = Math.max(this.state.lastDailyClaim, cloudData.lastDailyClaim || 0);
        }
        if (cloudData.dailyStreak) {
          this.state.dailyStreak = cloudData.dailyStreak;
        }
        
        // Save back to local storage
        this.saveLocal();
      }
    } catch (e) {
      console.warn("Failed to load from cloud, using local save:", e);
    }
  }

  // Save game progress
  async save() {
    this.saveLocal();
    try {
      await sdkInstance.saveData(this.state);
      // Update Yandex Leaderboard with player level
      await sdkInstance.setLeaderboardScore('levels', this.state.level);
    } catch (e) {
      console.warn("Could not save to cloud:", e);
    }
  }

  saveLocal() {
    localStorage.setItem('arrow_puzzle_save', JSON.stringify(this.state));
  }

  // State mutators
  setLevel(level) {
    this.state.level = level;
    this.save();
  }

  addCoins(amount) {
    this.state.coins += amount;
    this.save();
    return this.state.coins;
  }

  unlockSkin(skinId) {
    if (!this.state.unlockedSkins.includes(skinId)) {
      this.state.unlockedSkins.push(skinId);
      this.save();
      return true;
    }
    return false;
  }

  setSkin(skinId) {
    if (this.state.unlockedSkins.includes(skinId)) {
      this.state.currentSkin = skinId;
      this.save();
      return true;
    }
    return false;
  }

  unlockAchievement(achId) {
    if (!this.state.unlockedAchievements.includes(achId)) {
      this.state.unlockedAchievements.push(achId);
      this.save();
      return true;
    }
    return false;
  }

  setDailyClaim(timestamp, streak) {
    this.state.lastDailyClaim = timestamp;
    this.state.dailyStreak = streak;
    this.save();
  }
}
export const saveInstance = new SaveManager();
