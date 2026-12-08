import { ChameleonBolometerGame } from './game.js';

window.addEventListener('DOMContentLoaded', () => {
  const game = new ChameleonBolometerGame();
  game.init();
  window.__CHAMELEON_BOLOMETER__ = game;
});
