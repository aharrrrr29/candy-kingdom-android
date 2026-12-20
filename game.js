
/* =========================================
   CANDY KINGDOM
   MATCH-3 GAME ENGINE
   Version 1.0
========================================= */

"use strict";

// =========================================
// 1. GAME CONFIGURATION
// =========================================

const BOARD_SIZE = 8;

const CANDIES = [
  "🍓",
  "🍋",
  "🍇",
  "🍊",
  "🍏",
  "🫐"
];

const INITIAL_MOVES = 20;

let board = [];
let score = 0;
let level = 1;
let targetScore = 500;
let moves = INITIAL_MOVES;
let coins = 100;

let selectedIndex = null;
let busy = false;
let hammerActive = false;

let boosters = {
  hammer: 3,
  shuffle: 3,
  extraMoves: 3
};

// =========================================
// 2. HTML ELEMENTS
// =========================================

const gameBoard = document.getElementById("game-board");
const scoreElement = document.getElementById("score");
const levelElement = document.getElementById("level-number");
const movesElement = document.getElementById("moves");
const targetElement = document.getElementById("target-score");
const coinElement = document.getElementById("coin-count");
const messageElement = document.getElementById("game-message");
const progressBar = document.getElementById("progress-bar");

const restartButton = document.getElementById("restart-button");
const hammerButton = document.getElementById("hammer-button");
const shuffleButton = document.getElementById("shuffle-button");
const extraMovesButton = document.getElementById("extra-moves-button");
const shopButton = document.getElementById("shop-button");
const soundButton = document.getElementById("sound-button");

// =========================================
// 3. HELPER FUNCTIONS
// =========================================

function randomCandy() {
  return CANDIES[
    Math.floor(Math.random() * CANDIES.length)
  ];
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getIndex(row, col) {
  return row * BOARD_SIZE + col;
}

function isValidPosition(row, col) {
  return (
    row >= 0 &&
    row < BOARD_SIZE &&
    col >= 0 &&
    col < BOARD_SIZE
  );
// =========================================
// CANDY KINGDOM AUDIO SYSTEM
// =========================================

let audioContext = null;
let soundEnabled = false;
let musicTimer = null;
let musicStep = 0;

function getAudioContext() {
  if (!audioContext) {
    const AudioContextClass =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!AudioContextClass) {
      return null;
    }

    audioContext = new AudioContextClass();
  }

  return audioContext;
}

// PLAY SOUND EFFECT

function playTone(
  frequency,
  duration = 0.15,
  volume = 0.04,
  type = "sine"
) {
  if (!soundEnabled) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    ctx.resume();
  }

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(
    frequency,
    ctx.currentTime
  );

  gain.gain.setValueAtTime(
    volume,
    ctx.currentTime
  );

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    ctx.currentTime + duration
  );

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

// SOUND EFFECT COLLECTION

function playSound(name) {
  if (!soundEnabled) return;

  switch (name) {
    case "select":
      playTone(600, 0.08);
      break;

    case "swap":
      playTone(420, 0.12);
      break;

    case "match":
      playTone(660, 0.12);
      setTimeout(() => playTone(880, 0.16), 90);
      break;

    case "combo":
      playTone(660, 0.12);
      setTimeout(() => playTone(880, 0.12), 90);
      setTimeout(() => playTone(1100, 0.2), 180);
      break;

    case "invalid":
      playTone(180, 0.2, 0.04, "triangle");
      break;

    case "hammer":
      playTone(220, 0.12, 0.06, "square");
      setTimeout(() => playTone(120, 0.2), 100);
      break;

    case "shuffle":
      playTone(500, 0.12);
      setTimeout(() => playTone(750, 0.12), 100);
      setTimeout(() => playTone(1000, 0.15), 200);
      break;

    case "coin":
      playTone(880, 0.1);
      setTimeout(() => playTone(1200, 0.15), 100);
      break;

    case "level":
      playTone(523, 0.18);
      setTimeout(() => playTone(659, 0.18), 150);
      setTimeout(() => playTone(784, 0.18), 300);
      setTimeout(() => playTone(1047, 0.35), 450);
      break;

    case "gameover":
      playTone(400, 0.2);
      setTimeout(() => playTone(300, 0.25), 200);
      setTimeout(() => playTone(200, 0.4), 400);
      break;

    case "start":
      playTone(523, 0.12);
      setTimeout(() => playTone(784, 0.2), 120);
      break;
  }
}

