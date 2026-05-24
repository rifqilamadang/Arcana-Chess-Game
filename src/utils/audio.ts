// Audio synthesizers using Web Audio API to prevent external loading issues.

let audioCtx: AudioContext | null = null;
let musicInterval: any = null;
let isMusicPlaying = false;
let sfxVolume = 0.5;
let musicVolume = 0.2;
let activeSynths: { osc: OscillatorNode; gain: GainNode }[] = [];

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

export function setSfxVolume(vol: number) {
  sfxVolume = Math.max(0, Math.min(1, vol));
}

export function setMusicVolume(vol: number) {
  musicVolume = Math.max(0, Math.min(1, vol));
  // Adjust volume of current playing sounds if possible, or apply to next loops
}

// Satisfying wood click sound for moves
export function playMoveSound() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    // Wood block frequency range
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(sfxVolume * 0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  } catch (e) {
    console.error("Audio error:", e);
  }
}

// Sharp capture sound
export function playCaptureSound() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const noise = ctx.createBufferSource();
    const gain = ctx.createGain();

    // Generate quick noise
    const bufferSize = ctx.sampleRate * 0.1;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noise.buffer = buffer;

    osc.frequency.setValueAtTime(550, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.12);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1200;

    noise.connect(filter);
    filter.connect(gain);
    osc.connect(gain);
    gain.connect(ctx.destination);

    gain.gain.setValueAtTime(sfxVolume * 0.6, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
    noise.start();
    noise.stop(ctx.currentTime + 0.12);
  } catch (e) {
    console.error("Audio error:", e);
  }
}

// Win/Checkmate fanfare
export function playWinSound() {
  try {
    const ctx = getAudioContext();
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + index * 0.12);
      gain.gain.setValueAtTime(sfxVolume * 0.4, ctx.currentTime + index * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + index * 0.12 + 0.35);

      osc.start(ctx.currentTime + index * 0.12);
      osc.stop(ctx.currentTime + index * 0.12 + 0.35);
    });
  } catch (e) {
    console.error("Audio error:", e);
  }
}

// Low chord for check
export function playCheckSound() {
  try {
    const ctx = getAudioContext();
    const notes = [196.00, 220.00]; // G3, A3
    notes.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(sfxVolume * 0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);

      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    });
  } catch (e) {
    console.error("Audio error:", e);
  }
}

// Procedural relaxing synth background music loop
export function startBackgroundMusic() {
  if (isMusicPlaying) return;
  isMusicPlaying = true;

  try {
    const ctx = getAudioContext();
    let step = 0;

    // Chords progression: Cmaj7, Am7, Fmaj7, G7
    const progressions = [
      [130.81, 164.81, 196.00, 246.94], // C3, E3, G3, B3
      [110.00, 130.81, 164.81, 196.00], // A2, C3, E3, G3
      [87.31, 130.81, 174.61, 220.00],  // F2, C3, F3, A3
      [98.00, 146.83, 196.00, 246.94],  // G2, D3, G3, B3
    ];

    const playChordStep = () => {
      if (!isMusicPlaying) return;
      const chord = progressions[step % progressions.length];
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.18); // soft arpeggio

        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(musicVolume * 0.15, ctx.currentTime + 0.6 + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        const synthObj = { osc, gain };
        activeSynths.push(synthObj);

        osc.start();
        osc.stop(ctx.currentTime + 3.8);

        // Cleanup references
        setTimeout(() => {
          activeSynths = activeSynths.filter(s => s !== synthObj);
        }, 4000);
      });
      step++;
    };

    playChordStep();
    musicInterval = setInterval(playChordStep, 4500);
  } catch (e) {
    console.error("Audio error:", e);
  }
}

export function stopBackgroundMusic() {
  isMusicPlaying = false;
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
  // Stop any active synth nodes
  activeSynths.forEach(({ osc }) => {
    try {
      osc.stop();
    } catch {}
  });
  activeSynths = [];
}

export function isMusicActive() {
  return isMusicPlaying;
}
