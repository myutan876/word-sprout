// The world: a pot that slides along the soil, letters that rain from the sky, and the sprout
// that grows one caught letter at a time. A caught letter only joins the sprout when the word
// it spells is still the start of a real word; a letter that kills the word is a weed and costs
// a life. Harvesting a finished word banks points and plants a fresh sprout.
//
// Events are bit flags the loop reads: EVENT_CAUGHT, EVENT_WEED, EVENT_HARVEST, EVENT_OVER,
// EVENT_LEVEL.

import { FIELD, GOOD_LETTER_CHANCE, HARVEST_POINTS_PER_LETTER_SQUARED, LETTER, LEVEL, LIVES, POT, STEP } from './config.js';
import { buildDictionary, goodLettersFor, wordsFrom } from './words.js';

export const EVENT_CAUGHT = 1;
export const EVENT_WEED = 2;
export const EVENT_HARVEST = 4;
export const EVENT_OVER = 8;
export const EVENT_LEVEL = 16;
export const EVENT_MISSED = 32;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function createWorld(random) {
  const dictionary = buildDictionary();
  const state = {
    potX: FIELD.width / 2 - POT.width / 2,
    potTargetX: null,
    letters: [],
    word: '',
    score: 0,
    lives: LIVES,
    level: 1,
    elapsed: 0,
    harvested: [],
    lastHarvest: null,
    feedback: '',
    feedbackKind: 'info',
    feedbackUntil: 0,
    shakeUntil: 0,
    spawnIn: 0.6,
  };
  for (let index = 0; index < 48; index += 1) {
    state.letters.push({ active: false, letter: 'A', x: 0, y: 0, speed: 0, good: false, spin: 0 });
  }

  function levelSpeed() {
    return Math.min(LETTER.speed + (state.level - 1) * LETTER.speedPerLevel, LETTER.maxSpeed);
  }

  function spawnInterval() {
    return Math.max(LETTER.interval * Math.pow(LETTER.intervalScale, state.level - 1), LETTER.minInterval);
  }

  /** Pick the next falling letter: usually one that keeps the sprout alive, sometimes a weed. */
  function pickLetter() {
    const good = goodLettersFor(dictionary, state.word);
    if (good.length > 0 && random() < GOOD_LETTER_CHANCE) {
      return { letter: good[Math.floor(random() * good.length)], good: true };
    }
    return { letter: ALPHABET[Math.floor(random() * ALPHABET.length)], good: false };
  }

  function spawnLetter() {
    for (let index = 0; index < state.letters.length; index += 1) {
      const item = state.letters[index];
      if (item.active) continue;
      const picked = pickLetter();
      item.active = true;
      item.letter = picked.letter;
      item.good = picked.good;
      item.x = 30 + random() * (FIELD.width - 60 - LETTER.size);
      item.y = -LETTER.size;
      item.speed = levelSpeed() * (0.85 + random() * 0.3);
      item.spin = (random() - 0.5) * 1.6;
      return;
    }
  }

  function say(message, kind) {
    state.feedback = message;
    state.feedbackKind = kind;
    state.feedbackUntil = state.elapsed + 2.2;
  }

  function wordsThatGrow() {
    return wordsFrom(dictionary, state.word);
  }

  /** Try to plant `letter` at the end of the sprout. Returns true when it grows. */
  function plantLetter(letter) {
    const grown = state.word + letter;
    if (!dictionary.prefixes.has(grown)) return false;
    state.word = grown;
    const count = wordsThatGrow();
    if (dictionary.words.has(grown)) {
      say(`"${grown}" is a word! SPACE to harvest, or keep growing.`, 'word');
    } else {
      say(`+${letter}  "${grown}" can still grow — ${count} word${count === 1 ? '' : 's'} ahead.`, 'good');
    }
    return true;
  }

  /** Bank the grown word when it is a whole word of 3 or more letters. */
  function harvest() {
    if (state.word.length < 3 || !dictionary.words.has(state.word)) {
      say(state.word === '' ? 'Catch letters first — then harvest a real word!' : `"${state.word}" is not a word yet — keep growing!`, 'info');
      return 0;
    }
    const points = state.word.length * state.word.length * HARVEST_POINTS_PER_LETTER_SQUARED;
    state.score += points;
    state.lastHarvest = { word: state.word, points };
    state.harvested.push(state.word);
    state.word = '';
    say(`Harvested "${state.lastHarvest.word}"! +${points} points.`, 'harvest');
    return points;
  }

  function reset() {
    state.potX = FIELD.width / 2 - POT.width / 2;
    state.potTargetX = null;
    for (const item of state.letters) item.active = false;
    state.word = '';
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.harvested = [];
    state.lastHarvest = null;
    state.feedback = '';
    state.feedbackKind = 'info';
    state.feedbackUntil = 0;
    state.shakeUntil = 0;
    state.spawnIn = 0.6;
  }

  /**
   * Advance the world one fixed step. `direction` steers the pot (-1, 0, 1); `pointerX` moves
   * it straight to the mouse when given. `attract` only rains letters for the title screen.
   * `harvestPressed` banks a finished word. Returns the events of this step.
   */
  function step(dt, direction, pointerX, harvestPressed, attract) {
    let events = 0;
    state.elapsed += dt;

    const level = Math.min(Math.floor(state.elapsed / LEVEL.seconds) + 1, LEVEL.max);
    if (level !== state.level) {
      state.level = level;
      events |= EVENT_LEVEL;
      if (!attract) say(`Level ${level} — the letters fall faster!`, 'info');
    }

    if (pointerX !== null && pointerX !== undefined) {
      state.potTargetX = pointerX - POT.width / 2;
      const diff = state.potTargetX - state.potX;
      const maxMove = POT.speed * dt;
      state.potX += Math.max(-maxMove, Math.min(maxMove, diff));
    } else {
      state.potX = Math.max(0, Math.min(FIELD.width - POT.width, state.potX + direction * POT.speed * dt));
    }

    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      spawnLetter();
      state.spawnIn = spawnInterval() * (0.7 + random() * 0.6);
    }

    const potTop = POT.y;
    for (const item of state.letters) {
      if (!item.active) continue;
      item.y += item.speed * dt;
      item.x += item.spin * dt * 20;
      if (item.x < 10) item.x = 10;
      if (item.x > FIELD.width - 10 - LETTER.size) item.x = FIELD.width - 10 - LETTER.size;
      const caught = item.y + LETTER.size >= potTop
        && item.y + LETTER.size <= potTop + POT.height + 26
        && item.x + LETTER.size > state.potX + 6
        && item.x < state.potX + POT.width - 6;
      if (caught) {
        item.active = false;
        if (attract) continue;
        if (plantLetter(item.letter)) {
          events |= EVENT_CAUGHT;
        } else {
          state.lives -= 1;
          state.shakeUntil = state.elapsed + 0.35;
          say(`WEED! "${item.letter}" can't follow "${state.word}". The sprout stays "${state.word}".`, 'weed');
          events |= EVENT_WEED;
          if (state.lives <= 0) events |= EVENT_OVER;
        }
      } else if (item.y > FIELD.groundY) {
        item.active = false;
        events |= EVENT_MISSED;
      }
    }

    if (harvestPressed && !attract) {
      if (harvest()) events |= EVENT_HARVEST;
    }

    return events;
  }

  return {
    state,
    dictionary,
    reset,
    step,
    harvest,
    plantLetter,
    wordsThatGrow,
    levelSpeed,
  };
}
