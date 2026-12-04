// The renderer: everything the player sees, painted on one canvas. The field is a fixed
// 1280x720, scaled to the window, so letters and words stay big and readable at any size.
// Four screens: title (with the how-to-play panel), play, paused and game over.

import { FIELD, LETTER, PALETTE, POT, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const WORD_Y = 118;
const FEEDBACK_Y = 252;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, weight, align) {
    ctx.font = `${weight || 700} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawBackground(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun, low on the right so it never sits behind the score and lives at the top.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1130, 215, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 77, 0.18)';
    ctx.beginPath();
    ctx.arc(1130, 215, 66, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(242, 246, 239, 0.10)';
    for (const [cx, cy, cw] of [[220, 90, 150], [520, 60, 190], [820, 120, 130]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw / 2, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soil.
    ctx.fillStyle = PALETTE.soilTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = PALETTE.soil;
    ctx.fillRect(0, FIELD.groundY + 10, FIELD.width, FIELD.height - FIELD.groundY - 10);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (let x = 40; x < FIELD.width; x += 90) {
      ctx.beginPath();
      ctx.ellipse(x, FIELD.groundY + 30, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** The sprout in the pot: a stem that grows a leaf for every letter in the word. */
  function drawSprout(state) {
    const cx = state.potX + POT.width / 2;
    const baseY = POT.y + 8;
    const height = 12 + state.word.length * 16;
    ctx.strokeStyle = PALETTE.sproutDark;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 14, baseY - height / 2, cx - 4, baseY - height);
    ctx.stroke();
    const leaves = Math.min(state.word.length, 8);
    for (let i = 0; i < leaves; i += 1) {
      const t = (i + 1) / (leaves + 1);
      const lx = cx + 14 * (1 - t) - 4 * t + (i % 2 === 0 ? -16 : 16);
      const ly = baseY - height * t;
      ctx.fillStyle = i % 2 === 0 ? PALETTE.leaf : PALETTE.sprout;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 15, 8, i % 2 === 0 ? -0.5 : 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.word.length > 0) {
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(cx - 4, baseY - height - 8, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPot(state) {
    const x = state.potX;
    ctx.fillStyle = PALETTE.potRim;
    roundRect(x - 6, POT.y, POT.width + 12, 16, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.pot;
    ctx.beginPath();
    ctx.moveTo(x + 4, POT.y + 14);
    ctx.lineTo(x + POT.width - 4, POT.y + 14);
    ctx.lineTo(x + POT.width - 14, POT.y + POT.height);
    ctx.lineTo(x + 14, POT.y + POT.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(x + 12, POT.y + 20, 8, POT.height - 26);
  }

  function drawLetters(state) {
    for (const item of state.letters) {
      if (!item.active) continue;
      const cx = item.x + LETTER.size / 2;
      const cy = item.y + LETTER.size / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(item.spin * 0.12);
      ctx.fillStyle = item.good ? PALETTE.letterTile : '#f3d9c8';
      roundRect(-LETTER.size / 2, -LETTER.size / 2, LETTER.size, LETTER.size, 9);
      ctx.fill();
      ctx.strokeStyle = item.good ? PALETTE.letterTileEdge : '#d8a08a';
      ctx.lineWidth = 3;
      ctx.stroke();
      text(item.letter, 0, 2, 30, PALETTE.letterText, 800);
      ctx.restore();
    }
  }

  function drawHud(state, best) {
    text(`SCORE  ${state.score}`, 28, 34, 30, PALETTE.text, 800, 'left');
    text(`LEVEL  ${state.level}`, FIELD.width / 2, 34, 26, PALETTE.muted, 700);
    let hearts = '';
    for (let i = 0; i < 3; i += 1) hearts += i < state.lives ? '♥ ' : '♡ ';
    text(hearts.trim(), FIELD.width - 28, 34, 30, state.lives === 1 ? PALETTE.danger : '#ff8f8f', 800, 'right');
    text(`BEST  ${best}`, FIELD.width - 28, 66, 20, PALETTE.muted, 600, 'right');
  }

  function drawWordPanel(state, dictionary) {
    const panelW = 760;
    const panelX = (FIELD.width - panelW) / 2;
    ctx.fillStyle = 'rgba(29, 47, 36, 0.92)';
    roundRect(panelX, 56, panelW, 92, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    const shown = state.word === '' ? '— plant a letter —' : state.word;
    const size = state.word.length >= 7 ? 52 : 64;
    text(shown, FIELD.width / 2, WORD_Y, size, state.word === '' ? PALETTE.muted : PALETTE.text, 800);
    const isWord = state.word.length >= 3 && dictionary.words.has(state.word);
    if (state.word === '') {
      text('Catch falling letters to grow your sprout', FIELD.width / 2, 176, 22, PALETTE.muted, 600);
    } else if (isWord) {
      text(`"${state.word}" is a real word — SPACE to harvest it, or keep growing!`, FIELD.width / 2, 176, 24, PALETTE.harvest, 700);
    } else {
      text('Keep catching letters that keep it a real word…', FIELD.width / 2, 176, 22, PALETTE.muted, 600);
    }
  }

  function drawFeedback(state) {
    if (state.feedback === '' || state.elapsed > state.feedbackUntil) return;
    const colors = { good: PALETTE.sprout, word: PALETTE.gold, harvest: PALETTE.harvest, weed: PALETTE.danger, info: PALETTE.text };
    const color = colors[state.feedbackKind] || PALETTE.text;
    ctx.font = `700 26px ${FONT}`;
    const w = Math.min(1080, ctx.measureText(state.feedback).width + 60);
    ctx.fillStyle = 'rgba(13, 24, 18, 0.85)';
    roundRect((FIELD.width - w) / 2, FEEDBACK_Y - 26, w, 52, 12);
    ctx.fill();
    text(state.feedback, FIELD.width / 2, FEEDBACK_Y + 2, 26, color, 700);
  }

  function drawHarvested(state) {
    if (state.harvested.length === 0) return;
    const recent = state.harvested.slice(-6);
    text(`HARVESTED:  ${recent.join('  •  ')}`, 28, FIELD.groundY - 14, 20, PALETTE.muted, 600, 'left');
    if (state.lastHarvest !== null) {
      text(`Last harvest: ${state.lastHarvest.word}  +${state.lastHarvest.points}`, FIELD.width - 28, FIELD.groundY - 14, 20, PALETTE.gold, 700, 'right');
    }
  }

  function drawTitle(state, best) {
    drawBackground(state);
    // A demo sprout on the title screen, off to the right so it never covers the text.
    const demo = { ...state, word: 'GROW', potX: FIELD.width - 210 };
    drawSprout(demo);
    drawPot(demo);
    text('WORD SPROUT', FIELD.width / 2, 108, 96, PALETTE.text, 900);
    text('Grow words. Dodge weeds.', FIELD.width / 2, 168, 32, PALETTE.sprout, 700);
    const panelW = 860;
    const panelX = (FIELD.width - panelW) / 2;
    ctx.fillStyle = 'rgba(29, 47, 36, 0.95)';
    roundRect(panelX, 212, panelW, 300, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('HOW TO PLAY', FIELD.width / 2, 248, 30, PALETTE.gold, 800);
    const lines = [
      'Letters rain from the sky. Slide the pot and catch them.',
      'A caught letter joins your sprout ONLY if the word stays',
      'the start of a real word. A letter that kills the word',
      'is a WEED — it costs a life. You have 3 lives.',
      'When your sprout spells a real word, press SPACE to',
      'harvest it for points. Longer words pay much more —',
      'but the longer it grows, the fewer letters can save it.',
    ];
    lines.forEach((line, i) => text(line, FIELD.width / 2, 292 + i * 30, 24, PALETTE.text, 600));
    text('Move: ← → or A / D, or the mouse   •   Harvest: SPACE or click   •   Pause: P', FIELD.width / 2, 548, 24, PALETTE.muted, 600);
    const pulse = 0.6 + 0.4 * Math.sin(state.elapsed * 4);
    ctx.globalAlpha = pulse;
    text('Press SPACE or click to play', FIELD.width / 2, 606, 30, PALETTE.gold, 800);
    ctx.globalAlpha = 1;
    if (best > 0) text(`Best score: ${best}`, FIELD.width / 2, 648, 22, PALETTE.muted, 600);
  }

  function drawOver(state, best) {
    drawBackground(state);
    drawPot(state);
    ctx.fillStyle = 'rgba(13, 24, 18, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('GAME OVER', FIELD.width / 2, 168, 84, PALETTE.text, 900);
    text('The weeds got your sprout.', FIELD.width / 2, 232, 28, PALETTE.muted, 600);
    text(`SCORE  ${state.score}`, FIELD.width / 2, 316, 56, PALETTE.gold, 900);
    text(`Best: ${best}`, FIELD.width / 2, 372, 26, PALETTE.muted, 700);
    if (state.harvested.length > 0) {
      text('Words you harvested:', FIELD.width / 2, 428, 26, PALETTE.text, 700);
      const words = state.harvested.join('  •  ');
      text(words, FIELD.width / 2, 468, 28, PALETTE.sprout, 700);
      text(`${state.harvested.length} word${state.harvested.length === 1 ? '' : 's'} harvested`, FIELD.width / 2, 508, 22, PALETTE.muted, 600);
    } else {
      text('No words harvested this time — try again!', FIELD.width / 2, 448, 26, PALETTE.text, 700);
    }
    const pulse = 0.6 + 0.4 * Math.sin(state.elapsed * 4);
    ctx.globalAlpha = pulse;
    text('Press SPACE or click to play again', FIELD.width / 2, 580, 30, PALETTE.gold, 800);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(13, 24, 18, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', FIELD.width / 2, 330, 72, PALETTE.text, 900);
    text('Press P or SPACE to keep playing', FIELD.width / 2, 396, 26, PALETTE.muted, 600);
  }

  function draw(state, screen, best, dictionary) {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (state.shakeUntil > state.elapsed) {
      const dx = (Math.random() - 0.5) * 10;
      const dy = (Math.random() - 0.5) * 8;
      ctx.translate(dx, dy);
    }
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    if (screen === SCREEN_OVER) {
      drawOver(state, best);
      return;
    }
    drawBackground(state);
    drawWordPanel(state, dictionary);
    drawFeedback(state);
    drawLetters(state);
    drawSprout(state);
    drawPot(state);
    drawHarvested(state);
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw };
}
