export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;

export const TOTAL_LEVELS = 5;

export const SPECTRA = {
  cyan: {
    id: 'cyan',
    name: 'Cyan',
    wavelength: '490 nm',
    key: '1',
    color: '#00f0ff',
    glow: 'rgba(0, 240, 255, 0.45)',
    freq: 660,
  },
  green: {
    id: 'green',
    name: 'Green',
    wavelength: '535 nm',
    key: '2',
    color: '#39ff7a',
    glow: 'rgba(57, 255, 122, 0.45)',
    freq: 554,
  },
  amber: {
    id: 'amber',
    name: 'Amber',
    wavelength: '590 nm',
    key: '3',
    color: '#ffb300',
    glow: 'rgba(255, 179, 0, 0.45)',
    freq: 440,
  },
  magenta: {
    id: 'magenta',
    name: 'Magenta',
    wavelength: '650 nm',
    key: '4',
    color: '#ff2e93',
    glow: 'rgba(255, 46, 147, 0.45)',
    freq: 784,
  },
};

export const SPECTRUM_ORDER = ['cyan', 'green', 'amber', 'magenta'];

export const GAME_STATES = {
  MAIN_MENU: 'MAIN_MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  INSTRUCTIONS: 'INSTRUCTIONS',
  SETTINGS: 'SETTINGS',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  FAILED: 'FAILED',
  CAMPAIGN_VICTORY: 'CAMPAIGN_VICTORY',
};

export const SAVE_STORAGE_KEY = 'chameleon_bolometer_save_v1';
