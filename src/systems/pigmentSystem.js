import { SPECTRA, SPECTRUM_ORDER } from '../config.js';

/** Validates whether a spectrum identifier exists in SPECTRA. */
export function isValidSpectrum(spectrumId) {
  return Object.prototype.hasOwnProperty.call(SPECTRA, spectrumId);
}

export function getSpectrumInfo(spectrumId) {
  return SPECTRA[spectrumId] || SPECTRA.cyan;
}

export function selectSpectrum(bolometer, spectrumId) {
  if (!bolometer || !isValidSpectrum(spectrumId)) {
    return false;
  }
  if (bolometer.activeSpectrum === spectrumId) {
    return true;
  }
  bolometer.activeSpectrum = spectrumId;
  bolometer.spectrumTransition = 1;
  return true;
}

export function cycleSpectrum(bolometer, direction = 1) {
  if (!bolometer) return null;
  const currentIndex = SPECTRUM_ORDER.indexOf(bolometer.activeSpectrum);
  const safeIndex = currentIndex === -1 ? 0 : currentIndex;
  const nextIndex = (safeIndex + direction + SPECTRUM_ORDER.length) % SPECTRUM_ORDER.length;
  const nextId = SPECTRUM_ORDER[nextIndex];
  selectSpectrum(bolometer, nextId);
  return nextId;
}

export function isSpectrumMatch(bolometer, heatSource) {
  if (!bolometer || !heatSource) return false;
  return bolometer.activeSpectrum === heatSource.spectrum;
}
