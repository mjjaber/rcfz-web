/** Two small checks with no 3D library behind them, so every page can use them for free. */
export const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