// BACKGROUND MUSIC

const musicNotes = [
  523, 659, 784, 659,
  587, 698, 880, 698,
  523, 659, 784, 1047,
  880, 784, 659, 523
];

function startMusic() {
  if (!soundEnabled || musicTimer !== null) {
    return;
  }

  musicStep = 0;

  musicTimer = setInterval(() => {
    if (!soundEnabled) return;

    const note = musicNotes[
      musicStep % musicNotes.length
    ];

    playTone(note, 0.25, 0.012, "sine");

    musicStep++;
  }, 300);
}

function stopMusic() {
  if (musicTimer !== null) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

// SOUND BUTTON

async function toggleSound() {
  if (!soundEnabled) {
    const ctx = getAudioContext();

    if (!ctx) {
      showMessage("Audio tidak didukung browser ini.");
      return;
    }

    try {
      await ctx.resume();

      soundEnabled = true;

      soundButton.textContent = "🔊 Suara: ON";

      playSound("start");
      startMusic();

      showMessage("Suara dan musik diaktifkan!");
    } catch (error) {
      showMessage("Gagal mengaktifkan audio.");
      console.error(error);
    }

  } else {
    soundEnabled = false;

    stopMusic();

    soundButton.textContent = "🔇 Suara: OFF";

    showMessage("Suara dinonaktifkan.");
  }
}

}

// =========================================
// 4. CREATE GAME BOARD
// =========================================

function createBoard() {
  let attempts = 0;

  do {
    board = Array.from(
      { length: BOARD_SIZE * BOARD_SIZE },
      randomCandy
    );

    attempts++;
  } while (
    findMatches().size > 0 &&
    attempts < 100
  );
}

// =========================================
// 5. RENDER GAME BOARD
// =========================================

function renderBoard() {
  if (!gameBoard) return;

  gameBoard.innerHTML = "";

  board.forEach((candy, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "candy";
    button.textContent = candy;
    button.dataset.index = index;

    button.setAttribute("role", "gridcell");
    button.setAttribute(
      "aria-label",
      "Permen " + (index + 1) + ": " + candy
    );

    if (selectedIndex === index) {
      button.classList.add("selected");
    }

    gameBoard.appendChild(button);
  });
}

// =========================================
// 6. FIND MATCHES
// =========================================

function findMatches() {
  const matched = new Set();

  // HORIZONTAL MATCH

  for (let row = 0; row < BOARD_SIZE; row++) {
    let count = 1;

    for (let col = 1; col <= BOARD_SIZE; col++) {
      const current = board[getIndex(row, col)];
      const previous = board[getIndex(row, col - 1)];

      if (
        col < BOARD_SIZE &&
        current === previous
      ) {
        count++;
      } else {
        if (count >= 3) {
          for (let i = 0; i < count; i++) {
            matched.add(
              getIndex(row, col - 1 - i)
            );
          }
        }

        count = 1;
      }
    }
  }

  // VERTICAL MATCH

  for (let col = 0; col < BOARD_SIZE; col++) {
    let count = 1;

    for (let row = 1; row <= BOARD_SIZE; row++) {
      const current = board[getIndex(row, col)];
      const previous = board[getIndex(row - 1, col)];

      if (
        row < BOARD_SIZE &&
        current === previous
      ) {
        count++;
      } else {
        if (count >= 3) {
          for (let i = 0; i < count; i++) {
            matched.add(
              getIndex(row - 1 - i, col)
            );
          }
        }

        count = 1;
      }
    }
  }

  return matched;
}

// =========================================
// 7. CHECK ADJACENT CANDIES
// =========================================

function areAdjacent(first, second) {
  const row1 = Math.floor(first / BOARD_SIZE);
  const col1 = first % BOARD_SIZE;

  const row2 = Math.floor(second / BOARD_SIZE);
  const col2 = second % BOARD_SIZE;

  const rowDifference = Math.abs(row1 - row2);
  const colDifference = Math.abs(col1 - col2);

  return (
    rowDifference + colDifference === 1
  );
}

