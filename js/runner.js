// Rules of the runner game. No DOM or drawing here, so it can be tested on its own.
// Distances are in sprite pixels, times in seconds.

export const PLAYER_X = 4;
const HITBOX = { left: PLAYER_X + 6, right: PLAYER_X + 13 };

const JUMP_HEIGHT = 26;
const JUMP_SECONDS = 0.68;
const GRAVITY = (8 * JUMP_HEIGHT) / JUMP_SECONDS ** 2;
const JUMP_SPEED = (GRAVITY * JUMP_SECONDS) / 2;
const JUMP_BUFFER_SECONDS = 0.12; // a press just before landing still counts

const MAX_STEP_SECONDS = 1 / 120; // short enough that fast obstacles cannot skip past the player
const SPEED_UP_PER_CLEAR = 0.1; // of the starting speed, with no upper limit
const TRIP_SECONDS = 0.8; // from hitting an obstacle to lying still
const TRIP_HOP_SPEED = 60;
const TWO_BUGS_MIN_SPEED = 65; // slower than this, two bugs are too wide to clear comfortably

export const OBSTACLES = {
    bug: { width: 9, height: 7 },
    bugs: { width: 18, height: 7 },
    firewall: { width: 7, height: 12 },
};

export function createRunner(width, random = Math.random) {
    // Narrow screens show less of the road ahead, so they start slower.
    const baseSpeed = Math.min(82, Math.max(52, width * 0.5));
    return {
        width,
        random,
        baseSpeed,
        speed: baseSpeed,
        seconds: 0,
        distance: 0,
        height: 0, // of the player's feet above the ground
        velocity: 0,
        jumpBuffer: 0,
        obstacles: [],
        untilNextObstacle: baseSpeed * 0.8,
        cleared: 0,
        hasTripped: false,
        tripSeconds: 0,
        isOver: false, // true once the player has tripped and come to rest
    };
}

export function score(game) {
    return Math.floor(game.seconds * 10);
}

export function jump(game) {
    game.jumpBuffer = JUMP_BUFFER_SECONDS;
}

export function step(game, dt) {
    const parts = Math.max(1, Math.ceil(dt / MAX_STEP_SECONDS));
    for (let i = 0; i < parts; i++) advance(game, dt / parts);
}

function advance(game, dt) {
    if (game.isOver) return;
    if (game.hasTripped) {
        fall(game, dt);
        return;
    }
    game.seconds += dt;
    if (game.height === 0 && game.jumpBuffer > 0) {
        game.velocity = JUMP_SPEED;
        game.jumpBuffer = 0;
    }
    game.jumpBuffer = Math.max(0, game.jumpBuffer - dt);

    applyGravity(game, dt);
    moveWorld(game, game.speed * dt);
    countCleared(game);
    addObstacles(game);
    if (game.obstacles.some((obstacle) => isHit(game, obstacle))) trip(game);
}

function trip(game) {
    game.hasTripped = true;
    game.velocity = TRIP_HOP_SPEED; // momentum throws the player over the obstacle
}

function fall(game, dt) {
    game.tripSeconds += dt;
    applyGravity(game, dt);
    const slowdown = Math.max(0, 1 - game.tripSeconds / TRIP_SECONDS);
    moveWorld(game, game.speed * slowdown * dt);
    game.isOver = game.tripSeconds >= TRIP_SECONDS && game.height === 0;
}

function applyGravity(game, dt) {
    game.height += game.velocity * dt - (GRAVITY * dt * dt) / 2;
    game.velocity -= GRAVITY * dt;
    if (game.height <= 0) {
        game.height = 0;
        game.velocity = 0;
    }
}

function moveWorld(game, travelled) {
    game.distance += travelled;
    game.untilNextObstacle -= travelled;
    game.obstacles.forEach((obstacle) => { obstacle.x -= travelled; });
    game.obstacles = game.obstacles.filter((obstacle) => obstacle.x + obstacle.width > 0);
}

function countCleared(game) {
    game.obstacles.forEach((obstacle) => {
        if (obstacle.isCleared || obstacle.x + obstacle.width > HITBOX.left) return;
        obstacle.isCleared = true;
        game.cleared += 1;
        game.speed = game.baseSpeed * (1 + game.cleared * SPEED_UP_PER_CLEAR);
    });
}

function addObstacles(game) {
    if (game.untilNextObstacle > 0) return;
    const kinds = Object.keys(OBSTACLES).filter((kind) => kind !== "bugs" || game.speed >= TWO_BUGS_MIN_SPEED);
    const kind = kinds[Math.floor(game.random() * kinds.length)];
    game.obstacles.push({ kind, x: game.width, isCleared: false, ...OBSTACLES[kind] });
    // Always leave time to land and react before the next one.
    game.untilNextObstacle = OBSTACLES[kind].width + game.speed * (1.15 + game.random() * 0.9);
}

function isHit(game, obstacle) {
    // One pixel of leniency on every side: near misses should feel like misses.
    return obstacle.x + 1 < HITBOX.right
        && obstacle.x + obstacle.width - 1 > HITBOX.left
        && game.height < obstacle.height - 1;
}
