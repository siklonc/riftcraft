(() => {
  'use strict';

  // --- Board & Gameplay Constants (20x40, constant drop speed) ---
  const COLS = 20;
  const ROWS = 40;
  const CELL_EMPTY = 0; // solid cells store (gen + 1), so 1 = gen 0 (original), 2 = gen 1, etc.
  const DROP_TICK_MS = 540; // constant speed (no speed-ups across levels or difficulty)
  const FAST_DROP_TICK_MS = 42;
  const BOMB_RADIUS_SQ = 12.25; // 2x blast area (~38 cells, diameter 7 blocks, radius 3.5)
  const NUT_RADIUS_SQ = 6.0;    // unchanged (~20 cells, diameter 5 blocks, radius ~2.45)

  const MATERIALS = ['wood', 'glass', 'stone', 'metal'];
  const DIFFICULTIES = ['easy', 'medium', 'hard'];
  const PATTERNS = ['canyon', 'car', 'cat', 'rocket', 'tree', 'hourglass'];

  const DIFFICULTY_CONFIG = {
    easy: {
      initialHeight: 24,
      risingHeight: 16,
      minRiftWidth: 5,
      plusMinGap: 35,     // PLUS at most once every 35 pieces
      specialMaxGap: 20   // Bomb/Seed at least once every 20 pieces
    },
    medium: {
      initialHeight: 28,
      risingHeight: 20,
      minRiftWidth: 4,
      plusMinGap: 30,     // PLUS at most once every 30 pieces
      specialMaxGap: 25   // Bomb/Seed at least once every 25 pieces
    },
    hard: {
      initialHeight: 31,
      risingHeight: 23,
      minRiftWidth: 3,
      plusMinGap: 25,     // PLUS at most once every 25 pieces
      specialMaxGap: 30   // Bomb/Seed at least once every 30 pieces
    }
  };

  // 11 standard pieces + 2 special tokens
  const PIECES = {
    I3:   [[-1,0],[0,0],[1,0]],
    I4:   [[-1,0],[0,0],[1,0],[2,0]],
    I5:   [[-2,0],[-1,0],[0,0],[1,0],[2,0]],
    O2:   [[0,0],[1,0],[0,1],[1,1]],
    O3:   [[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]],
    L:    [[-1,0],[0,0],[1,0],[1,-1]],
    J:    [[-1,0],[0,0],[1,0],[-1,-1]],
    S:    [[0,0],[1,0],[-1,1],[0,1]],
    Z:    [[-1,0],[0,0],[0,1],[1,1]],
    T:    [[-1,0],[0,0],[1,0],[0,-1]],
    PLUS: [[0,0],[-1,0],[1,0],[0,-1],[0,1]],
    BOMB: [[0,0],[1,0],[0,1],[1,1]],
    NUT:  [[0,0],[1,0],[0,1],[1,1]]
  };
  const STANDARD_WITHOUT_PLUS = ['I3', 'I4', 'I5', 'O2', 'O3', 'L', 'J', 'S', 'Z', 'T'];

  // Curated shade variations per generation for each material
  const MATERIAL_SHADES = {
    wood: [
      { fill: '#754726', light: '#A36A3E', dark: '#452611', grain: '#3B1E0B' },
      { fill: '#8C4A2B', light: '#BA6E47', dark: '#542713', grain: '#421B0A' },
      { fill: '#63412C', light: '#8F6449', dark: '#382214', grain: '#2B180D' },
      { fill: '#965D2E', light: '#C4854D', dark: '#593314', grain: '#47260B' },
      { fill: '#7A3828', light: '#A85844', dark: '#471C12', grain: '#38130A' },
      { fill: '#87633A', light: '#B58C5C', dark: '#4F371C', grain: '#3D2912' }
    ],
    glass: [
      { fill: '#2B5B7D', light: '#7CC3F0', dark: '#15344A', grain: '#B8E6FF' },
      { fill: '#266963', light: '#73D6CC', dark: '#123D39', grain: '#B5FFF7' },
      { fill: '#454C82', light: '#99A3EB', dark: '#23284D', grain: '#D6DCFF' },
      { fill: '#634373', light: '#C294D9', dark: '#372142', grain: '#F0D4FF' },
      { fill: '#2E6B8A', light: '#87D5FA', dark: '#163D52', grain: '#CCF0FF' },
      { fill: '#3E6B58', light: '#8FD1B5', dark: '#1F3D30', grain: '#CEF7E5' }
    ],
    stone: [
      { fill: '#4E5359', light: '#7E858F', dark: '#2D3034', grain: '#222529' },
      { fill: '#695C4E', light: '#998977', dark: '#3D342B', grain: '#2E2720' },
      { fill: '#465452', light: '#738784', dark: '#27302F', grain: '#1C2423' },
      { fill: '#5C545E', light: '#8B818E', dark: '#353037', grain: '#272329' },
      { fill: '#6B5349', light: '#9C7E71', dark: '#3E2E28', grain: '#2E211C' },
      { fill: '#4A5563', light: '#79889C', dark: '#293038', grain: '#1E242B' }
    ],
    metal: [
      { fill: '#4A5461', light: '#8A99AD', dark: '#272D36', grain: '#B8C7DB' },
      { fill: '#695542', light: '#AD9074', dark: '#3B2E22', grain: '#E0C3A4' },
      { fill: '#45596B', light: '#83A3BF', dark: '#24313D', grain: '#B5D4F0' },
      { fill: '#6E4C3E', light: '#B58470', dark: '#3D271E', grain: '#E8B7A2' },
      { fill: '#565948', light: '#969C81', dark: '#2E3026', grain: '#C7CCA8' },
      { fill: '#524D63', light: '#928AAB', dark: '#2B2836', grain: '#C4BBE0' }
    ]
  };

  const PALETTES = {
    wood: {
      appBg: '#160E09', surface: '#26180F', surfaceElevated: '#382417',
      frameOuter: '#664023', frameInner: '#3B2311', boardVoid: '#110B07',
      pitSlatA: '#160E09', pitSlatB: '#120B07',
      gridLine: 'rgba(224, 172, 118, 0.08)',
      activeFill: '#E3A14D', activeLight: '#FCE0A6', activeDark: '#99601E',
      activeGlow: '#FFE6B3', ghostFill: 'rgba(252, 224, 166, 0.14)', ghostStroke: 'rgba(252, 224, 166, 0.62)',
      accent: '#E8A54B', textPrimary: '#F7EAD9', textSecondary: '#C5A88C',
      btnBg: '#382315', btnPressed: '#593822', btnBorder: '#825634'
    },
    glass: {
      appBg: '#08121C', surface: '#102030', surfaceElevated: '#19324A',
      frameOuter: '#4D84AD', frameInner: '#1E3A54', boardVoid: '#060D14',
      pitSlatA: '#09141F', pitSlatB: '#071019',
      gridLine: 'rgba(168, 224, 255, 0.10)',
      activeFill: '#7DD3FC', activeLight: '#EBFAFF', activeDark: '#3494C4',
      activeGlow: '#CCF4FF', ghostFill: 'rgba(168, 230, 255, 0.15)', ghostStroke: 'rgba(204, 244, 255, 0.68)',
      accent: '#67D4F5', textPrimary: '#E8F6FF', textSecondary: '#94B8D4',
      btnBg: '#162C40', btnPressed: '#25496B', btnBorder: '#558FBA'
    },
    stone: {
      appBg: '#121316', surface: '#1E2024', surfaceElevated: '#2D3036',
      frameOuter: '#616670', frameInner: '#31343A', boardVoid: '#0C0D0F',
      pitSlatA: '#111215', pitSlatB: '#0E0F12',
      gridLine: 'rgba(190, 195, 204, 0.08)',
      activeFill: '#BDB2A6', activeLight: '#EBE3D8', activeDark: '#80766B',
      activeGlow: '#F5EDE2', ghostFill: 'rgba(235, 227, 216, 0.14)', ghostStroke: 'rgba(235, 227, 216, 0.60)',
      accent: '#C9B9A6', textPrimary: '#ECEAE6', textSecondary: '#A6A9AF',
      btnBg: '#282B30', btnPressed: '#40444C', btnBorder: '#707680'
    },
    metal: {
      appBg: '#0C0F14', surface: '#181E26', surfaceElevated: '#242C38',
      frameOuter: '#707E8F', frameInner: '#303845', boardVoid: '#07090C',
      pitSlatA: '#0C0F14', pitSlatB: '#090C10',
      gridLine: 'rgba(175, 195, 218, 0.09)',
      activeFill: '#B2C0D1', activeLight: '#F0F7FF', activeDark: '#69778A',
      activeGlow: '#FFAA5C', ghostFill: 'rgba(216, 232, 248, 0.14)', ghostStroke: 'rgba(216, 232, 248, 0.62)',
      accent: '#FF9248', textPrimary: '#EBF1F7', textSecondary: '#9AA8B8',
      btnBg: '#202730', btnPressed: '#384454', btnBorder: '#788799'
    }
  };

  const I18N = {
    pl: {
      score: 'WYNIK', best: 'REKORD', time: 'CZAS', level: 'POZ.', next: 'NAST.',
      settings: 'Ustawienia', pause: 'PAUZA', resume: 'Wznów', restart: 'Nowa gra',
      gameOver: 'KONIEC GRY', finalScore: 'Twój wynik', newRecord: 'NOWY REKORD!',
      playAgain: 'Zagraj ponownie', materialSec: 'Materiał planszy i klocków',
      diffSec: 'Poziom trudności',
      hapticsSec: 'Haptyka (wibracje)', soundSec: 'Dźwięki',
      soundOn: 'Włączone', soundOff: 'Wyłączone', langSec: 'Język interfejsu',
      authorSec: 'O autorze', close: 'Zamknij',
      drop: 'SZYBKO', rotate: 'OBRÓT',
      levelUp: (lvl) => `POZIOM ${lvl}! NOWY ODCIEN`,
      fullClear: 'CZYSTA PLANSZA! +300 PKT',
      bombTitle: 'BOMBA!',
      nutTitle: 'ZIARENKO!',
      combo: (n, pts) => `${n} WIERSZE! +${pts} PKT`,
      materials: { wood: ['Drewno','Płonie'], glass: ['Szkło','Pęka'], stone: ['Kamień','Kruszy się'], metal: ['Metal','Topi się'] },
      difficulties: { easy: 'Łatwy', medium: 'Średni', hard: 'Trudny' },
      diffHints: {
        easy: 'Szersza szczelina • + maks. co 35 • Bomba/Ziarenko min. co 20',
        medium: 'Standardowa szczelina • + maks. co 30 • Bomba/Ziarenko min. co 25',
        hard: 'Węższa szczelina • + maks. co 25 • Bomba/Ziarenko min. co 30'
      },
      haptics: ['Wył.', 'Lekka', 'Średnia', 'Mocna'],
      patterns: { canyon: 'Kanion', car: 'Samochód', cat: 'Kot', rocket: 'Rakieta', tree: 'Drzewo', hourglass: 'Klepsydra' }
    },
    en: {
      score: 'SCORE', best: 'BEST', time: 'TIME', level: 'LVL', next: 'NEXT',
      settings: 'Settings', pause: 'PAUSED', resume: 'Resume', restart: 'New Game',
      gameOver: 'GAME OVER', finalScore: 'Final Score', newRecord: 'NEW HIGH SCORE!',
      playAgain: 'Play Again', materialSec: 'Board & Block Material',
      diffSec: 'Difficulty Level',
      hapticsSec: 'Haptics (Vibration)', soundSec: 'Sound Effects',
      soundOn: 'On', soundOff: 'Off', langSec: 'Interface Language',
      authorSec: 'About the Author', close: 'Close',
      drop: 'DROP', rotate: 'ROTATE',
      levelUp: (lvl) => `LEVEL ${lvl}! NEW SHADE`,
      fullClear: 'BOARD CLEARED! +300 PTS',
      bombTitle: 'BOMB!',
      nutTitle: 'SEED!',
      combo: (n, pts) => `${n} LINES! +${pts} PTS`,
      materials: { wood: ['Wood','Burns'], glass: ['Glass','Shatters'], stone: ['Stone','Crumbles'], metal: ['Metal','Melts'] },
      difficulties: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
      diffHints: {
        easy: 'Wider rift • + max 1/35 • Bomb/Seed min 1/20',
        medium: 'Standard rift • + max 1/30 • Bomb/Seed min 1/25',
        hard: 'Tighter rift • + max 1/25 • Bomb/Seed min 1/30'
      },
      haptics: ['Off', 'Light', 'Medium', 'Strong'],
      patterns: { canyon: 'Canyon', car: 'Car', cat: 'Cat', rocket: 'Rocket', tree: 'Tree', hourglass: 'Hourglass' }
    }
  };

  // --- Settings & Storage ---
  const STORAGE_KEY = 'rift_craft_pwa_settings_v3';
  const HIGHSCORE_KEY = 'rift_craft_pwa_highscore_v3';

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          material: MATERIALS.includes(parsed.material) ? parsed.material : 'wood',
          difficulty: DIFFICULTIES.includes(parsed.difficulty) ? parsed.difficulty : 'medium',
          hapticLevel: Number.isInteger(parsed.hapticLevel) ? parsed.hapticLevel : 2,
          soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
          language: parsed.language === 'en' ? 'en' : 'pl'
        };
      }
    } catch (_) {}
    return { material: 'wood', difficulty: 'medium', hapticLevel: 2, soundEnabled: true, language: 'pl' };
  }

  function saveSettings() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (_) {}
  }

  function loadHighScore() {
    try { return parseInt(localStorage.getItem(HIGHSCORE_KEY) || '0', 10) || 0; } catch (_) { return 0; }
  }

  function saveHighScore(val) {
    try {
      if (val > loadHighScore()) localStorage.setItem(HIGHSCORE_KEY, String(val));
    } catch (_) {}
  }

  let settings = loadSettings();

  // --- Procedural Web Audio Synthesizer (iOS Safari safe) ---
  let audioCtx = null;
  function unlockAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freqStart, freqEnd, durationSec, type = 'sine', gainPeak = 0.14) {
    if (!settings.soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
    }
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }

  function playNoise(durationSec, filterFreq, filterType = 'bandpass', gainPeak = 0.2) {
    if (!settings.soundEnabled || !audioCtx) return;
    const sampleCount = Math.floor(audioCtx.sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, sampleCount, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) data[i] = Math.random() * 2 - 1;

    const src = audioCtx.createBufferSource();
    src.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, audioCtx.currentTime);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(gainPeak, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start();
  }

  const Sound = {
    move() {
      const map = { wood: [260, 220, 'triangle'], glass: [1250, 1400, 'sine'], stone: [165, 130, 'triangle'], metal: [640, 600, 'sine'] };
      const [f1, f2, t] = map[settings.material];
      playTone(f1, f2, 0.032, t, 0.09);
    },
    rotate() {
      const map = { wood: [320, 460, 'triangle'], glass: [1450, 1900, 'sine'], stone: [210, 290, 'triangle'], metal: [820, 1120, 'sine'] };
      const [f1, f2, t] = map[settings.material];
      playTone(f1, f2, 0.05, t, 0.11);
    },
    lock() {
      if (settings.material === 'wood') { playTone(150, 95, 0.09, 'triangle', 0.22); }
      else if (settings.material === 'glass') { playTone(1850, 2300, 0.08, 'sine', 0.14); }
      else if (settings.material === 'stone') { playTone(95, 55, 0.10, 'sawtooth', 0.16); playNoise(0.08, 400, 'lowpass', 0.18); }
      else { playTone(520, 480, 0.12, 'triangle', 0.15); playTone(1180, 1140, 0.10, 'sine', 0.10); }
    },
    bomb() {
      playNoise(0.50, 220, 'lowpass', 0.40);
      playTone(115, 28, 0.48, 'sawtooth', 0.30);
    },
    nut() {
      [392.0, 523.25, 659.25].forEach((f, idx) => {
        setTimeout(() => playTone(f, f * 1.15, 0.12, 'triangle', 0.16), idx * 45);
      });
    },
    lineClear(count) {
      const dur = Math.min(0.45, 0.24 + (count - 1) * 0.06);
      if (settings.material === 'wood') {
        playNoise(dur, 900, 'bandpass', 0.26);
        playTone(190, 340, dur * 0.8, 'triangle', 0.14);
      } else if (settings.material === 'glass') {
        playNoise(dur * 0.9, 3600, 'highpass', 0.24);
        playTone(2500, 3800, 0.14, 'sine', 0.15);
      } else if (settings.material === 'stone') {
        playNoise(dur, 320, 'lowpass', 0.30);
        playTone(80, 42, dur, 'sawtooth', 0.18);
      } else {
        playNoise(dur, 2200, 'bandpass', 0.22);
        playTone(440, 390, dur * 0.9, 'triangle', 0.16);
      }
    },
    levelUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => playTone(f, f * 1.02, 0.14, 'triangle', 0.18), idx * 80);
      });
    },
    gameOver() {
      playTone(320, 110, 0.42, 'sawtooth', 0.16);
    }
  };

  // --- Haptics & Screen Shake ---
  let shakeAmp = 0;
  function triggerHaptic(type) {
    const lvl = settings.hapticLevel;
    if (lvl === 0) return;
    const scale = lvl === 1 ? 0.5 : lvl === 2 ? 0.8 : 1.0;
    const msMap = { tick: 10, lock: 20, clear: 45, full: 95, bomb: 135 };
    const ms = Math.round((msMap[type] || 15) * scale);
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
    if (type === 'clear' || type === 'full' || type === 'bomb') {
      const amp = type === 'bomb' ? 11 : (type === 'full' ? 7 : 3.5);
      shakeAmp = Math.max(shakeAmp, amp * scale);
    }
  }

  // --- Pattern Generator (20 cols, difficulty-adjusted min rift width) ---
  function enforcePlayability(rawSpans, minWidth) {
    const minOverlap = Math.max(2, minWidth - 1);
    const maxLeft = Math.max(1, COLS - minWidth - 1);
    const res = [];
    for (let i = 0; i < rawSpans.length; i++) {
      let [l, r] = rawSpans[i];
      l = Math.max(1, Math.min(maxLeft, l));
      r = Math.max(l + minWidth - 1, Math.min(COLS - 2, r));
      if (i > 0) {
        const [pl, pr] = res[i - 1];
        const ovL = Math.max(l, pl);
        const ovR = Math.min(r, pr);
        if (ovR - ovL + 1 < minOverlap) {
          const mid = Math.floor((pl + pr) / 2);
          const half = Math.floor(minOverlap / 2);
          l = Math.max(1, Math.min(l, mid - half));
          r = Math.min(COLS - 2, Math.max(r, l + minWidth - 1, mid + half));
        }
        if (l < pl - 2) l = pl - 2;
        if (r > pr + 2) r = pr + 2;
        if (r - l + 1 < minWidth) {
          r = Math.min(COLS - 2, l + minWidth - 1);
          if (r - l + 1 < minWidth) l = Math.max(1, r - minWidth + 1);
        }
      }
      res.push([l, r]);
    }
    return res;
  }

  function generatePattern(height, genIndex, minWidth = 4, excludeKind = null) {
    const clampedMinW = Math.max(3, Math.min(6, minWidth));
    const pool = PATTERNS.filter((k) => k !== excludeKind);
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const spans = [];
    const center = 9 + Math.floor(Math.random() * 3) - 1;

    if (kind === 'canyon') {
      let c = center;
      let drift = Math.random() < 0.5 ? 0.35 : -0.35;
      const funnel = Math.max(4, Math.round(height * 0.22));
      let curW = clampedMinW;
      for (let i = 0; i < height; i++) {
        if (i < funnel) {
          curW = Math.max(clampedMinW, Math.round(14 - (i / funnel) * (14 - clampedMinW - 1)));
        } else {
          if (i % 5 === 0) curW = clampedMinW + Math.floor(Math.random() * 2);
          if (Math.random() < 0.26) drift = Math.random() * 1.1 - 0.55;
          c += drift;
          if (c < 4) { c = 4; drift = Math.abs(drift); }
          if (c > 15) { c = 15; drift = -Math.abs(drift); }
        }
        const l = Math.max(1, Math.min(COLS - clampedMinW - 1, Math.round(c) - Math.floor(curW / 2)));
        spans.push([l, Math.min(COLS - 2, Math.max(l + clampedMinW - 1, l + curW - 1))]);
      }
    } else {
      const phase = Math.random() * 0.6;
      for (let i = 0; i < height; i++) {
        const p = i / Math.max(1, height - 1);
        let hw = 3;
        let shift = 0;
        if (kind === 'car') {
          if (p < 0.14) hw = Math.round(6 - (p / 0.14) * 3);
          else if (p < 0.26) hw = 2;
          else if (p < 0.42) hw = 4;
          else if (p < 0.50) hw = 3;
          else if (p < 0.74) hw = 5;
          else if (p < 0.88) hw = 4;
          else hw = 2;
        } else if (kind === 'cat') {
          if (p < 0.14) hw = Math.round(6 - (p / 0.14) * 3);
          else if (p < 0.25) hw = 4;
          else if (p < 0.40) hw = 3;
          else if (p < 0.48) hw = 2;
          else if (p < 0.78) hw = 5;
          else if (p < 0.90) hw = 4;
          else hw = 2;
          if (p > 0.78) shift = 1;
        } else if (kind === 'rocket') {
          if (p < 0.15) hw = Math.round(6 - (p / 0.15) * 4);
          else if (p < 0.30) hw = Math.round(2 + ((p - 0.15) / 0.15) * 2);
          else if (p < 0.70) hw = 3;
          else if (p < 0.88) hw = Math.round(3 + ((p - 0.70) / 0.18) * 3);
          else hw = 2;
        } else if (kind === 'tree') {
          if (p < 0.14) hw = Math.round(6 - (p / 0.14) * 4);
          else if (p < 0.36) hw = Math.round(2 + ((p - 0.14) / 0.22) * 3);
          else if (p < 0.44) hw = 2;
          else if (p < 0.68) hw = Math.round(2 + ((p - 0.44) / 0.24) * 4);
          else hw = 2;
        } else {
          const wave = Math.abs(Math.sin(p * Math.PI + phase));
          hw = Math.max(2, Math.min(6, Math.round(2 + (1 - wave) * 4)));
        }
        spans.push([center - hw + shift, center + hw + shift]);
      }
    }

    const smoothed = enforcePlayability(spans, clampedMinW);
    const cellVal = genIndex + 1;
    const rows = smoothed.map(([l, r]) => {
      const arr = new Uint8Array(COLS);
      for (let c = 0; c < COLS; c++) {
        arr[c] = (c >= l && c <= r) ? CELL_EMPTY : cellVal;
      }
      return arr;
    });
    return { kind, rows };
  }

  // --- Piece Helpers ---
  function getRotatedCells(type, rotation) {
    const base = PIECES[type];
    if (type === 'O2' || type === 'O3' || type === 'PLUS' || type === 'BOMB' || type === 'NUT') return base;
    const steps = ((rotation % 4) + 4) % 4;
    return base.map(([x, y]) => {
      let rx = x, ry = y;
      for (let s = 0; s < steps; s++) {
        const nx = -ry;
        const ny = rx;
        rx = nx; ry = ny;
      }
      return [rx, ry];
    });
  }

  function pieceCells(piece) {
    return getRotatedCells(piece.type, piece.rotation).map(([dx, dy]) => [piece.x + dx, piece.y + dy]);
  }

  // --- Game State ---
  let board = [];
  let activePiece = null;
  let ghostY = 0;
  let nextPieceType = 'I3';
  let pieceBag = [];
  let pendingRiseRows = [];
  let score = 0;
  let highScore = loadHighScore();
  let level = 1;
  let targetGen = 0;
  let initialTargetCount = 1;
  let piecesSinceLastPlus = 0;
  let piecesSinceLastSpecial = 0;
  let nextSpecialTarget = 20;
  let elapsedSec = 0;
  let isPaused = false;
  let isGameOver = false;
  let currentPattern = 'canyon';
  let fastDropActive = false;
  let particles = [];
  let flashRows = [];
  let shockwaves = [];
  let floatingTexts = [];
  let bonusTimer = 0;

  function getDiffCfg() {
    return DIFFICULTY_CONFIG[settings.difficulty] || DIFFICULTY_CONFIG.medium;
  }

  function pickNextSpecialTarget(cfg) {
    const minGap = Math.max(10, Math.floor((cfg.specialMaxGap * 6) / 10));
    return minGap + Math.floor(Math.random() * (cfg.specialMaxGap - minGap + 1));
  }

  function drawNextPiece() {
    const cfg = getDiffCfg();
    piecesSinceLastSpecial++;
    piecesSinceLastPlus++;

    // Guarantee Bomb or Seed at least once every 20 / 25 / 30 pieces
    if (piecesSinceLastSpecial >= Math.min(nextSpecialTarget, cfg.specialMaxGap)) {
      piecesSinceLastSpecial = 0;
      nextSpecialTarget = pickNextSpecialTarget(cfg);
      return Math.random() < 0.5 ? 'BOMB' : 'NUT';
    }

    // Cap PLUS cross to at most once every 35 / 30 / 25 pieces
    if (piecesSinceLastPlus >= cfg.plusMinGap && Math.random() < 0.25) {
      piecesSinceLastPlus = 0;
      return 'PLUS';
    }

    if (pieceBag.length === 0) {
      pieceBag = [...STANDARD_WITHOUT_PLUS];
      for (let i = pieceBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pieceBag[i], pieceBag[j]] = [pieceBag[j], pieceBag[i]];
      }
    }
    return pieceBag.shift();
  }

  function countCellsOfGen(gen) {
    const targetVal = gen + 1;
    let count = 0;
    for (let r = 0; r < ROWS; r++) {
      const row = board[r];
      for (let c = 0; c < COLS; c++) {
        if (row[c] === targetVal) count++;
      }
    }
    for (const rArr of pendingRiseRows) {
      for (let c = 0; c < COLS; c++) {
        if (rArr[c] === targetVal) count++;
      }
    }
    return count;
  }

  function collides(testBoard, piece) {
    for (const [cx, cy] of pieceCells(piece)) {
      if (cx < 0 || cx >= COLS || cy >= ROWS) return true;
      if (cy >= 0 && testBoard[cy][cx] !== CELL_EMPTY) return true;
    }
    return false;
  }

  function computeGhostY(testBoard, piece) {
    let ty = piece.y;
    while (!collides(testBoard, { ...piece, y: ty + 1 })) ty++;
    return ty;
  }

  function spawnFloatingText(gridX, gridY, text, color) {
    floatingTexts.push({
      x: gridX,
      y: gridY,
      vy: -2.6,
      life: 1.15,
      maxLife: 1.15,
      text,
      color
    });
  }

  function startNewGame() {
    const cfg = getDiffCfg();
    pieceBag = [];
    pendingRiseRows = [];
    particles = [];
    flashRows = [];
    shockwaves = [];
    floatingTexts = [];
    fastDropActive = false;
    score = 0;
    level = 1;
    targetGen = 0;
    piecesSinceLastPlus = 0;
    piecesSinceLastSpecial = 0;
    nextSpecialTarget = pickNextSpecialTarget(cfg);
    elapsedSec = 0;
    isPaused = false;
    isGameOver = false;
    hideBonus();
    hideOverlayModal();

    board = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
    const gen = generatePattern(cfg.initialHeight, 0, cfg.minRiftWidth);
    currentPattern = gen.kind;
    const startRow = ROWS - gen.rows.length;
    for (let i = 0; i < gen.rows.length; i++) {
      board[startRow + i] = new Uint8Array(gen.rows[i]);
    }
    initialTargetCount = Math.max(1, countCellsOfGen(0));

    const first = drawNextPiece();
    nextPieceType = drawNextPiece();
    activePiece = { type: first, x: Math.floor(COLS / 2) - 1, y: 1, rotation: 0, gen: 1 };
    ghostY = computeGhostY(board, activePiece);
    updateHud();
    drawNextPreview();
  }

  function moveHorizontal(dx) {
    if (isPaused || isGameOver || !activePiece) return false;
    const moved = { ...activePiece, x: activePiece.x + dx };
    if (!collides(board, moved)) {
      activePiece = moved;
      ghostY = computeGhostY(board, activePiece);
      Sound.move();
      triggerHaptic('tick');
      return true;
    }
    return false;
  }

  function rotatePiece() {
    if (isPaused || isGameOver || !activePiece) return;
    const nextRot = (activePiece.rotation + 1) % 4;
    for (const kick of [0, -1, 1, -2, 2]) {
      const cand = { ...activePiece, x: activePiece.x + kick, rotation: nextRot };
      if (!collides(board, cand)) {
        activePiece = cand;
        ghostY = computeGhostY(board, activePiece);
        Sound.rotate();
        triggerHaptic('tick');
        return;
      }
    }
  }

  function riseOneRow() {
    if (pendingRiseRows.length === 0) return;
    const nextRow = pendingRiseRows.shift();
    board.shift();
    board.push(new Uint8Array(nextRow));
    if (activePiece && collides(board, activePiece)) {
      const lifted = { ...activePiece, y: Math.max(0, activePiece.y - 1) };
      if (!collides(board, lifted)) activePiece = lifted;
    }
  }

  function hardDrop() {
    if (isPaused || isGameOver || !activePiece) return;
    while (!collides(board, { ...activePiece, y: activePiece.y + 1 })) {
      activePiece.y += 1;
      if (pendingRiseRows.length > 0) {
        riseOneRow();
        if (collides(board, { ...activePiece, y: activePiece.y + 1 })) break;
      }
    }
    ghostY = activePiece.y;
    lockActivePiece();
  }

  function stepDown() {
    if (!activePiece) return;
    if (pendingRiseRows.length > 0) riseOneRow();
    const dropped = { ...activePiece, y: activePiece.y + 1 };
    if (!collides(board, dropped)) {
      activePiece = dropped;
      ghostY = computeGhostY(board, activePiece);
    } else {
      lockActivePiece();
    }
  }

  function lockActivePiece() {
    if (!activePiece) return;
    const t = I18N[settings.language];
    const pal = PALETTES[settings.material];
    const cfg = getDiffCfg();

    if (activePiece.type === 'BOMB') {
      // 2x blast area: diameter 7 blocks (radius^2 = 12.25)
      const cx = activePiece.x + 0.5;
      const cy = activePiece.y + 0.5;
      let destroyed = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const dx = c - cx;
          const dy = r - cy;
          if (dx * dx + dy * dy <= BOMB_RADIUS_SQ && board[r][c] !== CELL_EMPTY) {
            board[r][c] = CELL_EMPTY;
            destroyed++;
            spawnCellBurst(c, r, settings.material, 2);
          }
        }
      }
      const pts = destroyed * 2;
      score += pts;
      shockwaves.push({ x: cx + 0.5, y: cy + 0.5, radius: 0.5, maxRadius: 4.2, life: 0.48, maxLife: 0.48, color: '#FF6B35' });
      Sound.bomb();
      triggerHaptic('bomb');
      spawnFloatingText(cx + 0.5, cy, `${t.bombTitle} +${pts}`, '#FF9F1C');
    } else if (activePiece.type === 'NUT') {
      // Unchanged: diameter 5 blocks (radius^2 = 6.0)
      const cx = activePiece.x + 0.5;
      const cy = activePiece.y + 0.5;
      const fillVal = activePiece.gen + 1;
      let filled = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const dx = c - cx;
          const dy = r - cy;
          if (dx * dx + dy * dy <= NUT_RADIUS_SQ && board[r][c] === CELL_EMPTY) {
            board[r][c] = fillVal;
            filled++;
            spawnCellBurst(c, r, 'wood', 2);
          }
        }
      }
      const pts = filled * 2;
      score += pts;
      shockwaves.push({ x: cx + 0.5, y: cy + 0.5, radius: 0.4, maxRadius: 3.1, life: 0.42, maxLife: 0.42, color: '#FFD166' });
      Sound.nut();
      triggerHaptic('clear');
      spawnFloatingText(cx + 0.5, cy, `${t.nutTitle} +${pts}`, '#FFE066');
    } else {
      const cellVal = activePiece.gen + 1;
      for (const [cx, cy] of pieceCells(activePiece)) {
        if (cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS) {
          board[cy][cx] = cellVal;
        }
      }
      Sound.lock();
      triggerHaptic('lock');
    }

    // Check completed rows
    const fullRows = [];
    for (let r = 0; r < ROWS; r++) {
      let full = true;
      for (let c = 0; c < COLS; c++) {
        if (board[r][c] === CELL_EMPTY) { full = false; break; }
      }
      if (full) fullRows.push(r);
    }

    if (fullRows.length > 0) {
      const n = fullRows.length;
      const gained = (10 * n * (n + 1)) / 2;
      score += gained;

      for (const r of fullRows) {
        flashRows.push({ row: r, progress: 0, material: settings.material });
        spawnRowParticles(r, settings.material);
      }

      const fullSet = new Set(fullRows);
      const remaining = board.filter((_, idx) => !fullSet.has(idx));
      while (remaining.length < ROWS) remaining.unshift(new Uint8Array(COLS));
      board = remaining;

      Sound.lineClear(n);
      triggerHaptic('clear');
      const midRow = fullRows[Math.floor(fullRows.length / 2)];
      spawnFloatingText(COLS / 2, midRow, `+${gained}`, pal.accent);
      if (n >= 2) showBonus(t.combo(n, gained));
    }

    // Full board clear bonus (+300 pts)
    const isBoardEmpty = board.every((row) => row.every((cell) => cell === CELL_EMPTY));
    if (isBoardEmpty && pendingRiseRows.length === 0) {
      score += 300;
      showBonus(t.fullClear);
      spawnFloatingText(COLS / 2, ROWS / 2, '+300', '#FFE066');
    }

    // Level Progression: have all blocks of targetGen disappeared? (speed stays constant)
    const remainingTarget = countCellsOfGen(targetGen);
    if (remainingTarget === 0) {
      level += 1;
      targetGen = level - 1;
      const gen = generatePattern(cfg.risingHeight, targetGen, cfg.minRiftWidth, currentPattern);
      currentPattern = gen.kind;
      pendingRiseRows = gen.rows;
      initialTargetCount = Math.max(1, countCellsOfGen(targetGen));
      Sound.levelUp();
      triggerHaptic('full');
      showBonus(t.levelUp(level));
    }

    if (score > highScore) {
      highScore = score;
      saveHighScore(highScore);
    }

    const spawned = {
      type: nextPieceType,
      x: Math.floor(COLS / 2) - 1,
      y: 1,
      rotation: 0,
      gen: level
    };
    nextPieceType = drawNextPiece();
    drawNextPreview();

    if (collides(board, spawned)) {
      activePiece = null;
      isGameOver = true;
      Sound.gameOver();
      showGameOverModal();
    } else {
      activePiece = spawned;
      ghostY = computeGhostY(board, activePiece);
    }
    updateHud();
  }

  // --- Particles & Effects ---
  function spawnCellBurst(col, row, material, count) {
    if (particles.length > 380) return;
    for (let i = 0; i < count; i++) {
      const x = col + 0.2 + Math.random() * 0.6;
      const y = row + 0.2 + Math.random() * 0.6;
      if (material === 'wood') {
        const isSpark = i === count - 1;
        particles.push({
          x, y,
          vx: (Math.random() - 0.5) * (isSpark ? 6 : 3),
          vy: -(2.5 + Math.random() * (isSpark ? 8 : 4.5)),
          size: isSpark ? 0.25 : 0.48 + Math.random() * 0.35,
          life: 0.42 + Math.random() * 0.4, maxLife: 0.85,
          rot: 0, vRot: 0, material, variant: isSpark ? 1 : 0
        });
      } else if (material === 'glass') {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.5 + Math.random() * 7;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 2.2,
          size: 0.32 + Math.random() * 0.4,
          life: 0.5 + Math.random() * 0.4, maxLife: 0.95,
          rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 9,
          material, variant: i % 2
        });
      } else if (material === 'stone') {
        const isDust = i === 0;
        particles.push({
          x, y,
          vx: (Math.random() - 0.5) * (isDust ? 4 : 6),
          vy: isDust ? -1 - Math.random() * 2 : -2.2 + Math.random() * 2.8,
          size: isDust ? 0.65 + Math.random() * 0.45 : 0.32 + Math.random() * 0.32,
          life: 0.48 + Math.random() * 0.45, maxLife: 0.95,
          rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 5,
          material, variant: isDust ? 1 : 0
        });
      } else {
        const isSpark = i === 1;
        particles.push({
          x, y,
          vx: (Math.random() - 0.5) * (isSpark ? 7.5 : 2),
          vy: isSpark ? -2.8 - Math.random() * 3.8 : 1.4 + Math.random() * 3.6,
          size: isSpark ? 0.22 : 0.38 + Math.random() * 0.32,
          life: 0.5 + Math.random() * 0.45, maxLife: 1.0,
          rot: 0, vRot: 0, material, variant: isSpark ? 1 : 0
        });
      }
    }
  }

  function spawnRowParticles(row, material) {
    const perCell = material === 'metal' ? 2 : 3;
    for (let col = 0; col < COLS; col++) {
      spawnCellBurst(col, row, material, perCell);
    }
  }

  function updateEffects(dt) {
    if (shakeAmp > 0.1) shakeAmp *= Math.pow(0.05, dt);
    else shakeAmp = 0;

    for (let i = flashRows.length - 1; i >= 0; i--) {
      flashRows[i].progress += dt * 3.4;
      if (flashRows[i].progress >= 1) flashRows.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) { shockwaves.splice(i, 1); continue; }
      const p = 1 - s.life / s.maxLife;
      s.radius = 0.4 + (s.maxRadius - 0.4) * (1 - Math.pow(1 - p, 2));
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
      ft.y += ft.vy * dt;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      const g = p.material === 'wood' ? -3.5
        : p.material === 'glass' ? 22
        : p.material === 'stone' ? (p.variant === 1 ? 1.5 : 26)
        : 15;
      const drag = (p.material === 'stone' && p.variant === 1) ? 0.94 : 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy += g * dt;
      p.rot += p.vRot * dt;
    }
  }

  // --- Offscreen Procedural Sprite Cache ---
  const spriteCache = new Map();

  function getTileSprite(material, gen, isActive, pxSize) {
    const sz = Math.max(8, Math.round(pxSize));
    const shadeIdx = gen % MATERIAL_SHADES[material].length;
    const key = `${material}_${shadeIdx}_${isActive ? 1 : 0}_${sz}`;
    if (spriteCache.has(key)) return spriteCache.get(key);

    const off = document.createElement('canvas');
    off.width = sz;
    off.height = sz;
    const c = off.getContext('2d');

    const pal = PALETTES[material];
    const shade = MATERIAL_SHADES[material][shadeIdx];
    const fill = isActive ? pal.activeFill : shade.fill;
    const light = isActive ? pal.activeLight : shade.light;
    const dark = isActive ? pal.activeDark : shade.dark;
    const grain = shade.grain;

    const bevel = Math.max(2, sz * 0.17);
    const r = Math.max(1.5, sz * 0.12);

    c.beginPath();
    c.roundRect(0.5, 0.5, sz - 1, sz - 1, r);
    c.fillStyle = fill;
    c.fill();

    const innerGrad = c.createLinearGradient(0, 0, sz, sz);
    innerGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
    innerGrad.addColorStop(0.55, 'rgba(255,255,255,0)');
    innerGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
    c.fillStyle = innerGrad;
    c.fill();

    c.save();
    c.clip();

    if (material === 'wood') {
      c.strokeStyle = grain;
      c.globalAlpha = 0.34;
      c.lineWidth = Math.max(1, sz * 0.06);
      for (let g = 0.22; g <= 0.82; g += 0.22) {
        c.beginPath();
        c.moveTo(0, sz * g);
        c.bezierCurveTo(sz * 0.35, sz * (g - 0.08), sz * 0.65, sz * (g + 0.08), sz, sz * g);
        c.stroke();
      }
      c.beginPath();
      c.ellipse(sz * 0.66, sz * 0.45, sz * 0.14, sz * 0.07, 0.2, 0, Math.PI * 2);
      c.stroke();
    } else if (material === 'glass') {
      c.strokeStyle = grain;
      c.globalAlpha = 0.42;
      c.lineWidth = Math.max(1, sz * 0.07);
      c.strokeRect(bevel, bevel, sz - bevel * 2, sz - bevel * 2);

      c.fillStyle = '#FFFFFF';
      c.globalAlpha = isActive ? 0.38 : 0.24;
      c.beginPath();
      c.moveTo(sz * 0.14, sz * 0.86);
      c.lineTo(sz * 0.86, sz * 0.14);
      c.lineTo(sz * 0.94, sz * 0.26);
      c.lineTo(sz * 0.26, sz * 0.94);
      c.closePath();
      c.fill();
    } else if (material === 'stone') {
      c.fillStyle = grain;
      c.globalAlpha = 0.42;
      const pts = [[0.26,0.30,0.06],[0.70,0.28,0.05],[0.45,0.62,0.07],[0.74,0.72,0.05],[0.28,0.74,0.04]];
      for (const [px, py, pr] of pts) {
        c.beginPath();
        c.arc(sz * px, sz * py, sz * pr, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = light;
      c.globalAlpha = 0.25;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(sz * 0.2, sz * 0.42);
      c.lineTo(sz * 0.42, sz * 0.48);
      c.lineTo(sz * 0.55, sz * 0.40);
      c.stroke();
    } else if (material === 'metal') {
      c.strokeStyle = grain;
      c.globalAlpha = 0.22;
      c.lineWidth = 1;
      for (let y = 3; y < sz - 2; y += 3) {
        c.beginPath();
        c.moveTo(2, y);
        c.lineTo(sz - 2, y);
        c.stroke();
      }
      c.fillStyle = dark;
      c.globalAlpha = 0.65;
      const inset = Math.max(3, sz * 0.22);
      const rr = Math.max(1, sz * 0.055);
      for (const [rx, ry] of [[inset, inset], [sz - inset, inset], [inset, sz - inset], [sz - inset, sz - inset]]) {
        c.beginPath();
        c.arc(rx, ry, rr, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.globalAlpha = 0.72;
    c.fillStyle = light;
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(sz, 0); c.lineTo(sz - bevel, bevel); c.lineTo(bevel, bevel);
    c.closePath();
    c.fill();

    c.globalAlpha = 0.45;
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(bevel, bevel); c.lineTo(bevel, sz - bevel); c.lineTo(0, sz);
    c.closePath();
    c.fill();

    c.globalAlpha = 0.80;
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(0, sz); c.lineTo(bevel, sz - bevel); c.lineTo(sz - bevel, sz - bevel); c.lineTo(sz, sz);
    c.closePath();
    c.fill();

    c.globalAlpha = 0.58;
    c.beginPath();
    c.moveTo(sz, 0); c.lineTo(sz, sz); c.lineTo(sz - bevel, sz - bevel); c.lineTo(sz - bevel, bevel);
    c.closePath();
    c.fill();

    c.restore();

    c.strokeStyle = isActive ? pal.activeGlow : dark;
    c.lineWidth = isActive ? 1.5 : 1.0;
    c.beginPath();
    c.roundRect(0.5, 0.5, sz - 1, sz - 1, r);
    c.stroke();

    if (spriteCache.size > 160) spriteCache.clear();
    spriteCache.set(key, off);
    return off;
  }

  // --- Rendering ---
  const boardCanvas = document.getElementById('boardCanvas');
  const ctx = boardCanvas.getContext('2d');
  const nextCanvas = document.getElementById('nextCanvas');
  const nextCtx = nextCanvas.getContext('2d');
  let cellSize = 16;
  let originX = 0;
  let originY = 0;

  function resizeBoard() {
    const wrap = boardCanvas.parentElement;
    const availW = wrap.clientWidth - 16;
    const availH = wrap.clientHeight - 8;
    const aspect = COLS / ROWS;
    let cssW = availH * aspect;
    let cssH = availH;
    if (cssW > availW) {
      cssW = availW;
      cssH = availW / aspect;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    boardCanvas.style.width = `${Math.floor(cssW)}px`;
    boardCanvas.style.height = `${Math.floor(cssH)}px`;
    boardCanvas.width = Math.floor(cssW * dpr);
    boardCanvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const frame = Math.max(5, cssW * 0.025);
    cellSize = Math.min((cssW - frame * 2) / COLS, (cssH - frame * 2) / ROWS);
    originX = (cssW - cellSize * COLS) / 2;
    originY = (cssH - cellSize * ROWS) / 2;
    spriteCache.clear();
  }

  function drawSpecialToken(targetCtx, type, left, top, width, height, nowMs) {
    const cx = left + width / 2;
    const cy = top + height / 2;
    const rad = Math.min(width, height) * 0.44;
    const pulse = 1 + Math.sin(nowMs * 0.008) * 0.06;

    targetCtx.save();
    if (type === 'BOMB') {
      const aura = targetCtx.createRadialGradient(cx, cy, rad * 0.2, cx, cy, rad * 1.35 * pulse);
      aura.addColorStop(0, 'rgba(255, 110, 40, 0.75)');
      aura.addColorStop(1, 'rgba(255, 60, 0, 0)');
      targetCtx.fillStyle = aura;
      targetCtx.beginPath();
      targetCtx.arc(cx, cy, rad * 1.35 * pulse, 0, Math.PI * 2);
      targetCtx.fill();

      const sphere = targetCtx.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, rad * 0.1, cx, cy, rad);
      sphere.addColorStop(0, '#5C6470');
      sphere.addColorStop(0.55, '#23272E');
      sphere.addColorStop(1, '#0D0F12');
      targetCtx.fillStyle = sphere;
      targetCtx.beginPath();
      targetCtx.arc(cx, cy, rad * 0.88, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.strokeStyle = '#FF7B3A';
      targetCtx.lineWidth = 1.6;
      targetCtx.stroke();

      targetCtx.strokeStyle = '#D9B382';
      targetCtx.lineWidth = 2;
      targetCtx.beginPath();
      targetCtx.moveTo(cx + rad * 0.45, cy - rad * 0.55);
      targetCtx.quadraticCurveTo(cx + rad * 0.78, cy - rad * 0.95, cx + rad * 0.92, cy - rad * 0.72);
      targetCtx.stroke();

      targetCtx.fillStyle = (Math.floor(nowMs / 80) % 2 === 0) ? '#FFF3B0' : '#FF5400';
      targetCtx.beginPath();
      targetCtx.arc(cx + rad * 0.92, cy - rad * 0.72, rad * 0.22 * pulse, 0, Math.PI * 2);
      targetCtx.fill();
    } else {
      const aura = targetCtx.createRadialGradient(cx, cy, rad * 0.2, cx, cy, rad * 1.35 * pulse);
      aura.addColorStop(0, 'rgba(255, 214, 102, 0.65)');
      aura.addColorStop(1, 'rgba(255, 180, 40, 0)');
      targetCtx.fillStyle = aura;
      targetCtx.beginPath();
      targetCtx.arc(cx, cy, rad * 1.35 * pulse, 0, Math.PI * 2);
      targetCtx.fill();

      const bodyGrad = targetCtx.createRadialGradient(cx - rad * 0.25, cy, rad * 0.1, cx, cy + rad * 0.1, rad * 0.85);
      bodyGrad.addColorStop(0, '#F5C278');
      bodyGrad.addColorStop(0.6, '#C47D35');
      bodyGrad.addColorStop(1, '#784414');
      targetCtx.fillStyle = bodyGrad;
      targetCtx.beginPath();
      targetCtx.ellipse(cx, cy + rad * 0.14, rad * 0.68, rad * 0.76, 0, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.strokeStyle = '#FFE4A3';
      targetCtx.lineWidth = 1.4;
      targetCtx.stroke();

      targetCtx.fillStyle = '#593111';
      targetCtx.beginPath();
      targetCtx.ellipse(cx, cy - rad * 0.36, rad * 0.78, rad * 0.34, 0, Math.PI, Math.PI * 2);
      targetCtx.fill();
      targetCtx.fillRect(cx - rad * 0.78, cy - rad * 0.38, rad * 1.56, rad * 0.18);

      targetCtx.strokeStyle = '#593111';
      targetCtx.lineWidth = 2.2;
      targetCtx.beginPath();
      targetCtx.moveTo(cx, cy - rad * 0.68);
      targetCtx.lineTo(cx + rad * 0.18, cy - rad * 0.92);
      targetCtx.stroke();
    }
    targetCtx.restore();
  }

  function render(nowMs) {
    const pal = PALETTES[settings.material];
    const cssW = boardCanvas.clientWidth;
    const cssH = boardCanvas.clientHeight;
    if (cssW <= 0 || cssH <= 0) return;

    ctx.save();
    if (shakeAmp > 0.2) {
      ctx.translate((Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp);
    }

    // 1. Outer frame
    const frameGrad = ctx.createLinearGradient(0, 0, cssW, cssH);
    frameGrad.addColorStop(0, pal.frameOuter);
    frameGrad.addColorStop(0.5, pal.frameInner);
    frameGrad.addColorStop(1, pal.frameOuter);
    ctx.fillStyle = frameGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // 2. Recessed pit
    const gridW = cellSize * COLS;
    const gridH = cellSize * ROWS;
    ctx.fillStyle = pal.boardVoid;
    ctx.fillRect(originX, originY, gridW, gridH);

    for (let c = 0; c < COLS; c++) {
      ctx.fillStyle = (c % 2 === 0) ? pal.pitSlatA : pal.pitSlatB;
      ctx.fillRect(originX + c * cellSize, originY, cellSize, gridH);
    }

    ctx.strokeStyle = pal.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      const x = originX + c * cellSize;
      ctx.moveTo(x, originY);
      ctx.lineTo(x, originY + gridH);
    }
    for (let r = 5; r < ROWS; r += 5) {
      const y = originY + r * cellSize;
      ctx.moveTo(originX, y);
      ctx.lineTo(originX + gridW, y);
    }
    ctx.stroke();

    const topShadow = ctx.createLinearGradient(0, originY, 0, originY + cellSize * 1.4);
    topShadow.addColorStop(0, 'rgba(0,0,0,0.55)');
    topShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topShadow;
    ctx.fillRect(originX, originY, gridW, cellSize * 1.4);

    // 3. Static board cells
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const spritePx = cellSize * dpr;
    for (let r = 0; r < ROWS; r++) {
      const row = board[r];
      for (let c = 0; c < COLS; c++) {
        const val = row[c];
        if (val !== CELL_EMPTY) {
          const gen = val - 1;
          const sprite = getTileSprite(settings.material, gen, false, spritePx);
          ctx.drawImage(sprite, originX + c * cellSize, originY + r * cellSize, cellSize, cellSize);
        }
      }
    }

    // 4. Ghost piece, special radius preview & Active piece (NO aiming beam)
    if (activePiece && !isGameOver) {
      const cells = pieceCells(activePiece);

      const ghost = { ...activePiece, y: ghostY };
      for (const [cx, cy] of pieceCells(ghost)) {
        if (cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS) {
          const x = originX + cx * cellSize + 1;
          const y = originY + cy * cellSize + 1;
          ctx.fillStyle = pal.ghostFill;
          ctx.fillRect(x, y, cellSize - 2, cellSize - 2);
          ctx.strokeStyle = pal.ghostStroke;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(x, y, cellSize - 2, cellSize - 2);
        }
      }

      // Dashed circle preview: 7-block diameter for BOMB, 5-block diameter for NUT
      if (activePiece.type === 'BOMB' || activePiece.type === 'NUT') {
        const gcx = originX + (activePiece.x + 1) * cellSize;
        const gcy = originY + (ghostY + 1) * cellSize;
        const previewR = (activePiece.type === 'BOMB' ? 3.5 : 2.5) * cellSize;
        ctx.save();
        ctx.strokeStyle = activePiece.type === 'BOMB'
          ? 'rgba(255, 110, 50, 0.72)'
          : 'rgba(255, 224, 102, 0.75)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(gcx, gcy, previewR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (activePiece.type === 'BOMB' || activePiece.type === 'NUT') {
        drawSpecialToken(
          ctx,
          activePiece.type,
          originX + activePiece.x * cellSize,
          originY + activePiece.y * cellSize,
          cellSize * 2,
          cellSize * 2,
          nowMs
        );
      } else {
        const activeSprite = getTileSprite(settings.material, activePiece.gen, true, spritePx);
        for (const [cx, cy] of cells) {
          if (cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS) {
            ctx.drawImage(activeSprite, originX + cx * cellSize, originY + cy * cellSize, cellSize, cellSize);
          }
        }
      }
    }

    // 5. Row explosion flashes
    for (const f of flashRows) {
      const a = Math.max(0, 1 - f.progress);
      const y = originY + f.row * cellSize;
      if (f.material === 'wood') {
        ctx.fillStyle = `rgba(255, 145, 35, ${a * 0.92})`;
        ctx.fillRect(originX, y - cellSize * 0.15, gridW, cellSize * 1.3);
      } else if (f.material === 'glass') {
        ctx.fillStyle = `rgba(224, 249, 255, ${a * 0.78})`;
        ctx.fillRect(originX, y, gridW, cellSize);
        ctx.strokeStyle = `rgba(255,255,255,${a})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(originX, y + cellSize * 0.5);
        for (let i = 1; i <= COLS; i++) {
          ctx.lineTo(originX + i * cellSize, y + cellSize * (i % 2 === 0 ? 0.15 : 0.85));
        }
        ctx.stroke();
      } else if (f.material === 'stone') {
        ctx.fillStyle = `rgba(214, 207, 199, ${a * 0.68})`;
        ctx.fillRect(originX, y, gridW, cellSize);
      } else {
        ctx.fillStyle = `rgba(255, 145, 35, ${a * 0.92})`;
        ctx.fillRect(originX, y - cellSize * 0.1, gridW, cellSize * 1.2);
      }
    }

    // 6. Radial Shockwaves
    for (const s of shockwaves) {
      const a = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = 3 * a + 1;
      ctx.beginPath();
      ctx.arc(originX + s.x * cellSize, originY + s.y * cellSize, s.radius * cellSize, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Particles
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      const px = originX + p.x * cellSize;
      const py = originY + p.y * cellSize;
      const r = Math.max(2, p.size * cellSize);

      ctx.save();
      ctx.globalAlpha = a;
      if (p.material === 'wood') {
        ctx.fillStyle = p.variant === 1 ? '#FFF3B0' : (a > 0.5 ? '#FF9F1C' : '#D62828');
        ctx.beginPath();
        ctx.arc(px, py, r * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.material === 'glass') {
        ctx.translate(px, py);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.variant === 0 ? '#E0F7FF' : '#7DD3FC';
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.65, r * 0.7);
        ctx.lineTo(-r * 0.75, r * 0.35);
        ctx.closePath();
        ctx.fill();
      } else if (p.material === 'stone') {
        if (p.variant === 1) {
          ctx.globalAlpha = a * 0.45;
          ctx.fillStyle = '#A8A39D';
          ctx.beginPath();
          ctx.arc(px, py, r * (1.4 - a * 0.5), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.translate(px, py);
          ctx.rotate(p.rot);
          ctx.fillStyle = '#6B6F75';
          ctx.fillRect(-r * 0.5, -r * 0.4, r, r * 0.8);
        }
      } else {
        if (p.variant === 1) {
          ctx.fillStyle = '#FFF0A5';
          ctx.beginPath();
          ctx.arc(px, py, r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = a > 0.45 ? '#FF8C00' : '#C1121F';
          ctx.beginPath();
          ctx.ellipse(px, py, r * 0.4, r * 0.75, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 8. Floating Score Popups
    for (const ft of floatingTexts) {
      const a = Math.max(0, ft.life / ft.maxLife);
      const fx = originX + ft.x * cellSize;
      const fy = originY + ft.y * cellSize;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${Math.max(12, Math.round(cellSize * 0.85))}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(ft.text, fx + 1, fy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, fx, fy);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawNextPreview() {
    const w = nextCanvas.width;
    const h = nextCanvas.height;
    nextCtx.clearRect(0, 0, w, h);

    if (nextPieceType === 'BOMB' || nextPieceType === 'NUT') {
      drawSpecialToken(nextCtx, nextPieceType, 4, 4, w - 8, h - 8, performance.now());
      return;
    }

    const cells = PIECES[nextPieceType];
    const xs = cells.map((c) => c[0]);
    const ys = cells.map((c) => c[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const span = Math.max(5.2, maxX - minX + 1.4, maxY - minY + 1.4);
    const cSz = Math.min(w / span, h / span);
    const sx = (w - (maxX - minX + 1) * cSz) / 2;
    const sy = (h - (maxY - minY + 1) * cSz) / 2;

    const sprite = getTileSprite(settings.material, level, true, cSz);
    for (const [cx, cy] of cells) {
      const left = sx + (cx - minX) * cSz;
      const top = sy + (cy - minY) * cSz;
      nextCtx.drawImage(sprite, left, top, cSz, cSz);
    }
  }

  // --- UI & Theme Sync ---
  function applyTheme() {
    const pal = PALETTES[settings.material];
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--app-bg', pal.appBg);
    rootStyle.setProperty('--surface', pal.surface);
    rootStyle.setProperty('--surface-elevated', pal.surfaceElevated);
    rootStyle.setProperty('--accent', pal.accent);
    rootStyle.setProperty('--text-primary', pal.textPrimary);
    rootStyle.setProperty('--text-secondary', pal.textSecondary);
    rootStyle.setProperty('--btn-bg', pal.btnBg);
    rootStyle.setProperty('--btn-pressed', pal.btnPressed);
    rootStyle.setProperty('--btn-border', pal.btnBorder);
    document.getElementById('metaThemeColor').setAttribute('content', pal.appBg);
    spriteCache.clear();
    drawNextPreview();
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateHud() {
    const t = I18N[settings.language];
    document.getElementById('lblScore').textContent = t.score;
    document.getElementById('lblBest').textContent = t.best;
    document.getElementById('lblTime').textContent = t.time;
    document.getElementById('lblNext').textContent = t.next;
    document.getElementById('lblDrop').textContent = t.drop;
    document.getElementById('lblRotate').textContent = t.rotate;
    document.getElementById('valScore').textContent = String(score);
    document.getElementById('valBest').textContent = String(highScore);
    document.getElementById('valTime').textContent = formatTime(elapsedSec);
    document.getElementById('valMeta').textContent = `${t.level} ${level} • ${t.patterns[currentPattern]}`;
    document.getElementById('btnPause').textContent = isPaused ? '▶' : '⏸';

    const rem = countCellsOfGen(targetGen);
    const pct = Math.max(0, Math.min(100, Math.round((rem / initialTargetCount) * 100)));
    document.getElementById('waveBarFill').style.width = `${pct}%`;
  }

  function showBonus(msg) {
    const el = document.getElementById('bonusBanner');
    el.textContent = msg;
    el.classList.remove('hidden');
    bonusTimer = 2.2;
  }

  function hideBonus() {
    document.getElementById('bonusBanner').classList.add('hidden');
    bonusTimer = 0;
  }

  function showPauseModal() {
    const t = I18N[settings.language];
    document.getElementById('modalTitle').textContent = t.pause;
    document.getElementById('modalSubtitle').textContent = `${t.score}: ${score}`;
    const pBtn = document.getElementById('modalPrimaryBtn');
    const sBtn = document.getElementById('modalSecondaryBtn');
    pBtn.textContent = t.resume;
    pBtn.onclick = () => { isPaused = false; hideOverlayModal(); updateHud(); };
    sBtn.textContent = t.restart;
    sBtn.classList.remove('hidden');
    sBtn.onclick = () => { startNewGame(); };
    document.getElementById('overlayModal').classList.remove('hidden');
  }

  function showGameOverModal() {
    const t = I18N[settings.language];
    const isNewRec = score > 0 && score >= highScore;
    document.getElementById('modalTitle').textContent = t.gameOver;
    document.getElementById('modalSubtitle').textContent =
      `${t.finalScore}: ${score}
${t.time}: ${formatTime(elapsedSec)}` + (isNewRec ? `
${t.newRecord}` : '');
    const pBtn = document.getElementById('modalPrimaryBtn');
    const sBtn = document.getElementById('modalSecondaryBtn');
    pBtn.textContent = t.playAgain;
    pBtn.onclick = () => { startNewGame(); };
    sBtn.classList.add('hidden');
    document.getElementById('overlayModal').classList.remove('hidden');
  }

  function hideOverlayModal() {
    document.getElementById('overlayModal').classList.add('hidden');
  }

  function renderSettingsModal() {
    const t = I18N[settings.language];
    document.getElementById('lblSettingsTitle').textContent = t.settings;
    document.getElementById('lblMaterialSec').textContent = t.materialSec;
    document.getElementById('lblDiffSec').textContent = t.diffSec;
    document.getElementById('lblDiffHint').textContent = t.diffHints[settings.difficulty];
    document.getElementById('lblHapticsSec').textContent = t.hapticsSec;
    document.getElementById('lblSoundSec').textContent = t.soundSec;
    document.getElementById('lblSoundStatus').textContent = settings.soundEnabled ? t.soundOn : t.soundOff;
    document.getElementById('chkSound').checked = settings.soundEnabled;
    document.getElementById('lblLangSec').textContent = t.langSec;
    document.getElementById('lblAuthorSec').textContent = t.authorSec;
    document.getElementById('btnCloseSettings').textContent = t.close;

    // Materials
    const matGrid = document.getElementById('materialGrid');
    matGrid.innerHTML = '';
    for (const mat of MATERIALS) {
      const pal = PALETTES[mat];
      const [name, eff] = t.materials[mat];
      const div = document.createElement('div');
      div.className = `mat-option ${settings.material === mat ? 'selected' : ''}`;
      div.innerHTML = `
        <div class="mat-swatch" style="background:${pal.activeFill};border:1.5px solid ${pal.activeDark}"></div>
        <div><div class="mat-name">${name}</div><div class="mat-effect">${eff}</div></div>
      `;
      div.onclick = () => {
        settings.material = mat;
        saveSettings();
        applyTheme();
        renderSettingsModal();
      };
      matGrid.appendChild(div);
    }

    // Difficulty levels
    const diffRow = document.getElementById('diffRow');
    diffRow.innerHTML = '';
    for (const diff of DIFFICULTIES) {
      const btn = document.createElement('button');
      btn.className = `seg-btn ${settings.difficulty === diff ? 'selected' : ''}`;
      btn.textContent = t.difficulties[diff];
      btn.onclick = () => {
        settings.difficulty = diff;
        const cfg = getDiffCfg();
        nextSpecialTarget = Math.min(nextSpecialTarget, cfg.specialMaxGap);
        saveSettings();
        renderSettingsModal();
      };
      diffRow.appendChild(btn);
    }

    // Haptics
    const hapRow = document.getElementById('hapticRow');
    hapRow.innerHTML = '';
    t.haptics.forEach((label, idx) => {
      const btn = document.createElement('button');
      btn.className = `seg-btn ${settings.hapticLevel === idx ? 'selected' : ''}`;
      btn.textContent = label;
      btn.onclick = () => {
        settings.hapticLevel = idx;
        saveSettings();
        triggerHaptic('tick');
        renderSettingsModal();
      };
      hapRow.appendChild(btn);
    });

    // Language
    const langRow = document.getElementById('langRow');
    langRow.innerHTML = '';
    [['pl', 'Polski (PL)'], ['en', 'English (EN)']].forEach(([code, label]) => {
      const btn = document.createElement('button');
      btn.className = `seg-btn ${settings.language === code ? 'selected' : ''}`;
      btn.textContent = label;
      btn.onclick = () => {
        settings.language = code;
        saveSettings();
        updateHud();
        renderSettingsModal();
      };
      langRow.appendChild(btn);
    });
  }

  // --- Controls Wiring ---
  function bindRepeatButton(id, action) {
    const el = document.getElementById(id);
    let delayId = null, intId = null;
    const stop = () => {
      el.classList.remove('pressed');
      clearTimeout(delayId);
      clearInterval(intId);
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlockAudio();
      el.classList.add('pressed');
      action();
      delayId = setTimeout(() => { intId = setInterval(action, 62); }, 175);
    });
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);
    el.addEventListener('pointerleave', stop);
  }

  bindRepeatButton('btnLeft', () => moveHorizontal(-1));
  bindRepeatButton('btnRight', () => moveHorizontal(1));

  const btnDrop = document.getElementById('btnDrop');
  const stopDrop = () => { btnDrop.classList.remove('pressed'); fastDropActive = false; };
  btnDrop.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlockAudio();
    btnDrop.classList.add('pressed');
    fastDropActive = true;
  });
  btnDrop.addEventListener('pointerup', stopDrop);
  btnDrop.addEventListener('pointercancel', stopDrop);
  btnDrop.addEventListener('pointerleave', stopDrop);

  const btnRotate = document.getElementById('btnRotate');
  btnRotate.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlockAudio();
    btnRotate.classList.add('pressed');
    rotatePiece();
  });
  btnRotate.addEventListener('pointerup', () => btnRotate.classList.remove('pressed'));
  btnRotate.addEventListener('pointercancel', () => btnRotate.classList.remove('pressed'));

  // Unified board gesture detector: Drag (horizontal), Swipe down (Hard Drop), Double-Tap (Rotate)
  let pointerId = null;
  let downX = 0, downY = 0;
  let lastX = 0, lastY = 0;
  let accX = 0, accY = 0;
  let isDragging = false;
  let droppedThisGesture = false;
  let lastTapTime = 0, lastTapX = 0, lastTapY = 0;
  const TOUCH_SLOP = 10;
  const DOUBLE_TAP_MS = 320;
  const DOUBLE_TAP_DIST = 64;

  boardCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlockAudio();
    if (pointerId !== null) return;
    pointerId = e.pointerId;
    downX = lastX = e.clientX;
    downY = lastY = e.clientY;
    accX = 0;
    accY = 0;
    isDragging = false;
    droppedThisGesture = false;
  });

  boardCanvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointerId) return;
    e.preventDefault();
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    if (!isDragging) {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > TOUCH_SLOP) {
        isDragging = true;
        lastTapTime = 0;
      }
    }

    if (isDragging) {
      accX += dx;
      accY += dy;

      const stepPx = Math.max(9, cellSize * 1.1);
      while (Math.abs(accX) >= stepPx) {
        if (accX > 0) { moveHorizontal(1); accX -= stepPx; }
        else { moveHorizontal(-1); accX += stepPx; }
        accY = 0;
      }
      if (!droppedThisGesture && accY > cellSize * 4.2 && Math.abs(accX) < cellSize * 1.2) {
        droppedThisGesture = true;
        hardDrop();
      }
    }
  });

  boardCanvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pointerId) return;
    e.preventDefault();
    if (!isDragging) {
      const now = performance.now();
      const dist = Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY);
      if (now - lastTapTime <= DOUBLE_TAP_MS && dist <= DOUBLE_TAP_DIST) {
        rotatePiece();
        lastTapTime = 0;
      } else {
        lastTapTime = now;
        lastTapX = e.clientX;
        lastTapY = e.clientY;
      }
    }
    pointerId = null;
    isDragging = false;
  });

  boardCanvas.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    isDragging = false;
  });

  document.getElementById('btnPause').onclick = () => {
    unlockAudio();
    if (isGameOver) return;
    isPaused = !isPaused;
    if (isPaused) showPauseModal(); else hideOverlayModal();
    updateHud();
  };

  document.getElementById('btnSettings').onclick = () => {
    unlockAudio();
    if (!isGameOver) isPaused = true;
    renderSettingsModal();
    document.getElementById('settingsModal').classList.remove('hidden');
    updateHud();
  };

  document.getElementById('btnCloseSettings').onclick = () => {
    document.getElementById('settingsModal').classList.add('hidden');
    if (!isGameOver) isPaused = false;
    updateHud();
  };

  document.getElementById('chkSound').onchange = (e) => {
    settings.soundEnabled = e.target.checked;
    saveSettings();
    renderSettingsModal();
  };

  window.addEventListener('keydown', (e) => {
    unlockAudio();
    if (e.key === 'ArrowLeft') moveHorizontal(-1);
    else if (e.key === 'ArrowRight') moveHorizontal(1);
    else if (e.key === 'ArrowUp' || e.key === 'x') rotatePiece();
    else if (e.key === 'ArrowDown') fastDropActive = true;
    else if (e.key === ' ') hardDrop();
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowDown') fastDropActive = false;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !isGameOver && !isPaused) {
      isPaused = true;
      showPauseModal();
      updateHud();
    }
  });

  // --- Main 60 FPS Loop ---
  let lastTime = performance.now();
  let gravityAcc = 0;
  let secAcc = 0;

  function loop(now) {
    const dtMs = Math.min(50, Math.max(1, now - lastTime));
    lastTime = now;
    const dtSec = dtMs / 1000;

    if (!isPaused && !isGameOver) {
      updateEffects(dtSec);

      if (bonusTimer > 0) {
        bonusTimer -= dtSec;
        if (bonusTimer <= 0) hideBonus();
      }

      secAcc += dtMs;
      if (secAcc >= 1000) {
        elapsedSec += Math.floor(secAcc / 1000);
        secAcc %= 1000;
        document.getElementById('valTime').textContent = formatTime(elapsedSec);
      }

      const effTick = fastDropActive ? FAST_DROP_TICK_MS : DROP_TICK_MS;
      gravityAcc += dtMs;
      if (gravityAcc >= effTick) {
        gravityAcc = 0;
        stepDown();
      }
    }

    render(now);
    requestAnimationFrame(loop);
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  window.addEventListener('resize', resizeBoard);
  applyTheme();
  resizeBoard();
  startNewGame();
  requestAnimationFrame(loop);
})();
