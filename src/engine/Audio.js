export class Audio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.3; // Default master volume (30%)
    this.musicInterval = null;
    
    // Check if user has already unlocked AudioContext
    document.addEventListener('click', () => this.initContext(), { once: true });
  }

  initContext() {
    if (this.ctx) return;
    
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      
      // Start background music loop!
      this.startMusic();
    } catch (e) {
      console.warn("Web Audio API not supported or blocked", e);
    }
  }

  setVolume(val) {
    // Expects val between 0 and 1
    this.volume = val;
    if (this.masterGain) {
      this.masterGain.gain.value = val;
    }
  }

  // --- Sound Effects Synthesis ---

  playMaceSwing() {
    if (!this.ctx) return;
    this.ctx.resume();

    // White noise swoosh combined with low sine sweep
    const duration = 0.15;
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + duration);
    
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.linearRampToValueAtTime(0.01, now + duration);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start(now);
    osc.stop(now + duration);
  }

  playCrossbow() {
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const duration = 0.25;

    // Triangle wave twang
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.linearRampToValueAtTime(80, now + duration);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    // Noise burst for crossbow release hiss
    const noiseBuffer = this.createNoiseBuffer();
    if (noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(1000, now);
      
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.2, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      
      noise.start(now);
      noise.stop(now + 0.1);
    }

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  playFireballLaunch() {
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const duration = 0.4;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + duration); // pitch rises as fire charges

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.linearRampToValueAtTime(0.01, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  playExplosion() {
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const duration = 0.5;

    // 1. Deep rumble base
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(20, now + duration);

    gain.gain.setValueAtTime(0.6, now);
    gain.gain.linearRampToValueAtTime(0.01, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration);

    // 2. White noise explosion burst
    const noiseBuffer = this.createNoiseBuffer();
    if (noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, now);
      filter.frequency.exponentialRampToValueAtTime(50, now + duration);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.6, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, now + duration);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);

      noise.start(now);
      noise.stop(now + duration);
    }
  }

  playPickup() {
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    
    // Play arpeggio sound (retro reward sound effect)
    const playNote = (pitch, delay, len) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'square';
      osc.frequency.setValueAtTime(pitch, now + delay);
      
      gain.gain.setValueAtTime(0.15, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.01, now + delay + len);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      
      osc.start(now + delay);
      osc.stop(now + delay + len);
    };

    playNote(261.63, 0.0, 0.1);  // C4
    playNote(329.63, 0.06, 0.1); // E4
    playNote(392.00, 0.12, 0.1); // G4
    playNote(523.25, 0.18, 0.2); // C5
  }

  playPlayerHurt() {
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const duration = 0.2;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(40, now + duration); // deep grunt

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.linearRampToValueAtTime(0.01, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  playEnemyHurt() {
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const duration = 0.15;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + duration);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.linearRampToValueAtTime(0.01, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  playEnemyDeath() {
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const duration = 0.4;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + duration); // decaying roar

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.linearRampToValueAtTime(0.01, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  playDoorOpen() {
    if (!this.ctx) return;
    this.ctx.resume();

    const now = this.ctx.currentTime;
    const duration = 1.0; // Stone door grinding open

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(60, now);
    // Add tiny frequency variations (grinding jitter)
    for (let t = 0; t < duration; t += 0.05) {
      osc.frequency.setValueAtTime(55 + Math.random() * 10, now + t);
    }

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0.01, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  // --- Background Ambient Music Loop ---

  startMusic() {
    if (!this.ctx || this.musicInterval) return;

    let step = 0;
    // Ominous minor-scale medieval melody arpeggio
    // A minor chords: Am (A, C, E), Dm (D, F, A), Em (E, G, B)
    const melody = [
      110.00, 130.81, 164.81, 220.00, 164.81, 130.81, // Am (A2, C3, E3, A3, E3, C3)
      110.00, 130.81, 164.81, 220.00, 164.81, 130.81,
      146.83, 174.61, 220.00, 293.66, 220.00, 174.61, // Dm (D3, F3, A3, D4, A3, F3)
      164.81, 196.00, 246.94, 329.63, 246.94, 196.00  // Em (E3, G3, B3, E4, B3, G3)
    ];

    const playMusicNote = (freq) => {
      if (!this.ctx) return;
      
      const now = this.ctx.currentTime;
      const duration = 0.35; // staccato ambient feel
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine'; // pure round chime sound
      osc.frequency.setValueAtTime(freq, now);
      
      // Super quiet, background ambient theme
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      
      osc.start(now);
      osc.stop(now + duration);
    };

    // Trigger note every 400ms (150 BPM)
    this.musicInterval = setInterval(() => {
      // Don't play if context is suspended or game is paused
      if (this.ctx && this.ctx.state === 'running') {
        const note = melody[step % melody.length];
        playMusicNote(note);
        
        // Add a deeper drone bass note every 12 steps
        if (step % 12 === 0) {
          const bassNote = step % 24 === 0 ? 55.00 : 73.42; // Low A1 or Low D2
          this.playBassDrone(bassNote);
        }
        step++;
      }
    }, 400);
  }

  playBassDrone(freq) {
    const now = this.ctx.currentTime;
    const duration = 2.4;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.linearRampToValueAtTime(0.001, now + duration);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start(now);
    osc.stop(now + duration);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  // --- Utility: Noise Buffer Generation ---

  createNoiseBuffer() {
    if (!this.ctx) return null;
    
    const bufferSize = this.ctx.sampleRate * 2; // 2 seconds of noise
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    return buffer;
  }
}
