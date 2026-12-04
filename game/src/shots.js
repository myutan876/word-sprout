// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot, so the frame
// is what a short game really looks like and the same seed always gives the same frame.
// The play pilot chases letters that keep the sprout alive and harvests finished words; the
// end pilot chases weeds on purpose, so it loses its lives the way a hurried player does.

import { FIELD, LETTER, POT, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 600;

/** Steer the pot toward `targetX` (the centre of the letter to catch), or 0 to hold still. */
function steerToward(state, targetX) {
  if (targetX === null) return 0;
  const centre = state.potX + POT.width / 2;
  if (targetX > centre + 10) return 1;
  if (targetX < centre - 10) return -1;
  return 0;
}

/** The lowest falling letter that would keep the sprout alive, or null. */
function lowestGoodLetter(world) {
  const { state, dictionary } = world;
  let best = null;
  for (const item of state.letters) {
    if (!item.active) continue;
    if (!dictionary.prefixes.has(state.word + item.letter)) continue;
    if (best === null || item.y > best.y) best = item;
  }
  return best;
}

/** The lowest falling letter that would kill the sprout (a weed), or null. */
function lowestWeedLetter(world) {
  const { state, dictionary } = world;
  let best = null;
  for (const item of state.letters) {
    if (!item.active) continue;
    if (dictionary.prefixes.has(state.word + item.letter)) continue;
    if (best === null || item.y > best.y) best = item;
  }
  return best;
}

/** The play pilot: catch good letters, dodge weeds near the pot, harvest grown words. */
function playPilot(world) {
  const { state, dictionary } = world;
  // 1. Dodge first: a weed about to land in the pot while the pot stays put.
  for (const item of state.letters) {
    if (!item.active) continue;
    if (dictionary.prefixes.has(state.word + item.letter)) continue;
    const timeToPot = (POT.y - (item.y + LETTER.size)) / item.speed;
    if (timeToPot > 0 && timeToPot < 0.9
      && item.x + LETTER.size > state.potX && item.x < state.potX + POT.width) {
      const away = item.x + LETTER.size / 2 < state.potX + POT.width / 2 ? 1 : -1;
      return { direction: away, harvest: false };
    }
  }
  // 2. Chase the good letter that lands soonest among the ones the pot can still reach.
  let best = null;
  let bestTime = Infinity;
  for (const item of state.letters) {
    if (!item.active) continue;
    if (!dictionary.prefixes.has(state.word + item.letter)) continue;
    const timeToPot = (POT.y - (item.y + LETTER.size)) / item.speed;
    if (timeToPot < 0) continue;
    const dist = Math.abs((item.x + LETTER.size / 2) - (state.potX + POT.width / 2));
    if (dist / POT.speed <= timeToPot + 0.05 && timeToPot < bestTime) {
      best = item;
      bestTime = timeToPot;
    }
  }
  if (best !== null) return { direction: steerToward(state, best.x + LETTER.size / 2), harvest: false };
  return { direction: steerToward(state, FIELD.width / 2), harvest: false };
}

/** The end pilot: chase the lowest weed until the lives run out. */
function endPilot(world) {
  const { state } = world;
  const weed = lowestWeedLetter(world);
  if (weed !== null) return { direction: steerToward(state, weed.x + LETTER.size / 2), harvest: false };
  const good = lowestGoodLetter(world);
  if (good !== null) return { direction: steerToward(state, good.x + LETTER.size / 2), harvest: false };
  return { direction: 0, harvest: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, null, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const isEnd = name === 'end';
  const limit = isEnd ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let over = false;
  // The end scene first plays well, so the game-over screen shows a real score and real
  // harvested words, and only then chases weeds until the lives run out.
  const warmupSteps = isEnd ? 20 / STEP : 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    const { state, dictionary } = world;
    const chasingWeeds = isEnd && (state.score > 0 || index >= warmupSteps);
    const move = chasingWeeds ? endPilot(world) : playPilot(world);
    // Harvest a finished word of 3+ letters while playing well; never while chasing weeds.
    const ready = !chasingWeeds && state.word.length >= 3 && dictionary.words.has(state.word);
    const events = world.step(STEP, move.direction, null, ready || move.harvest, false);
    if (events & EVENT_OVER) {
      over = true;
      break;
    }
    // The play scene stops once a harvest has banked points and a new sprout is growing.
    if (!isEnd && state.score > 0 && state.word.length >= 2 && index > 12 / STEP) break;
  }
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
