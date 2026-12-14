// src/platform/platform.js
// Platform adapter (docs/MOBILE-PLAN.md, section 3): the one place that knows whether PositionXR runs in a browser
// or inside the Capacitor app (iOS, Android). Core code (positioning, figure, imaging, grading) never calls it;
// services (storage, accounts, the interface shell) do. This file is the web implementation, which is also valid
// inside Capacitor's web view; native implementations (Preferences, App lifecycle, Network plugins) replace
// individual services when the native projects are added (M3), keeping the same interface.
const PXP = (() => {
  const g = typeof window !== 'undefined' ? window : globalThis;
  const cap = g.Capacitor;
  const kind = cap && typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'web';   // 'web' | 'ios' | 'android'
  const listen = (target, type, fn) => { try { if (target && target.addEventListener) target.addEventListener(type, fn); } catch (e) { /* no events here */ } };

  // key/value strings on this device; never throws (private mode, quota, no storage)
  const storage = {
    get(key) { try { return g.localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { g.localStorage.setItem(key, value); return true; } catch (e) { return false; } },
    remove(key) { try { g.localStorage.removeItem(key); return true; } catch (e) { return false; } },
  };

  // connectivity: features that need the network (accounts, sync) use it; the simulator itself never does
  const netFns = [];
  const net = {
    online() { try { return g.navigator ? g.navigator.onLine !== false : true; } catch (e) { return true; } },
    on(fn) { netFns.push(fn); },
  };
  listen(g, 'online', () => netFns.forEach(f => f(true)));
  listen(g, 'offline', () => netFns.forEach(f => f(false)));

  // app lifecycle: 'pause' when the app goes to the background (or the tab is hidden), 'resume' when it returns
  const life = { pause: [], resume: [] };
  const lifecycle = { on(type, fn) { if (life[type]) life[type].push(fn); } };
  listen(g.document, 'visibilitychange', () => { const t = g.document.hidden ? 'pause' : 'resume'; life[t].forEach(f => f()); });

  return { kind, native: kind !== 'web', storage, net, lifecycle };
})();
