// src/world/world-global.mjs
// Exposes the world-geometry modules to the classic scripts as the global `PXWorld`.
import * as BeamGeometry from './beam-geometry.mjs';

window.PXWorld = Object.freeze({ BeamGeometry });
