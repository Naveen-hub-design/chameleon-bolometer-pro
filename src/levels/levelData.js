import { LEVEL_1_CONFIG } from './level1.js';
import { LEVEL_2_CONFIG } from './level2.js';
import { LEVEL_3_CONFIG } from './level3.js';
import { LEVEL_4_CONFIG } from './level4.js';
import { LEVEL_5_CONFIG } from './level5.js';
import { createPlayer } from '../entities/player.js';
import { createBolometer } from '../entities/bolometer.js';
import { createHeatSource } from '../entities/heatSource.js';
import { createPredator } from '../entities/predator.js';
import { createCrystal } from '../entities/crystal.js';
import { createBalanceBeam } from '../entities/balanceBeam.js';

export const LEVELS = [
  LEVEL_1_CONFIG,
  LEVEL_2_CONFIG,
  LEVEL_3_CONFIG,
  LEVEL_4_CONFIG,
  LEVEL_5_CONFIG,
];

export function getLevelConfig(levelId) {
  return LEVELS.find((lvl) => lvl.id === levelId) || LEVEL_1_CONFIG;
}

export function buildLevelInstance(levelId) {
  const config = getLevelConfig(levelId);
  const zones = config.scanningZones && config.scanningZones.length > 0
    ? config.scanningZones.map((z) => ({ ...z }))
    : [{ id: 'default', x: config.bolometer.originX, y: 555, label: 'Canopy Stand' }];
  const rawZoneIdx = Number.isInteger(config.defaultZoneIndex) ? config.defaultZoneIndex : 0;
  const startZoneIdx = Math.max(0, Math.min(zones.length - 1, rawZoneIdx));
  const startZone = zones[startZoneIdx];

  const player = createPlayer(startZone.x, startZone.y);
  player.activeZoneIndex = startZoneIdx;

  return {
    config,
    scanningZones: zones,
    obstacles: (config.obstacles || []).map((obs) => ({ ...obs })),
    player,
    bolometer: createBolometer({
      ...config.bolometer,
      originX: startZone.x,
      originY: startZone.y - 40,
      activeSpectrum: 'cyan',
    }),
    heatSources: config.heatSources.map((src) => createHeatSource(src)),
    predators: config.predators.map((pred) => createPredator(pred)),
    beam: createBalanceBeam(config.beam),
    crystal: createCrystal(),
    exit: { ...config.exit },
  };
}
