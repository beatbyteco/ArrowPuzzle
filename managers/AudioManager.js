export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.soundEnabled = true;
    this.musicEnabled = true;
    this.bgMusicTimer = null;
    this.bgMusicNodes = [];
  }

  // Initialize Audio Context on user interaction
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.5; // Master volume
      this.masterGain.connect(this.ctx.destination);
      
      // Load settings
      this.soundEnabled = localStorage.getItem('sound_enabled') !== 'false';
      this.musicEnabled = localStorage.getItem('music_enabled') !== 'false';

      if (this.musicEnabled) {
        this.startBackgroundMusic();
      }
    } catch (e) {
      console.warn("Web Audio API not supported:", e);
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = enabled;
    localStorage.setItem('sound_enabled', enabled);
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    localStorage.setItem('music_enabled', enabled);
    if (enabled) {
      this.startBackgroundMusic();
    } else {
      this.stopBackgroundMusic();
    }
  }

  // Play a soft tap/click sound
  playClick() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  // Play slide movement sound
  playSlide() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(450, this.ctx.currentTime + 0.35);

    gain.gain.setValueAtTime(0.01, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.15, this.ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.35);
  }

  // Play collision bump sound
  playCollide() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resume();

    // Base sub-bass thud
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(40, this.ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);

    // Crackle noise
    const bufferSize = this.ctx.sampleRate * 0.15; // 0.15s
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 300;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    noise.start();
    noise.stop(this.ctx.currentTime + 0.15);
  }

  // Play Level Win Fanfare
  playWin() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C major arpeggio
    
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + index * 0.07);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.18, now + index * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.005, now + index * 0.07 + 0.4);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      
      osc.start(now + index * 0.07);
      osc.stop(now + index * 0.07 + 0.4);
    });
  }

  // Play Level Fail Sweep
  playLose() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resume();

    const now = this.ctx.currentTime;
    const notes = [392.00, 370.00, 349.23, 311.13, 261.63]; // Descending sad tone
    
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + index * 0.12);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.12, now + index * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.005, now + index * 0.12 + 0.35);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      
      osc.start(now + index * 0.12);
      osc.stop(now + index * 0.12 + 0.4);
    });
  }

  // Start procedural background music (soft ambient soundscape)
  startBackgroundMusic() {
    if (this.bgMusicTimer || !this.ctx) return;
    
    const chords = [
      [130.81, 164.81, 196.00, 261.63], // C major
      [146.83, 174.61, 220.00, 293.66], // D minor
      [174.61, 220.00, 261.63, 349.23], // F major
      [196.00, 246.94, 293.66, 392.00]  // G major
    ];
    let chordIndex = 0;

    const playNextChord = () => {
      if (!this.musicEnabled) return;
      this.resume();

      const now = this.ctx.currentTime;
      const currentChord = chords[chordIndex];
      chordIndex = (chordIndex + 1) % chords.length;

      // Play soft sine waves for the chord notes
      currentChord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'sine';
        // Add slightly slower attack/release
        osc.frequency.setValueAtTime(freq, now);
        
        // Random slight volume fluctuations
        const maxVol = 0.04 + Math.random() * 0.03;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(maxVol, now + 1.5 + idx * 0.2);
        gain.gain.setValueAtTime(maxVol, now + 6.0);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 9.5);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        
        osc.start(now);
        osc.stop(now + 10.0);
        
        this.bgMusicNodes.push({ osc, gain });
      });

      // Periodically clean up reference nodes
      setTimeout(() => {
        this.bgMusicNodes = this.bgMusicNodes.filter(n => n.osc.context.currentTime < n.osc.currentTime + 10);
      }, 11000);
    };

    // Trigger first chord and schedule loop every 8 seconds
    playNextChord();
    this.bgMusicTimer = setInterval(playNextChord, 8000);
  }

  stopBackgroundMusic() {
    if (this.bgMusicTimer) {
      clearInterval(this.bgMusicTimer);
      this.bgMusicTimer = null;
    }
    // Stop all active musical nodes
    this.bgMusicNodes.forEach(({ osc, gain }) => {
      try {
        osc.stop();
      } catch (e) {}
    });
    this.bgMusicNodes = [];
  }
}
export const audioInstance = new AudioManager();