// =========================================
// 8. SWAP CANDIES
// =========================================

function swapCandies(first, second) {
  const temp = board[first];

  board[first] = board[second];
  board[second] = temp;
}

// =========================================
// 9. HANDLE PLAYER SELECTION
// =========================================

async function handleCandyClick(index) {
  if (busy || moves <= 0) return;

  // HAMMER MODE

  if (hammerActive) {
    hammerActive = false;

    if (boosters.hammer <= 0) {
      showMessage("Hammer habis!");
      return;
    }

    boosters.hammer--;
     playSound("hammer");

    busy = true;

board[index] = null;

score += 10;
coins += 2;

dropCandies();
renderBoard();

await processBoard();

busy = false;

    updateUI();
    updateBoosters();

    checkGameStatus();
    return;
  }

  // FIRST SELECTION

  if (selectedIndex === null) {
  selectedIndex = index;
  playSound("select");
  renderBoard();
  return;

  }

  // CANCEL SELECTION

  if (selectedIndex === index) {
    selectedIndex = null;
    renderBoard();
    return;
  }

  // CHECK ADJACENCY

  if (!areAdjacent(selectedIndex, index)) {
    selectedIndex = index;
    renderBoard();
    return;
  }

  const first = selectedIndex;
  const second = index;

  selectedIndex = null;
  busy = true;

  swapCandies(first, second);
  playSound("swap");
  renderBoard();

 await sleep(120);

  const matches = findMatches();

  // INVALID MOVE

  if (matches.size === 0) {
    swapCandies(first, second);
    renderBoard();

    showMessage("Coba cocokkan 3 permen!");
    playSound("invalid");
     
    busy = false;
    return;
  }

  // VALID MOVE

  moves--;

  await processBoard();

  busy = false;

  updateUI();
  checkGameStatus();
}

// =========================================
// 10. REMOVE MATCHED CANDIES
// =========================================

async function processBoard() {
  let matches = findMatches();
  let cascade = 0;

  while (matches.size > 0) {
    cascade++;

    score += matches.size * 10;
    coins += matches.size;

    matches.forEach(index => {
      board[index] = null;
    });

    renderBoard();

    showMessage(
  cascade > 1
    ? "COMBO x" + cascade + "!"
    : "Sweet Match!"
);

playSound(cascade > 1 ? "combo" : "match");
playSound("coin");
    );

    await sleep(180);

    dropCandies();
    renderBoard();

    await sleep(180);

    matches = findMatches();

    if (cascade >= 20) {
      break;
    }
  }

  updateUI();
}

// =========================================
// 11. DROP AND REFILL CANDIES
// =========================================

function dropCandies() {
  for (let col = 0; col < BOARD_SIZE; col++) {
    const remaining = [];

    // Collect existing candies from bottom upward

    for (let row = BOARD_SIZE - 1; row >= 0; row--) {
      const candy = board[getIndex(row, col)];

      if (candy !== null) {
        remaining.push(candy);
      }
    }

    // Refill empty positions

    while (remaining.length < BOARD_SIZE) {
      remaining.push(randomCandy());
    }

    // Put candies back from bottom to top

    for (let row = BOARD_SIZE - 1; row >= 0; row--) {
      board[getIndex(row, col)] =
        remaining[BOARD_SIZE - 1 - row];
    }
  }
}

// =========================================
// 12. UPDATE GAME INFORMATION
// =========================================

function updateUI() {
  scoreElement.textContent = score;
  levelElement.textContent = level;
  movesElement.textContent = moves;
  targetElement.textContent = targetScore;
  coinElement.textContent = coins;

  const percentage = Math.min(
    (score / targetScore) * 100,
    100
  );

  progressBar.style.width = percentage + "%";
}

function showMessage(message) {
  messageElement.textContent = message;
}

// =========================================
// 13. GAME STATUS
// =========================================

