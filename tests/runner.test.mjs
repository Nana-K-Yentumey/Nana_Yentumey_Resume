import assert from "node:assert/strict";
import { test } from "node:test";
import { createRunner, jump, PLAYER_X, score, step } from "../js/runner.js";

const FRAME = 1 / 60;
const PHONE = 84;
const DESKTOP = 165;

// Small seeded generator, so every run of the tests sees the same obstacles.
function seeded(seed) {
    let state = seed;
    return () => {
        state = (state * 1664525 + 1013904223) % 2 ** 32;
        return state / 2 ** 32;
    };
}

function run(game, seconds, beforeStep = () => {}, frame = FRAME) {
    for (let t = 0; t < seconds && !game.isOver; t += frame) {
        beforeStep(game);
        step(game, frame);
    }
}

// Jumps when the next obstacle is `reactionSeconds` away from the player's cell.
const jumpAhead = (reactionSeconds) => (game) => {
    const next = game.obstacles.find((o) => o.x > PLAYER_X + 13);
    if (next && next.x - (PLAYER_X + 13) < game.speed * reactionSeconds) jump(game);
};

test("ends when the player never jumps", () => {
    const game = createRunner(DESKTOP, seeded(1));
    run(game, 10);
    assert.equal(game.isOver, true);
});

for (const [name, width] of [["phone", PHONE], ["desktop", DESKTOP]]) {
    // The jump window that works at both frame rates. At 30 fps a press can register a frame late.
    for (const reaction of [0.12, 0.2, 0.28]) {
        for (const framesPerSecond of [60, 30]) {
            test(`jumping ${reaction}s ahead always survives on a ${name} at ${framesPerSecond} fps`, () => {
                for (let seed = 1; seed <= 25; seed++) {
                    const game = createRunner(width, seeded(seed));
                    run(game, 120, jumpAhead(reaction), 1 / framesPerSecond);
                    assert.equal(game.isOver, false, `seed ${seed} lost at ${game.seconds}s`);
                }
            });
        }
    }
}

test("a jump goes up and lands back on the ground", () => {
    const game = createRunner(DESKTOP, seeded(1));
    jump(game);
    run(game, 0.34);
    assert.ok(game.height > 24);
    run(game, 0.4);
    assert.equal(game.height, 0);
});

test("pressing jump in mid-air does not jump again", () => {
    const game = createRunner(DESKTOP, seeded(1));
    jump(game);
    run(game, 0.3);
    jump(game);
    run(game, 0.45);
    assert.equal(game.height, 0);
});

test("a press just before landing jumps on landing", () => {
    const game = createRunner(DESKTOP, seeded(1));
    jump(game);
    run(game, 0.62);
    jump(game);
    run(game, 0.2);
    assert.ok(game.height > 0);
});

test("every cleared obstacle makes the game faster, without a limit", () => {
    const game = createRunner(DESKTOP, seeded(1));
    let previous = { cleared: 0, speed: game.speed };
    run(game, 180, (current) => {
        if (current.cleared > previous.cleared) assert.ok(current.speed > previous.speed);
        else assert.equal(current.speed, previous.speed);
        previous = { cleared: current.cleared, speed: current.speed };
        jumpAhead(0.19)(current);
    });
    assert.ok(game.cleared > 80);
    assert.ok(game.speed > game.baseSpeed * 2.5);
});

test("hitting an obstacle trips the player, who slides to a stop before the game ends", () => {
    const game = createRunner(DESKTOP, seeded(1));
    while (!game.hasTripped) step(game, FRAME);
    assert.equal(game.isOver, false);
    const { distance } = game;
    const finalScore = score(game);

    run(game, 0.3, jump);
    assert.equal(game.isOver, false);
    assert.ok(game.distance > distance);
    assert.ok(game.height < 10, "jump presses are ignored while falling");

    run(game, 5);
    assert.equal(game.isOver, true);
    assert.equal(game.height, 0);
    assert.equal(score(game), finalScore);
});

test("a fast game on a slow device cannot skip through an obstacle", () => {
    for (let seed = 1; seed <= 25; seed++) {
        const game = createRunner(DESKTOP, seeded(seed));
        game.speed = game.baseSpeed * 8;
        run(game, 10, undefined, 1 / 20);
        assert.equal(game.cleared, 0, `seed ${seed}`);
        assert.equal(game.hasTripped, true, `seed ${seed}`);
    }
});

test("nothing moves once the game is over", () => {
    const game = createRunner(DESKTOP, seeded(1));
    run(game, 10);
    const { distance } = game;
    step(game, 1);
    assert.equal(game.distance, distance);
});
