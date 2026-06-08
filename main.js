import { GameManager } from './managers/GameManager.js';
import { sdkInstance } from './sdk/PokiSDK.js';

// Boot the game when DOM is ready
window.addEventListener('DOMContentLoaded', async () => {
  console.log("DOM loaded. Bootstrapping Arrow Puzzle Game...");

  // 1. Initialize Yandex SDK wrapper
  await sdkInstance.init();

  // 2. Instantiate and boot Game Manager
  const gameManager = new GameManager();
  window.game = gameManager; // Expose globally for developer debugging
  
  await gameManager.boot();
});
