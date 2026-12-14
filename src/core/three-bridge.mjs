// src/core/three-bridge.mjs
// Loads the vendored Three.js (see vendor/three/VERSION.md) as ES modules and exposes it as the global
// `THREE` the classic scripts expect. It runs first: index.html marks every later script `defer`,
// and module and deferred scripts execute in document order.
import * as THREE_NS from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Keep r147-era colour behaviour while the existing renderer is unchanged: colours and the figure's
// shading were tuned without colour management. The 3D room (Phase 3b) opts into sRGB output itself.
THREE_NS.ColorManagement.enabled = false;

window.THREE = Object.freeze({ ...THREE_NS, GLTFLoader });
