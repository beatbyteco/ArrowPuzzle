export class PokiSDKWrapper {
  constructor() {
    this.poki = null;
    this.isInitialized = false;
    this.isMock = false;
    this.adblockEnabled = false;
  }

  async init() {
    return new Promise((resolve) => {
      if (typeof PokiSDK !== 'undefined') {
        PokiSDK.init().then(() => {
          this.poki = PokiSDK;
          this.isInitialized = true;
          console.log("Poki SDK initialized successfully.");
          this.gameplayStop(); // Initial state is menu
          resolve(true);
        }).catch((err) => {
          console.warn("Poki SDK init failed (AdBlocker likely enabled), continuing in sandbox mode:", err);
          this.poki = PokiSDK; // Reference exists but breaks are sandboxed
          this.isInitialized = true;
          this.adblockEnabled = true;
          resolve(true);
        });
      } else {
        console.warn("Poki SDK script not found. Running in offline MOCK mode.");
        this.isMock = true;
        this.isInitialized = true;
        resolve(true);
      }
    });
  }

  // Cloud saves are not natively hosted by Poki SDK. Fall back to standard localStorage
  async saveData(data) {
    return false; // GameManager will automatically use local save
  }

  async loadData(keys) {
    return {}; // GameManager will read from localStorage
  }

  // Show Interstitial (Commercial Break)
  async showInterstitial(callbacks = {}) {
    if (this.isMock) {
      console.log("[Mock Ad] Showing Interstitial Commercial Break...");
      if (callbacks.onOpen) callbacks.onOpen();
      setTimeout(() => {
        console.log("[Mock Ad] Interstitial finished.");
        if (callbacks.onClose) callbacks.onClose(true);
      }, 1000);
      return;
    }

    if (callbacks.onOpen) callbacks.onOpen();
    
    this.poki.commercialBreak().then(() => {
      console.log("Commercial break finished.");
      if (callbacks.onClose) callbacks.onClose(true);
    }).catch(err => {
      console.error("Commercial break error:", err);
      if (callbacks.onClose) callbacks.onClose(false);
    });
  }

  // Show Rewarded Video Ad
  async showRewarded(callbacks = {}) {
    if (this.isMock) {
      console.log("[Mock Ad] Showing Rewarded Break...");
      if (callbacks.onOpen) callbacks.onOpen();
      const proceed = confirm("Simulate watching a full Poki Rewarded Video Ad?");
      if (proceed) {
        if (callbacks.onRewarded) callbacks.onRewarded();
        if (callbacks.onClose) callbacks.onClose(true);
      } else {
        if (callbacks.onClose) callbacks.onClose(false);
      }
      return;
    }

    if (callbacks.onOpen) callbacks.onOpen();

    this.poki.rewardedBreak().then((withReward) => {
      if (withReward) {
        console.log("Rewarded break completed successfully.");
        if (callbacks.onRewarded) callbacks.onRewarded();
        if (callbacks.onClose) callbacks.onClose(true);
      } else {
        console.log("Rewarded break skipped or failed.");
        if (callbacks.onClose) callbacks.onClose(false);
      }
    }).catch(err => {
      console.error("Rewarded break error:", err);
      if (callbacks.onClose) callbacks.onClose(false);
    });
  }

  // Markers for Poki analytics and resource allocation
  gameplayStart() {
    if (this.isMock || !this.isInitialized || this.adblockEnabled) return;
    try {
      this.poki.gameplayStart();
      console.log("Poki Gameplay Started.");
    } catch (e) {
      console.warn("Poki gameplayStart call failed:", e);
    }
  }

  gameplayStop() {
    if (this.isMock || !this.isInitialized || this.adblockEnabled) return;
    try {
      this.poki.gameplayStop();
      console.log("Poki Gameplay Stopped.");
    } catch (e) {
      console.warn("Poki gameplayStop call failed:", e);
    }
  }

  setLeaderboardScore(name, score) {
    // Stub: Poki does not support leaderboards natively this way
    return Promise.resolve();
  }
}

export const sdkInstance = new PokiSDKWrapper();
