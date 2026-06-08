import { sdkInstance } from '../sdk/PokiSDK.js';
import { audioInstance } from './AudioManager.js';

export class AdManager {
  constructor() {
    this.adInProgress = false;
  }

  // Show an interstitial ad (e.g. between levels)
  showInterstitial(onComplete) {
    if (this.adInProgress) {
      if (onComplete) onComplete();
      return;
    }

    this.adInProgress = true;
    
    // Backup active audio state
    const musicWasEnabled = audioInstance.musicEnabled;
    const soundWasEnabled = audioInstance.soundEnabled;

    sdkInstance.showInterstitial({
      onOpen: () => {
        // Mute all audio during the ad
        audioInstance.setMusicEnabled(false);
        audioInstance.setSoundEnabled(false);
        console.log("Interstitial opened. Audio muted.");
      },
      onClose: (wasShown) => {
        this.adInProgress = false;
        // Restore audio states
        audioInstance.setMusicEnabled(musicWasEnabled);
        audioInstance.setSoundEnabled(soundWasEnabled);
        console.log("Interstitial closed. Audio restored. Was shown:", wasShown);
        if (onComplete) onComplete();
      }
    });
  }

  // Show a rewarded video ad
  showRewarded(onRewarded, onClose) {
    if (this.adInProgress) {
      if (onClose) onClose(false);
      return;
    }

    this.adInProgress = true;
    let earnedReward = false;

    // Backup active audio state
    const musicWasEnabled = audioInstance.musicEnabled;
    const soundWasEnabled = audioInstance.soundEnabled;

    sdkInstance.showRewarded({
      onOpen: () => {
        // Mute all audio during the ad
        audioInstance.setMusicEnabled(false);
        audioInstance.setSoundEnabled(false);
        console.log("Rewarded video opened. Audio muted.");
      },
      onRewarded: () => {
        earnedReward = true;
        console.log("Rewarded video success! Queueing reward...");
        if (onRewarded) onRewarded();
      },
      onClose: (wasShown) => {
        this.adInProgress = false;
        // Restore audio states
        audioInstance.setMusicEnabled(musicWasEnabled);
        audioInstance.setSoundEnabled(soundWasEnabled);
        console.log("Rewarded video closed. Audio restored. Completed:", earnedReward);
        if (onClose) onClose(earnedReward);
      }
    });
  }
}
export const adInstance = new AdManager();
