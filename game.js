(() => {
  'use strict';

  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  // Dutch picture words: [emoji, word]. Spoken audio lives in audio/letters/<letter>.mp3
  const PICTURES = {
    A: ['🍎', 'appel'], B: ['🐻', 'beer'], C: ['🍋', 'citroen'], D: ['🐉', 'draak'],
    E: ['🦄', 'eenhoorn'], F: ['🚲', 'fiets'], G: ['🦒', 'giraf'], H: ['🐶', 'hond'],
    I: ['🦑', 'inktvis'], J: ['🧥', 'jas'], K: ['🐱', 'kat'], L: ['🦁', 'leeuw'],
    M: ['🌙', 'maan'], N: ['👃', 'neus'], O: ['🐘', 'olifant'], P: ['🐧', 'pinguïn'],
    Q: ['🥧', 'quiche'], R: ['🚀', 'raket'], S: ['🐍', 'slang'], T: ['🐯', 'tijger'],
    U: ['🦉', 'uil'], V: ['🐟', 'vis'], W: ['🐳', 'walvis'], X: ['🎶', 'xylofoon'],
    Y: ['🪀', 'yoyo'], Z: ['🦓', 'zebra'],
  };

  // Recorded praise clips in audio/praise/<name>.mp3
  const PRAISE = ['goed-zo', 'super', 'hoera', 'mooi-zo', 'fantastisch', 'lekker-bezig'];
  const CELEBRATE = ['🎉', '🌟', '🦄', '🐥', '🎈', '🥳'];
  const SEQUENTIAL_ROUNDS = 4;

  const board = document.getElementById('board');
  const winEl = document.getElementById('win');
  const winEmoji = document.getElementById('winEmoji');
  const modeBtn = document.getElementById('mode');
  const sizeBtns = Array.from(document.querySelectorAll('[data-cards]'));

  let cardCount = 8;          // 8, 12 or 16 cards
  let round = 1;
  let pointer = 0;            // where the next sequential set of letters starts
  let pictureMode = false;    // false: A + a, true: A + picture
  let first = null;
  let locked = false;
  let matchedCount = 0;
  let pairCount = 0;

  /* ---------- sound effects ---------- */
  let audioCtx = null;
  function beep(freqs, dur = 0.12) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        const t = audioCtx.currentTime + i * dur;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(audioCtx.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
      });
    } catch (_) { /* audio unavailable: game still works */ }
  }

  /* ---------- recorded Dutch voice (audio/*.mp3) ---------- */
  const clips = {};          // path -> Audio, so each file loads once
  let current = null;        // clip currently playing
  let waiting = null;        // clip queued to play when current ends

  function clip(path) {
    if (!clips[path]) {
      clips[path] = new Audio(path);
      clips[path].preload = 'auto';
    }
    return clips[path];
  }

  function stopVoice() {
    if (current) { current.pause(); current.currentTime = 0; current.onended = null; }
    current = null;
    waiting = null;
  }

  // queue=true plays after the current clip instead of replacing it
  function play(path, { queue = false } = {}) {
    const a = clip(path);
    if (queue && current && !current.ended && !current.paused) {
      waiting = a;
      current.onended = () => { current = null; const w = waiting; waiting = null; if (w) start(w); };
      return;
    }
    stopVoice();
    start(a);
  }

  function start(a) {
    current = a;
    a.currentTime = 0;
    const p = a.play();
    if (p && p.catch) p.catch(() => { /* blocked or missing file: stay silent */ });
  }

  const letterPath = L => `audio/letters/${L.toLowerCase()}.mp3`;
  const praisePath = name => `audio/praise/${name}.mp3`;

  /* ---------- deck ---------- */
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function pickLetters(n) {
    if (round <= SEQUENTIAL_ROUNDS) {
      const out = [];
      for (let i = 0; i < n; i++) out.push(ALPHABET[(pointer + i) % 26]);
      pointer = (pointer + n) % 26;
      return out;
    }
    return shuffle(ALPHABET.slice()).slice(0, n);
  }

  function buildDeck(letters) {
    const cards = [];
    letters.forEach(L => {
      cards.push({ letter: L, text: L, pic: false });
      cards.push(pictureMode
        ? { letter: L, text: PICTURES[L][0], pic: true }
        : { letter: L, text: L.toLowerCase(), pic: false });
    });
    return shuffle(cards);
  }

  /* ---------- rendering ---------- */
  function startRound() {
    winEl.classList.add('hidden');
    stopVoice();
    first = null;
    locked = false;
    matchedCount = 0;
    pairCount = cardCount / 2;
    const letters = pickLetters(pairCount);
    letters.forEach(L => clip(letterPath(L)));   // preload this round's audio
    const deck = buildDeck(letters);

    board.dataset.count = cardCount;   // CSS picks the grid layout from this
    board.innerHTML = '';
    deck.forEach(c => {
      const el = document.createElement('button');
      el.className = 'card' + (c.pic ? ' pic' : '');
      el.setAttribute('aria-label', 'Kaartje');
      el.innerHTML =
        '<div class="inner"><div class="face back">⭐</div>' +
        '<div class="face front"></div></div>';
      el.querySelector('.front').textContent = c.text;
      el.addEventListener('click', () => flip(el, c));
      board.appendChild(el);
    });
  }

  function flip(el, c) {
    if (locked || el.classList.contains('flipped') || el.classList.contains('matched')) return;
    el.classList.add('flipped');
    el.setAttribute('aria-label', c.pic ? PICTURES[c.letter][1] : `Letter ${c.text}`);
    beep([520], 0.08);
    if (!c.pic) play(letterPath(c.letter));   // voice only on letter cards, never on pictures

    if (!first) { first = { el, c }; return; }

    const a = first;
    first = null;
    if (a.c.letter === c.letter) {
      a.el.classList.replace('flipped', 'matched');
      el.classList.replace('flipped', 'matched');
      matchedCount++;
      setTimeout(() => beep([660, 880, 1100]), 250);
      if (matchedCount === pairCount) {
        setTimeout(win, 900);
      } else {
        play(praisePath(PRAISE[Math.floor(Math.random() * PRAISE.length)]), { queue: true });
      }
    } else {
      locked = true;
      setTimeout(() => {
        a.el.classList.remove('flipped');
        el.classList.remove('flipped');
        locked = false;
      }, 1100);
    }
  }

  function win() {
    winEmoji.textContent = CELEBRATE[Math.floor(Math.random() * CELEBRATE.length)];
    winEl.classList.remove('hidden');
    beep([523, 659, 784, 1047], 0.15);
    play(praisePath('win'), { queue: true });
    for (let i = 0; i < 24; i++) {
      const s = document.createElement('div');
      s.className = 'confetti';
      s.textContent = CELEBRATE[i % CELEBRATE.length];
      s.style.left = Math.random() * 100 + 'vw';
      s.style.animationDuration = 2 + Math.random() * 2 + 's';
      s.style.animationDelay = Math.random() * 0.8 + 's';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 5000);
    }
  }

  /* ---------- controls ---------- */
  function resetProgress() { round = 1; pointer = 0; }

  document.getElementById('next').addEventListener('click', () => { round++; startRound(); });
  document.getElementById('restart').addEventListener('click', startRound);

  modeBtn.addEventListener('click', () => {
    pictureMode = !pictureMode;
    modeBtn.textContent = pictureMode ? '🖼️' : '🔤';
    resetProgress();
    startRound();
  });

  sizeBtns.forEach(btn => btn.addEventListener('click', () => {
    cardCount = Number(btn.dataset.cards);
    sizeBtns.forEach(b => {
      const on = b === btn;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on);
    });
    resetProgress();
    startRound();
  }));

  startRound();
})();