function checkGameStatus() {
  if (busy) return;

  // LEVEL COMPLETED

  if (score >= targetScore) {
    busy = true;

    showMessage("🎉 LEVEL BERHASIL!");
     playSound("level");

    coins += 50;

    updateUI();

    setTimeout(() => {
      level++;

      targetScore = 500 + (level - 1) * 250;

      startNewLevel();
    }, 1200);

    return;
  }

  // GAME OVER

  if (moves <= 0) {
    busy = true;

    showMessage("Game Over! Coba lagi.");
     playSound("gameover");
     
    return;
  }

  showMessage("Ayo kumpulkan permen!");
}

// =========================================
// 14. START NEW LEVEL
// =========================================

function startNewLevel() {
  score = 0;
  moves = INITIAL_MOVES;

  selectedIndex = null;
  hammerActive = false;

  createBoard();
  renderBoard();
  updateUI();

  busy = false;

  showMessage("Level " + level + " dimulai!");
}

// =========================================
// 15. RESTART GAME
// =========================================

function restartGame() {
  if (busy && moves > 0) return;

  level = 1;
  score = 0;
  targetScore = 500;
  moves = INITIAL_MOVES;

  selectedIndex = null;
  hammerActive = false;

  boosters = {
    hammer: 3,
    shuffle: 3,
    extraMoves: 3
  };

  createBoard();
  renderBoard();
  updateUI();
  updateBoosters();

  showMessage("Permainan dimulai kembali!");
}

// =========================================
// 16. HAMMER BOOSTER
// =========================================

hammerButton.addEventListener("click", () => {
  if (busy) return;

  if (boosters.hammer <= 0)

   {
    showMessage("Hammer sudah habis!");
    return;
  }

  hammerActive = !hammerActive;

  selectedIndex = null;
  renderBoard();

  showMessage(
    hammerActive
      ? "Pilih permen untuk dihancurkan!"
      : "Hammer dibatalkan."
  );
});

// =========================================
// 17. SHUFFLE BOOSTER
// =========================================

shuffleButton.addEventListener("click", () => {
  if (busy) return;

  if (boosters.shuffle <= 0) {
    showMessage("Shuffle sudah habis!");
    return;
  }

  boosters.shuffle--;
   playSound("shuffle");

  let attempts = 0;

  do {
    for (let i = board.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      swapCandies(i, j);
    }

    attempts++;
  } while (
    findMatches().size > 0 &&
    attempts < 100
  );

  selectedIndex = null;

  renderBoard();
  updateBoosters();

  showMessage("Papan berhasil diacak!");
});

// =========================================
// 18. EXTRA MOVES BOOSTER
// =========================================

extraMovesButton.addEventListener("click", () => {
  if (busy) return;

  if (boosters.extraMoves <= 0) {
    showMessage("Extra Moves sudah habis!");
    return;
  }

  if (coins < 20) {
    showMessage("Koin tidak cukup!");
    return;
  }

  coins -= 20;
  moves += 5;

  boosters.extraMoves--;
   playSound("coin");

  updateUI();
  updateBoosters();

  showMessage("+5 langkah tambahan!");
});

// =========================================
// 19. UPDATE BOOSTER DISPLAY
// =========================================

function updateBoosters() {
  hammerButton.querySelector("small").textContent =
    boosters.hammer;

  shuffleButton.querySelector("small").textContent =
    boosters.shuffle;

  extraMovesButton.querySelector("small").textContent =
    boosters.extraMoves;
}

// =========================================
// 20. GAME BOARD EVENT
// =========================================

gameBoard.addEventListener("click", event => {
  const candy = event.target.closest(".candy");

  if (!candy) return;

  const index = Number(candy.dataset.index);

  if (!Number.isInteger(index)) return;

  handleCandyClick(index);
});

// =========================================
// 21. BUTTON EVENTS
// =========================================

restartButton.addEventListener(
  "click",
  restartGame
);

shopButton.addEventListener("click", () => {
  showMessage("Toko Candy Kingdom segera hadir!");
});

soundButton.addEventListener(
  "click",
  toggleSound
);
});

// =========================================
// 22. INITIALIZE GAME
// =========================================

function initializeGame() {
  createBoard();

  renderBoard();

  updateUI();

  updateBoosters();

  showMessage("Ayo kumpulkan permen!");

  console.log(
    "Candy Kingdom berhasil dimulai!"
  );
}

// START GAME

initializeGame();
