(() => {
  'use strict';

  // --- Constants ---
  const COLS = 25;
  const ROWS = 50;
  const INITIAL_PATTERN_HEIGHT = 35;
  const RISING_PATTERN_HEIGHT = 25;
  const CELL_EMPTY = 0;
  const CELL_TERRAIN = 1;
  const CELL_PLACED = 2;

  const MATERIALS = ['wood', 'glass', 'stone', 'metal'];
  const PATTERNS = ['canyon', 'car', 'cat', 'rocket', 'tree', 'hourglass'];

  // 10 requested piece shapes
  const PIECES = {
    I2:   [[0,0],[1,0]],
    I3:   [[-1,0],[0,0],[1,0]],
    I4:   [[-1,0],[0,0],[1,0],[2,0]],
    O:    [[0,0],[1,0],[0,1],[1,1]],
    L:    [[-1,0],[0,0],[1,0],[1,-1]],
    J:    [[-1,0],[0,0],[1,0],[-1,-1]],
    S:    [[0,0],[1,0],[-1,1],[0,1]],
    Z:    [[-1,0],[0,0],[0,1],[1,1]],
    T:    [[-1,0],[0,0],[1,0],[0,-1]],
    PLUS: [[0,0],[-1,0],[1,0],[0,-1],[0,1]]
  };
  const PIECE_KEYS = Object.keys(PIECES);

  const PALETTES = {
    wood: {
      appBg: '#1A110B', surface: '#281A11', surfaceElevated: '#382417',
      frameOuter: '#5A3921', frameInner: '#3A2313', boardVoid: '#120C08',
      gridLine: 'rgba(212,163,115,0.10)',
      terrainFill: '#6B4226', terrainLight: '#8C5B38', terrainDark: '#452814',
      placedFill: '#8B5A33', placedLight: '#AE7749', placedDark: '#5B371C',
      activeFill: '#D99B52', activeLight: '#F5C989', activeDark: '#9C6629',
      activeGlow: '#FFD89B', ghostFill: 'rgba(245,201,137,0.16)', ghostStroke: 'rgba(245,201,137,0.55)',
      accent: '#E09F3E', textPrimary: '#F5E6D3', textSecondary: '#C2A68C',
      btnBg: '#3C2618', btnPressed: '#5C3B24', btnBorder: '#7D5333'
    },
    glass: {
      appBg: '#0A141E', surface: '#112130', surfaceElevated: '#1A3147',
      frameOuter: '#46789E', frameInner: '#203B54', boardVoid: '#070F17',
      gridLine: 'rgba(168,220,255,0.10)',
      terrainFill: '#2B5373', terrainLight: '#639EC9', terrainDark: '#163147',
      placedFill: '#3C7199', placedLight: '#83BFE8', placedDark: '#224663',
      activeFill: '#7DD3FC', activeLight: '#E0F7FF', activeDark: '#3898C7',
      activeGlow: '#BDF0FF', ghostFill: 'rgba(168,230,255,0.16)', ghostStroke: 'rgba(204,243,255,0.60)',
      accent: '#67D4F5', textPrimary: '#E8F6FF', textSecondary: '#94B8D4',
      btnBg: '#172D42', btnPressed: '#264969', btnBorder: '#538BB5'
    },
    stone: {
      appBg: '#141517', surface: '#202226', surfaceElevated: '#2E3136',
      frameOuter: '#595E66', frameInner: '#33363B', boardVoid: '#0E0F11',
      gridLine: 'rgba(181,186,194,0.10)',
      terrainFill: '#4D5157', terrainLight: '#71767F', terrainDark: '#2F3236',
      placedFill: '#656A72', placedLight: '#8B919B', placedDark: '#41444A',
      activeFill: '#B5ABA0', activeLight: '#E0D7CC', activeDark: '#7E756B',
      activeGlow: '#EAE2D7', ghostFill: 'rgba(224,215,204,0.15)', ghostStroke: 'rgba(224,215,204,0.55)',
      accent: '#C4B6A6', textPrimary: '#ECEAE6', textSecondary: '#A6A9AF',
      btnBg: '#2A2D32', btnPressed: '#42464D', btnBorder: '#6D727A'
    },
    metal: {
      appBg: '#0E1115', surface: '#1A1F26', surfaceElevated: '#262D37',
      frameOuter: '#6A7685', frameInner: '#323A45', boardVoid: '#080A0D',
      gridLine: 'rgba(168,186,207,0.10)',
      terrainFill: '#454E59', terrainLight: '#788596', terrainDark: '#272D35',
      placedFill: '#5D6875', placedLight: '#94A3B5', placedDark: '#373F49',
      activeFill: '#AAB7C7', activeLight: '#E8F0F8', activeDark: '#6A7787',
      activeGlow: '#FFA552', ghostFill: 'rgba(208,224,240,0.15)', ghostStroke: 'rgba(208,224,240,0.55)',
      accent: '#FF8C42', textPrimary: '#EBF1F7', textSecondary: '#9AA8B8',
      btnBg: '#222830', btnPressed: '#3A4452', btnBorder: '#738091'
    }
  };

  const I18N = {
    pl: {
      score: 'WYNIK', best: 'REKORD', time: 'CZAS', level: 'POZ.', next: 'NAST.',
      settings: 'Ustawienia', pause: 'PAUZA', resume: 'Wznów', restart: 'Nowa gra',
      gameOver: 'KONIEC GRY', finalScore: 'Twój wynik', newRecord: 'NOWY REKORD!',
      playAgain: 'Zagraj ponownie', materialSec: 'Materiał planszy i klocków',
      hapticsSec: 'Haptyka (wibracje)', soundSec: 'Dźwięki',
      soundOn: 'Włączone', soundOff: 'Wyłączone', langSec: 'Język interfejsu',
      authorSec: 'O autorze', close: 'Zamknij',
      drop: 'SZYBKO', rotate: 'OBRÓT',
      fullClear: 'CZYSTA PLANSZA! +300 PKT',
      combo: (n, pts) => `${n} WIERSZE! +${pts} PKT`,
      materials: { wood: ['Drewno','Płonie'], glass: ['Szkło','Pęka'], stone: ['Kamień','Kruszy się'], metal: ['Metal','Topi się'] },
      haptics: ['Wył.', 'Lekka', 'Średnia', 'Mocna'],
      patterns: { canyon: 'Kanion', car: 'Samochód', cat: 'Kot', rocket: 'Rakieta', tree: 'Drzewo', hourglass: 'Klepsydra' }
    },
    en: {
      score: 'SCORE', best: 'BEST', time: 'TIME', level: 'LVL', next: 'NEXT',
      settings: 'Settings', pause: 'PAUSED', resume: 'Resume', restart: 'New Game',
      gameOver: 'GAME OVER', finalScore: 'Final Score', newRecord: 'NEW HIGH SCORE!',
      playAgain: 'Play Again', materialSec: 'Board & Block Material',
      hapticsSec: 'Haptics (Vibration)', soundSec: 'Sound Effects',
      soundOn: 'On', soundOff: 'Off', langSec: 'Interface Language',
      authorSec: 'About the Author', close: 'Close',
      drop: 'DROP', rotate: 'ROTATE',
      fullClear: 'BOARD CLEARED! +300 PTS',
      combo: (n, pts) => `${n} LINES! +${pts} PTS`,
      materials: { wood: ['Wood','Burns'], glass: ['Glass','Shatters'], stone: ['Stone','Crumbles'], metal: ['Metal','Melts'] },
      haptics: ['Off', 'Light', 'Medium', 'Strong'],
      patterns: { canyon: 'Canyon', car: 'Car', cat: 'Cat', rocket: 'Rocket', tree: 'Tree', hourglass: 'Hourglass' }
    }
  };

  // --- Settings & Storage ---
  const STORAGE_KEY = 'rift_craft_pwa_settings_v1';
  const HIGHSCORE_KEY = 'rift_craft_pwa_highscore_v1';

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          material: MATERIALS.includes(parsed.material) ? parsed.material : 'wood',
          hapticLevel: Number.isInteger(parsed.hapticLevel) ? parsed.hapticLevel : 2,
          soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
          language: parsed.language === 'en' ? 'en' : 'pl'
        };
      }
    } catch (_) {}
    return { material: 'wood', hapticLevel: 2, soundEnabled: true, language: 'pl' };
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
    fullClear() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => playTone(f, f * 1.02, 0.14, 'triangle', 0.18), idx * 90);
      });
    },
    gameOver() {
      playTone(320, 110, 0.42, 'sawtooth', 0.16);
    }
  };

  // --- Haptics (Vibration API where supported + subtle screen shake fallback on iOS) ---
  let shakeAmp = 0;
  function triggerHaptic(type) {
    const lvl = settings.hapticLevel;
    if (lvl === 0) return;
    const scale = lvl === 1 ? 0.5 : lvl === 2 ? 0.8 : 1.0;
    const msMap = { tick: 10, lock: 20, clear: 45, full: 95 };
    const ms = Math.round((msMap[type] || 15) * scale);
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
    if (type === 'clear' || type === 'full') {
      shakeAmp = Math.max(shakeAmp, (type === 'full' ? 7 : 3.5) * scale);
    }
  }

  // --- Pattern Generator (25 cols, playable carved rifts) ---
  function enforcePlayability(rawSpans) {
    const res = [];
    for (let i = 0; i < rawSpans.length; i++) {
      let [l, r] = rawSpans[i];
      l = Math.max(1, Math.min(COLS - 4, l));
      r = Math.max(l + 1, Math.min(COLS - 2, r));
      if (i > 0) {
        const [pl, pr] = res[i - 1];
        const ovL = Math.max(l, pl);
        const ovR = Math.min(r, pr);
        if (ovR - ovL + 1 < 2) {
          const mid = Math.floor((pl + pr) / 2);
          l = Math.max(1, Math.min(l, mid - 1));
          r = Math.min(COLS - 2, Math.max(r, mid + 1));
        }
        if (l < pl - 2) l = pl - 2;
        if (r > pr + 2) r = pr + 2;
      }
      res.push([l, r]);
    }
    return res;
  }

  function generatePattern(height, excludeKind = null) {
    const pool = PATTERNS.filter((k) => k !== excludeKind);
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const spans = [];
    const center = 12 + Math.floor(Math.random() * 5) - 2;

    if (kind === 'canyon') {
      let c = center;
      let drift = Math.random() < 0.5 ? 0.35 : -0.35;
      const funnel = Math.max(5, Math.round(height * 0.22));
      let curW = 3;
      for (let i = 0; i < height; i++) {
        if (i < funnel) {
          curW = Math.max(3, Math.round(17 - (i / funnel) * 13));
        } else {
          if (i % 6 === 0) curW = 2 + Math.floor(Math.random() * 3);
          if (Math.random() < 0.22) drift = Math.random() * 1.1 - 0.55;
          c += drift;
          if (c < 5) { c = 5; drift = Math.abs(drift); }
          if (c > 19) { c = 19; drift = -Math.abs(drift); }
        }
        const l = Math.max(1, Math.min(COLS - 3, Math.round(c) - Math.floor(curW / 2)));
        spans.push([l, Math.min(COLS - 2, l + curW - 1)]);
      }
    } else {
      const phase = Math.random() * 0.6;
      for (let i = 0; i < height; i++) {
        const p = i / Math.max(1, height - 1);
        let hw = 4;
        let shift = 0;
        if (kind === 'car') {
          if (p < 0.14) hw = Math.round(8 - (p / 0.14) * 4);
          else if (p < 0.26) hw = 3;
          else if (p < 0.42) hw = 5;
          else if (p < 0.50) hw = 4;
          else if (p < 0.74) hw = 6;
          else if (p < 0.88) hw = 5;
          else hw = 3;
        } else if (kind === 'cat') {
          if (p < 0.14) hw = Math.round(8 - (p / 0.14) * 3);
          else if (p < 0.25) hw = 5;
          else if (p < 0.40) hw = 4;
          else if (p < 0.48) hw = 2;
          else if (p < 0.78) hw = 6;
          else if (p < 0.90) hw = 5;
          else hw = 3;
          if (p > 0.78) shift = 1;
        } else if (kind === 'rocket') {
          if (p < 0.15) hw = Math.round(8 - (p / 0.15) * 6);
          else if (p < 0.30) hw = Math.round(2 + ((p - 0.15) / 0.15) * 2);
          else if (p < 0.70) hw = 4;
          else if (p < 0.88) hw = Math.round(4 + ((p - 0.70) / 0.18) * 4);
          else hw = 3;
        } else if (kind === 'tree') {
          if (p < 0.14) hw = Math.round(7 - (p / 0.14) * 5);
          else if (p < 0.36) hw = Math.round(2 + ((p - 0.14) / 0.22) * 4);
          else if (p < 0.44) hw = 3;
          else if (p < 0.68) hw = Math.round(3 + ((p - 0.44) / 0.24) * 5);
          else if (p < 0.90) hw = 2;
          else hw = 3;
        } else { // hourglass
          const wave = Math.abs(Math.sin(p * Math.PI + phase));
          hw = Math.max(2, Math.min(7, Math.round(2 + (1 - wave) * 5.5)));
        }
        spans.push([center - hw + shift, center + hw + shift]);
      }
    }

    const smoothed = enforcePlayability(spans);
    const rows = smoothed.map(([l, r]) => {
      const arr = new Uint8Array(COLS);
      for (let c = 0; c < COLS; c++) {
        arr[c] = (c >= l && c <= r) ? CELL_EMPTY : CELL_TERRAIN;
      }
      return arr;
    });
    return { kind, rows };
  }

  // --- Piece Helpers ---
  function getRotatedCells(type, rotation) {
    const base = PIECES[type];
    if (type === 'O' || type === 'PLUS') return base;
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
  let elapsedSec = 0;
  let isPaused = false;
  let isGameOver = false;
  let currentPattern = 'canyon';
  let fastDropActive = false;
  let particles = [];
  let flashRows = [];
  let bonusTimer = 0;

  function drawFromBag() {
    if (pieceBag.length === 0) {
      pieceBag = [...PIECE_KEYS, 'I2', 'I3'];
      for (let i = pieceBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pieceBag[i], pieceBag[j]] = [pieceBag[j], pieceBag[i]];
      }
    }
    return pieceBag.shift();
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

  function startNewGame() {
    pieceBag = [];
    pendingRiseRows = [];
    particles = [];
    flashRows = [];
    fastDropActive = false;
    score = 0;
    level = 1;
    elapsedSec = 0;
    isPaused = false;
    isGameOver = false;
    hideBonus();
    hideOverlayModal();

    board = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
    const gen = generatePattern(INITIAL_PATTERN_HEIGHT);
    currentPattern = gen.kind;
    const startRow = ROWS - gen.rows.length;
    for (let i = 0; i < gen.rows.length; i++) {
      board[startRow + i] = new Uint8Array(gen.rows[i]);
    }

    const first = drawFromBag();
    nextPieceType = drawFromBag();
    activePiece = { type: first, x: Math.floor(COLS / 2), y: 1, rotation: 0 };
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
    for (const [cx, cy] of pieceCells(activePiece)) {
      if (cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS) {
        board[cy][cx] = CELL_PLACED;
      }
    }
    Sound.lock();
    triggerHaptic('lock');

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
      if (n >= 2) showBonus(I18N[settings.language].combo(n, gained));
    }

    // Check full board clear
    const isEmpty = board.every((row) => row.every((cell) => cell === CELL_EMPTY));
    if (isEmpty && pendingRiseRows.length === 0) {
      score += 300;
      level += 1;
      const gen = generatePattern(RISING_PATTERN_HEIGHT, currentPattern);
      currentPattern = gen.kind;
      pendingRiseRows = gen.rows;
      Sound.fullClear();
      triggerHaptic('full');
      showBonus(I18N[settings.language].fullClear);
    }

    if (score > highScore) {
      highScore = score;
      saveHighScore(highScore);
    }

    // Spawn next piece
    const spawned = { type: nextPieceType, x: Math.floor(COLS / 2), y: 1, rotation: 0 };
    nextPieceType = drawFromBag();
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

  // --- Particles ---
  function spawnRowParticles(row, material) {
    if (particles.length > 360) return;
    const step = particles.length > 200 ? 2 : 1;
    const perCell = material === 'metal' ? 2 : 3;
    for (let col = 0; col < COLS; col += step) {
      for (let i = 0; i < perCell; i++) {
        const x = col + 0.2 + Math.random() * 0.6;
        const y = row + 0.2 + Math.random() * 0.6;
        if (material === 'wood') {
          const isSpark = i === 2;
          particles.push({
            x, y,
            vx: (Math.random() - 0.5) * (isSpark ? 6 : 3),
            vy: -(2.5 + Math.random() * (isSpark ? 9 : 5)),
            size: isSpark ? 0.28 : 0.55 + Math.random() * 0.4,
            life: 0.45 + Math.random() * 0.45, maxLife: 0.9,
            rot: 0, vRot: 0, material, variant: isSpark ? 1 : 0
          });
        } else if (material === 'glass') {
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.5 + Math.random() * 7.5;
          particles.push({
            x, y,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 2.5,
            size: 0.35 + Math.random() * 0.45,
            life: 0.55 + Math.random() * 0.45, maxLife: 1.0,
            rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 9,
            material, variant: i % 2
          });
        } else if (material === 'stone') {
          const isDust = i === 0;
          particles.push({
            x, y,
            vx: (Math.random() - 0.5) * (isDust ? 4.5 : 6.5),
            vy: isDust ? -1.2 - Math.random() * 2 : -2.5 + Math.random() * 3,
            size: isDust ? 0.7 + Math.random() * 0.5 : 0.35 + Math.random() * 0.35,
            life: 0.5 + Math.random() * 0.5, maxLife: 1.0,
            rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 5,
            material, variant: isDust ? 1 : 0
          });
        } else {
          const isSpark = i === 1;
          particles.push({
            x, y,
            vx: (Math.random() - 0.5) * (isSpark ? 8 : 2),
            vy: isSpark ? -3 - Math.random() * 4 : 1.5 + Math.random() * 4,
            size: isSpark ? 0.24 : 0.42 + Math.random() * 0.35,
            life: 0.55 + Math.random() * 0.5, maxLife: 1.05,
            rot: 0, vRot: 0, material, variant: isSpark ? 1 : 0
          });
        }
      }
    }
  }

  function updateEffects(dt) {
    if (shakeAmp > 0.1) shakeAmp *= Math.pow(0.05, dt);
    else shakeAmp = 0;

    for (let i = flashRows.length - 1; i >= 0; i--) {
      flashRows[i].progress += dt * 3.4;
      if (flashRows[i].progress >= 1) flashRows.splice(i, 1);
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

  // --- Rendering ---
  const boardCanvas = document.getElementById('boardCanvas');
  const ctx = boardCanvas.getContext('2d');
  const nextCanvas = document.getElementById('nextCanvas');
  const nextCtx = nextCanvas.getContext('2d');
  let cellSize = 12;
  let originX = 0;
  let originY = 0;

  function resizeBoard() {
    const wrap = boardCanvas.parentElement;
    const availW = wrap.clientWidth - 16;
    const availH = wrap.clientHeight - 8;
    const aspect = COLS / ROWS; // 0.5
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

    const frame = Math.max(4, cssW * 0.022);
    cellSize = Math.min((cssW - frame * 2) / COLS, (cssH - frame * 2) / ROWS);
    originX = (cssW - cellSize * COLS) / 2;
    originY = (cssH - cellSize * ROWS) / 2;
  }

  function drawCell(col, row, cellType, isActive, pal) {
    const fill = isActive ? pal.activeFill : (cellType === CELL_PLACED ? pal.placedFill : pal.terrainFill);
    const light = isActive ? pal.activeLight : (cellType === CELL_PLACED ? pal.placedLight : pal.terrainLight);
    const dark = isActive ? pal.activeDark : (cellType === CELL_PLACED ? pal.placedDark : pal.terrainDark);

    const pad = 0.5;
    const x = originX + col * cellSize + pad;
    const y = originY + row * cellSize + pad;
    const sz = Math.max(1, cellSize - pad * 2);
    const bevel = Math.max(1.2, sz * 0.16);
    const hash = ((col * 37 + row * 73) & 255) / 255;

    ctx.fillStyle = fill;
    ctx.fillRect(x, y, sz, sz);

    // 3D bevels
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(x, y, sz, bevel);
    ctx.globalAlpha = 0.48;
    ctx.fillRect(x, y, bevel, sz);
    ctx.fillStyle = dark;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x, y + sz - bevel, sz, bevel);
    ctx.globalAlpha = 0.65;
    ctx.fillRect(x + sz - bevel, y, bevel, sz);
    ctx.globalAlpha = 1;

    // Procedural material texture
    const mat = settings.material;
    if (mat === 'wood') {
      ctx.strokeStyle = dark;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gy = y + sz * (0.3 + hash * 0.18);
      ctx.moveTo(x + bevel, gy);
      ctx.lineTo(x + sz - bevel, gy + (hash - 0.5) * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (mat === 'glass') {
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = isActive ? 0.38 : 0.2;
      ctx.beginPath();
      ctx.moveTo(x + sz * 0.15, y + sz * 0.85);
      ctx.lineTo(x + sz * 0.85, y + sz * 0.15);
      ctx.lineTo(x + sz * 0.92, y + sz * 0.30);
      ctx.lineTo(x + sz * 0.30, y + sz * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (mat === 'stone') {
      ctx.fillStyle = dark;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(x + sz * (0.25 + hash * 0.5), y + sz * (0.3 + ((hash * 7) % 0.45)), sz * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (mat === 'metal') {
      const grad = ctx.createLinearGradient(x, y, x + sz, y + sz);
      grad.addColorStop(0, 'rgba(255,255,255,0.28)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, sz, sz);
    }

    if (isActive) {
      ctx.strokeStyle = pal.activeGlow;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.5, y + 0.5, sz - 1, sz - 1);
    }
  }

  function render() {
    const pal = PALETTES[settings.material];
    const cssW = boardCanvas.clientWidth;
    const cssH = boardCanvas.clientHeight;
    if (cssW <= 0 || cssH <= 0) return;

    ctx.save();
    if (shakeAmp > 0.2) {
      ctx.translate((Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp);
    }

    // Outer frame
    const frameGrad = ctx.createLinearGradient(0, 0, 0, cssH);
    frameGrad.addColorStop(0, pal.frameOuter);
    frameGrad.addColorStop(0.5, pal.frameInner);
    frameGrad.addColorStop(1, pal.frameOuter);
    ctx.fillStyle = frameGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Recessed board void
    const gridW = cellSize * COLS;
    const gridH = cellSize * ROWS;
    ctx.fillStyle = pal.boardVoid;
    ctx.fillRect(originX, originY, gridW, gridH);

    // Subtle column guides
    ctx.strokeStyle = pal.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      const x = originX + c * cellSize;
      ctx.moveTo(x, originY);
      ctx.lineTo(x, originY + gridH);
    }
    ctx.stroke();

    // Board cells
    for (let r = 0; r < ROWS; r++) {
      const row = board[r];
      for (let c = 0; c < COLS; c++) {
        if (row[c] !== CELL_EMPTY) drawCell(c, r, row[c], false, pal);
      }
    }

    // Ghost & Active piece
    if (activePiece && !isGameOver) {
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
      for (const [cx, cy] of pieceCells(activePiece)) {
        if (cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS) {
          drawCell(cx, cy, CELL_PLACED, true, pal);
        }
      }
    }

    // Row explosion flashes
    for (const f of flashRows) {
      const a = Math.max(0, 1 - f.progress);
      const y = originY + f.row * cellSize;
      if (f.material === 'wood') {
        ctx.fillStyle = `rgba(255, 130, 30, ${a * 0.9})`;
        ctx.fillRect(originX, y - cellSize * 0.15, gridW, cellSize * 1.3);
      } else if (f.material === 'glass') {
        ctx.fillStyle = `rgba(224, 249, 255, ${a * 0.75})`;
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
        ctx.fillStyle = `rgba(214, 207, 199, ${a * 0.65})`;
        ctx.fillRect(originX, y, gridW, cellSize);
      } else {
        ctx.fillStyle = `rgba(255, 140, 30, ${a * 0.9})`;
        ctx.fillRect(originX, y - cellSize * 0.1, gridW, cellSize * 1.2);
      }
    }

    // Particles
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      const px = originX + p.x * cellSize;
      const py = originY + p.y * cellSize;
      const r = Math.max(1.8, p.size * cellSize);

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

    ctx.restore();
  }

  function drawNextPreview() {
    const pal = PALETTES[settings.material];
    const w = nextCanvas.width;
    const h = nextCanvas.height;
    nextCtx.clearRect(0, 0, w, h);
    const cells = PIECES[nextPieceType];
    const xs = cells.map((c) => c[0]);
    const ys = cells.map((c) => c[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const cSz = Math.min(w / 4.2, h / 4.2);
    const sx = (w - (maxX - minX + 1) * cSz) / 2;
    const sy = (h - (maxY - minY + 1) * cSz) / 2;

    for (const [cx, cy] of cells) {
      const left = sx + (cx - minX) * cSz;
      const top = sy + (cy - minY) * cSz;
      nextCtx.fillStyle = pal.activeFill;
      nextCtx.fillRect(left + 0.8, top + 0.8, cSz - 1.6, cSz - 1.6);
      nextCtx.fillStyle = pal.activeLight;
      nextCtx.fillRect(left + 0.8, top + 0.8, cSz - 1.6, cSz * 0.24);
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
        <div class="mat-swatch" style="background:${pal.activeFill};border:1.5px solid ${pal.terrainDark}"></div>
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

  // --- Controls Wiring (Touch, Pointer, Keyboard) ---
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

  // Board touch/drag gestures (horizontal slide + downward swipe for Hard Drop)
  let dragActive = false, lastX = 0, lastY = 0, accX = 0, accY = 0, droppedThisGesture = false;
  boardCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlockAudio();
    dragActive = true;
    lastX = e.clientX;
    lastY = e.clientY;
    accX = 0; accY = 0; droppedThisGesture = false;
  });
  boardCanvas.addEventListener('pointermove', (e) => {
    if (!dragActive) return;
    e.preventDefault();
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    accX += dx;
    accY += dy;

    const stepPx = Math.max(8, cellSize * 1.15);
    while (Math.abs(accX) >= stepPx) {
      if (accX > 0) { moveHorizontal(1); accX -= stepPx; }
      else { moveHorizontal(-1); accX += stepPx; }
      accY = 0;
    }
    if (!droppedThisGesture && accY > cellSize * 4.5 && Math.abs(accX) < cellSize * 1.2) {
      droppedThisGesture = true;
      hardDrop();
    }
  });
  const endDrag = () => { dragActive = false; };
  boardCanvas.addEventListener('pointerup', endDrag);
  boardCanvas.addEventListener('pointercancel', endDrag);

  // Header buttons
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

  // Keyboard support (bonus for desktop testing)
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

  // Auto-pause when switching apps on iPhone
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

      const baseTick = Math.max(130, 540 - (level - 1) * 45);
      const effTick = fastDropActive ? Math.min(baseTick, 42) : baseTick;
      gravityAcc += dtMs;
      if (gravityAcc >= effTick) {
        gravityAcc = 0;
        stepDown();
      }
    }

    render();
    requestAnimationFrame(loop);
  }

  // Register Service Worker for offline PWA support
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
