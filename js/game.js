// The runner game: draws it in the hero screen and handles input. The rules are in runner.js.
import { createRunner, jump, PLAYER_X, score, step } from "./runner.js";

const CELL = 24; // sprite frame size
const GROUND_HEIGHT = 11;
const FRAME_DISTANCE = 9; // distance covered per walk frame
const MAX_FRAME_SECONDS = 0.05; // a slow frame must not teleport the player into an obstacle
const RETRY_DELAY_MS = 250; // so a late jump press does not skip the game over message
const HOW_TO_MS = 2500;
const BEST_SCORE_KEY = "runner-best-score";

const WALK_ROW = 0; // top of the walk frames in the sheet
const FALL_COLUMN = 2; // walk frame with the arm reaching forward
const LYING_COLUMN = 1; // walk frame with the arms by the sides
const HEAD_ROWS = 15; // rows of the frame above the shoulders
const BODY_DROP = 4; // the head is deeper than the body, so lying flat needs the body lowered
const STUMBLE_SECONDS = 0.1;
const TUMBLE_SECONDS = 0.26;

const COLORS = {
    C: "#fbe7b5",
    K: "#120e24",
    R: "#ff7a87",
    O: "#ff9f43",
    Y: "#ffd45c",
};
const BUG = [
    "..C...C..",
    "...CKC...",
    "C.RRKRR.C",
    ".CRKKRRC.",
    "C.RRKKR.C",
    ".CRRKRRC.",
    "C..RKR..C",
];
const ART = {
    bug: BUG,
    bugs: BUG.map((row) => row + row),
    firewall: [
        "...Y...",
        ".Y.Y...",
        ".YYYY.Y",
        "YYOOYYY",
        "KKKKKKK",
        "OOKOOOO",
        "KKKKKKK",
        "OOOOKOO",
        "KKKKKKK",
        "OOKOOOO",
        "KKKKKKK",
        "OOOOKOO",
    ],
};

const screen = document.getElementById("game-screen");
const playerButton = document.getElementById("player");
const hint = document.getElementById("screen-hint");
const spriteSheet = new Image();
spriteSheet.src = new URL("../assets/images/nana_sprite.png", import.meta.url).href;

hint.textContent = "TAP NANA TO PLAY";
playerButton.addEventListener("click", play);

// Storage can be blocked (private windows, strict settings). The game works without a saved best.
function loadBest() {
    try {
        return Number(localStorage.getItem(BEST_SCORE_KEY)) || 0;
    } catch {
        return 0;
    }
}

function saveBest(best) {
    try {
        localStorage.setItem(BEST_SCORE_KEY, String(best));
    } catch (error) {
        console.warn("Best score kept only until this page closes:", error);
    }
}

function createElement(tag, className, attributes = {}) {
    const element = document.createElement(tag);
    element.className = className;
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    return element;
}

function drawPixels(ctx, rows, left, top) {
    rows.forEach((row, y) => {
        [...row].forEach((key, x) => {
            if (key === ".") return;
            ctx.fillStyle = COLORS[key];
            ctx.fillRect(left + x, top + y, 1, 1);
        });
    });
}

function draw(ctx, game) {
    const { width, height } = ctx.canvas;
    const groundTop = height - GROUND_HEIGHT;
    ctx.clearRect(0, 0, width, height);

    const tile = 6;
    const offset = Math.floor(game.distance) % (tile * 2);
    for (let x = -offset, i = 0; x < width; x += tile, i++) {
        ctx.fillStyle = i % 2 ? "#262046" : "#1c1636";
        ctx.fillRect(x, groundTop, tile, GROUND_HEIGHT);
    }
    ctx.fillStyle = "#7ee06b";
    ctx.fillRect(0, groundTop, width, 1);

    game.obstacles.forEach((obstacle) => {
        drawPixels(ctx, ART[obstacle.kind], Math.round(obstacle.x), groundTop - obstacle.height);
    });

    if (!spriteSheet.naturalWidth) return; // drawing an image that failed to load throws
    const feet = groundTop - Math.round(game.height);
    if (game.hasTripped) {
        drawFall(ctx, game.tripSeconds, feet);
        return;
    }
    const column = game.height > 0 ? 0 : Math.floor(game.distance / FRAME_DISTANCE) % 4;
    ctx.drawImage(spriteSheet, column * CELL, WALK_ROW, CELL, CELL, PLAYER_X, feet - CELL, CELL, CELL);
}

// Stumble forward, tumble, then lie face down.
function drawFall(ctx, seconds, feet) {
    const left = FALL_COLUMN * CELL;
    if (seconds < STUMBLE_SECONDS) {
        for (let y = 0; y < CELL; y++) { // lean by shifting each row, which keeps the pixels crisp
            const lean = Math.round(((CELL - y) / CELL) * 7);
            ctx.drawImage(spriteSheet, left, WALK_ROW + y, CELL, 1, PLAYER_X + lean, feet - CELL + y, CELL, 1);
        }
        return;
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (seconds < TUMBLE_SECONDS) {
        ctx.translate(PLAYER_X + 16, feet - 13);
        ctx.rotate(Math.PI / 4);
        ctx.drawImage(spriteSheet, left, WALK_ROW, CELL, CELL, -CELL / 2, -CELL / 2, CELL, CELL);
    } else {
        ctx.translate(PLAYER_X + 16, feet - 8);
        ctx.rotate(Math.PI / 2); // from here, sprite x points down to the ground
        const lying = LYING_COLUMN * CELL;
        const bodyRows = CELL - HEAD_ROWS;
        ctx.drawImage(spriteSheet, lying, WALK_ROW + HEAD_ROWS, CELL, bodyRows,
            -CELL / 2 + BODY_DROP, HEAD_ROWS - CELL / 2, CELL, bodyRows);
        ctx.drawImage(spriteSheet, lying, WALK_ROW, CELL, HEAD_ROWS, -CELL / 2, -CELL / 2, CELL, HEAD_ROWS);
    }
    ctx.restore();
}

function play() {
    const root = createElement("div", "game");
    const canvas = createElement("canvas", "game__canvas", {
        tabindex: "0",
        role: "application",
        "aria-label": "Runner game. Press Space to jump and Escape to quit.",
    });
    const quitButton = createElement("button", "game__quit", { type: "button", "aria-label": "Quit the game" });
    quitButton.textContent = "X";
    const scoreText = createElement("p", "game__score", { "aria-hidden": "true" });
    const message = createElement("p", "game__message", { role: "status" });
    const ouch = createElement("span", "player__bubble game__ouch", { "aria-hidden": "true" });
    ouch.textContent = "OUCH!";
    root.append(canvas, scoreText, message, ouch, quitButton);

    const ctx = canvas.getContext("2d");
    const listeners = new AbortController();
    const idleHint = hint.textContent;
    let best = loadBest();
    let game;
    let state; // "running", "paused" or "over"
    let overAt = 0;
    let previousTime = 0;
    let frameRequest = 0;
    let howToTimer = 0;

    function fitCanvas() {
        const pixel = screen.clientWidth < 420 ? 3 : 4;
        canvas.width = Math.ceil(screen.clientWidth / pixel);
        canvas.height = Math.ceil(screen.clientHeight / pixel);
        canvas.style.width = `${canvas.width * pixel}px`;
        canvas.style.height = `${canvas.height * pixel}px`;
        root.style.setProperty("--px", `${pixel}px`);
        if (!game) return;
        game.width = canvas.width;
        render();
    }

    function render() {
        draw(ctx, game);
        const pad = (n) => String(n).padStart(5, "0");
        ouch.classList.toggle("is-shown", game.hasTripped && game.tripSeconds >= TUMBLE_SECONDS);
        scoreText.textContent = `HI ${pad(best)}  ${pad(score(game))}`;
    }

    function setState(next, text) {
        state = next;
        clearTimeout(howToTimer);
        message.textContent = text;
        screen.classList.toggle("is-frozen", next !== "running");
        cancelAnimationFrame(frameRequest);
        if (next === "running") {
            previousTime = performance.now();
            frameRequest = requestAnimationFrame(tick);
        }
    }

    function start() {
        game = createRunner(canvas.width);
        setState("running", "SPACE OR TAP\nTO JUMP");
        howToTimer = setTimeout(() => { message.textContent = ""; }, HOW_TO_MS);
    }

    function pause() {
        if (state === "running") setState("paused", "PAUSED\nTAP TO GO ON");
    }

    function endRound() {
        const final = score(game);
        const isNewBest = final > best;
        if (isNewBest) {
            best = final;
            saveBest(best);
        }
        overAt = performance.now();
        setState("over", `${isNewBest ? "NEW BEST" : "GAME OVER"}: ${final}\nTAP TO RETRY`);
    }

    function tick(now) {
        step(game, Math.min(MAX_FRAME_SECONDS, Math.max(0, now - previousTime) / 1000));
        previousTime = now;
        if (game.isOver) endRound();
        else frameRequest = requestAnimationFrame(tick);
        render();
    }

    function press() {
        if (state === "running") jump(game);
        else if (state === "paused") setState("running", "");
        else if (performance.now() - overAt > RETRY_DELAY_MS) start();
    }

    function quit() {
        cancelAnimationFrame(frameRequest);
        clearTimeout(howToTimer);
        listeners.abort();
        resizeObserver.disconnect();
        visibilityObserver.disconnect();
        root.remove();
        screen.classList.remove("is-playing", "is-frozen");
        hint.textContent = idleHint;
        playerButton.focus({ preventScroll: true });
    }

    const { signal } = listeners;
    canvas.addEventListener("pointerdown", (event) => {
        if (event.button === 0) press();
    }, { signal });
    canvas.addEventListener("keydown", (event) => {
        if (!["Space", "ArrowUp", "KeyW", "Enter"].includes(event.code)) return;
        event.preventDefault(); // Space and arrows would scroll the page
        if (!event.repeat || state === "running") press();
    }, { signal });
    root.addEventListener("keydown", (event) => {
        if (event.code === "Escape") quit();
    }, { signal });
    canvas.addEventListener("blur", pause, { signal });
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) pause();
    }, { signal });
    quitButton.addEventListener("click", quit, { signal });

    const resizeObserver = new ResizeObserver(fitCanvas);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) pause();
    });

    screen.append(root);
    screen.classList.add("is-playing");
    hint.textContent = "SPACE / TAP = JUMP";
    fitCanvas();
    start();
    render();
    canvas.focus({ preventScroll: true });
    resizeObserver.observe(screen);
    visibilityObserver.observe(screen);
}
