# PositionXR cross-platform and store readiness: audit and proposal

Status: proposal (2026-12-14). **M0 and M1 approved** (2026-12-14); M0 done except the GitHub remote, which needs
the repository created under your account; the M1 spike is on branch `spike/capacitor`. Later phases are not approved. Nothing in this document has been built. Each phase
below starts only after approval. Store rules change often: every policy point marked *(verify at submission)* must
be checked against Apple's App Review Guidelines and Google Play's policy centre at the time it is acted on.

Goal: one product with one shared core (positioning, patient model, radiographic renderer, projection library,
grading) delivered to desktop and mobile browsers, iPhone, iPad, Android phones and Android tablets.

---

## 1. Short answers to the eight questions

1. **Is Capacitor the best approach?** Yes. PositionXR is a static HTML/CSS/JS app with no framework and no bundler,
   whose core is WebGL through Three.js. Capacitor runs exactly that in the platform web view (WKWebView on iOS,
   Android System WebView), served from inside the app package, with native plugins for what the web cannot do.
   It needs no rewrite and no bundler: plugins are reachable through the global `Capacitor.Plugins` object.
   The alternatives are worse fits: React Native or Flutter would mean rewriting the simulator (the renderer and
   grading are web code); a pure PWA cannot ship in the App Store and has no in-app purchases; Cordova is the older
   predecessor of Capacitor; Tauri mobile is less mature for store distribution.
2. **What has to change?** Little in the core, a few things around it (section 3): vendor `supabase-js` (it loads from
   a CDN today), add a build step that copies the shipped files into one web folder, put device features behind a small
   platform adapter (storage, app lifecycle, back button, links, haptics, network), add account deletion, and
   check the x-ray renderer's half-float readback on real mobile GPUs. Grading and imaging do not change.
3. **Dependencies that could block store deployment?** Two, both fixable: `supabase-js` loaded from jsDelivr (remote
   code at runtime is a review risk on iOS and breaks offline use) and account creation without in-app account
   deletion (Apple and Google both require deletion when an app lets users create accounts). Three.js is vendored and
   MIT licensed; BodyParts3D is CC BY 4.0 and is already credited in the app. No other runtime dependencies exist.
4. **What could stop the 3D room performing on mobile?** Mainly: (a) the x-ray image is rendered into a half-float
   target and read back on the CPU, which some mobile GPUs do not support (must be tested first; a fallback is
   possible without changing the imaging model), (b) three WebGL contexts at once (room, tube's-eye view, figure/x-ray),
   which costs GPU memory, (c) pose solving that takes 70-200 ms on a desktop and will be several times slower on
   low-end phones, (d) the table view re-rendering a 720x880 PNG on changes even when the 2D views are not shown,
   (e) high device pixel ratios. Section 11 has the details and the test plan.
5. **Native capabilities needed:** app lifecycle (pause/resume), Android back button, status bar, splash screen,
   keyboard handling, preferences storage, secure storage for the session, network status, haptics (optional),
   in-app browser for privacy policy and account pages, deep links (password reset, email confirmation), in-app
   purchases (later), crash reporting (later). All exist as official Capacitor plugins or established community
   or vendor plugins.
6. **Review requirements:** a meaningful native-feeling app (the 3D simulator already is far beyond a repackaged
   website), working demo account and review notes, in-app account deletion, privacy policy and privacy labels / data
   safety form, Apple privacy manifest, purchases through Apple and Google billing for digital content sold in the
   app with a Restore Purchases control, the educational/not-for-clinical-use disclaimer (already present), current
   target API level on Android, store screenshots for each device class. Section 14.
7. **Can the browser version stay undisturbed?** Yes. The browser version remains the development target: `npm start`
   and the regression sweep work as today. Native projects live in their own folders and consume a copy of the web
   files produced by a build script. No source file has to know whether it runs in Capacitor except through the
   platform adapter, whose web implementation is what runs today.
8. **Recommended sequence:** a few small, non-disruptive groundwork changes now (vendor supabase-js, build script,
   platform adapter, GitHub remote), then an early **device spike** (a throwaway Capacitor wrapper to test WebGL,
   memory and touch on real phones) while Phase 3 continues, then proper Android and iOS projects once Phase 3's room
   and positioning stabilise, then accounts and deletion, then offline polish, then payments, then store release.
   Section 13.

---

## 2. Audit of the current architecture

| Area | Current state | Mobile/store impact |
|---|---|---|
| App structure | Static files; ES modules then deferred classic scripts; import map for Three.js | Works in Capacitor unchanged. Import maps need iOS 16.4+ (Safari 16.4) and Chromium 89+ web views |
| Three.js | r187, vendored in `vendor/three/` (2.4 MB) | Good: offline, no remote code |
| supabase-js | 2.45.4 from `cdn.jsdelivr.net` (`index.html`) | **Must vendor**: offline, remote code risk on iOS |
| Supabase project | URL and publishable key in `src/core/config.js` | Fine (publishable key is public by design); add per-environment config |
| Assets | `patient.glb` 2.0 MB, `skeleton.bin` 1.2 MB, fetched by relative URL | Works from the app bundle (Capacitor serves the web folder over a local scheme) |
| Storage | All persistence through `STORE` (`src/services/storage.js`), localStorage | Good seam already. iOS may evict web view storage under pressure: route `STORE` through native Preferences in the app |
| Auth session | supabase-js with `persistSession`, `detectSessionInUrl` | Session lives in localStorage; in the app use a storage adapter (Preferences or secure storage); email links need deep links instead of URL detection |
| Account deletion | Not available | **Required** by Apple and Google before submission |
| WebGL | 3 contexts: room renderer (pixel ratio capped at 1.5), tube's-eye renderer (capped at 2), figure/x-ray renderer (`preserveDrawingBuffer:true`, 720x880) | Memory and GPU budget on phones; cap pixel ratio per device class |
| X-ray renderer | Half-float render target, `readRenderTargetPixels` for the image-quality model, PNG data URL output | Half-float colour buffers and their readback are not guaranteed on mobile GPUs: test first, keep a float/8-bit fallback that produces the same image |
| Room rendering | On demand (no continuous loop) | Good for battery and heat |
| Caches | Table-view snapshots bounded (FIFO), body-pose cache cleared at 200 entries, head pictures bounded | Good; check memory after many exposures on device |
| Pose solver | 70-200 ms first solve on desktop, ~5 ms cached | Expect several times slower on low-end phones; may need a progress cue or a worker later |
| 2D table view | `drawStage()` runs on every change, renders a PNG snapshot when the pose changes, even when the 2D views group is hidden | Avoid drawing when hidden (display-only change, sweep unaffected); measure first |
| Dialogs | `confirm()` once (clear history) | Works in Capacitor (native alert); could move to the app's own dialog |
| URL switches | `?xskin=0`, `?oid=room` (development) | Harmless; not reachable in the app |
| Layout | New workstation and phone shell, safe-area insets used on bars | Needs status bar overlay handling and testing with notches, home indicator and Android gesture bar |
| Dev server | `tools/serve.mjs` with a baseline upload endpoint, 127.0.0.1 only | Development only; must never ship (the build copies only shipped files) |
| Repository | Local git, **no remote** | Push to a private GitHub repository before the Mac joins the workflow |
| Tests | Node unit tests, browser regression sweep and geometry validation | Add a device performance run (section 8) |

Nothing in the core (positioning, figure, x-ray rendering, grading, projection data) depends on browser features that
Capacitor web views lack, apart from the half-float readback that needs device confirmation.

---

## 3. Recommended architecture

```
positionxr/                     one repository, one shared core
  index.html, src/, styles/,    the core app: unchanged development target (npm start)
  assets/, vendor/
  src/platform/                 NEW: platform adapter (web implementation + native implementation)
  tools/build-web.mjs           NEW: copies shipped files into www/ (no bundling, no transpiling)
  www/                          build output (git-ignored): what the web host and Capacitor serve
  capacitor.config.json         NEW (when native projects are added)
  android/                      NEW: native Android project (committed; generated by Capacitor, then configured)
  ios/                          NEW: native iOS project (committed)
  resources/                    NEW: icon and splash sources (generated per platform)
  supabase/                     NEW (later): database migrations and edge functions (entitlements, deletion)
```

**Platform adapter** (`src/platform/`, exposed as `PXP` to classic scripts, like `PXWorld`): the only place that
knows whether the app runs in a browser or in Capacitor (`Capacitor.isNativePlatform()`).

| Service | Web implementation | Native implementation |
|---|---|---|
| `storage` (behind `STORE`) | localStorage (today's behaviour) | Preferences plugin, with a one-time copy from localStorage |
| `secureStore` (auth session) | localStorage (as supabase-js does today) | Keychain / Keystore through a secure storage plugin |
| `lifecycle` (pause, resume) | `visibilitychange` | App plugin `pause` / `resume` / `appStateChange` |
| `back` (back navigation) | browser history (`popstate`) | Android hardware back via the App plugin; same view stack |
| `links` (privacy policy, account pages) | new tab | in-app browser (Browser plugin) |
| `net` (online/offline) | `navigator.onLine` + events | Network plugin |
| `haptics` | no-op | Haptics plugin (light tick on snapping, exposure) |
| `purchases` (later) | web checkout | StoreKit / Play Billing through a purchases plugin |
| `crash` (later) | error monitoring SDK for web | same SDK's Capacitor integration (JS and native crashes) |

Rules: core code calls `PXP` services, never Capacitor plugins directly; the web implementation reproduces today's
behaviour exactly, so the sweep and fingerprints cannot change; grading and imaging never call `PXP`.

**Navigation model.** The phone shell already has views (Room, Adjust, Exams, Images, Progress) and dialogs. A small
view stack (in `workstation.js`) makes Android back and browser back close the top layer in order: dialog, sheet,
Images, Exams, then leave the app (Android) or do nothing (web).

**Environments.** `config.js` gains development / staging / production Supabase projects, chosen at build time by
`build-web.mjs` (a generated `config.env.js`), so test data never mixes with production and store review uses staging
or a review account on production.

---

## 4. Windows development setup (everyday work)

Everything except iOS builds and iOS device debugging runs on Windows.

1. Git for Windows, Node.js LTS (already used), VS Code or another editor.
2. GitHub: a private repository (for example `positionxr`), push `main`; SSH key or GitHub CLI for authentication.
3. Android Studio (current stable): Android SDK, platform tools (adb), an emulator image (Pixel phone and a tablet,
   current Android version), and the bundled JDK. Set `ANDROID_HOME` / `JAVA_HOME` as Android Studio suggests.
4. A physical Android phone (and ideally a tablet) with developer options and USB debugging on.
5. Chrome on Windows: `chrome://inspect` debugs the Android web view remotely (console, performance, memory).
6. Capacitor CLI and plugins as **dev/build dependencies** in `package.json` (`@capacitor/cli`, `@capacitor/core`,
   `@capacitor/android`, `@capacitor/ios`, plugins). These are the project's first npm packages; none is loaded by the
   web version at runtime.
7. Daily loop: edit the core, test in the browser (`npm start`, sweep), then when needed
   `npm run build:web` and `npx cap sync android` and run on the device from Android Studio or `npx cap run android`.
   Live reload against the dev server is possible for quick device checks.

Windows cannot build or debug the iOS app. It can still check iPhone-sized layouts in the browser pane and, with a
web deployment, open the web version in Safari on an iPhone for rough checks (not a substitute for the app).

## 5. Mac / Xcode setup (iOS only)

Needed for: Xcode builds, iOS Simulator, device testing on iPhone and iPad, Safari Web Inspector for the iOS web view,
signing and provisioning, archives, TestFlight and App Store submission.

1. macOS version supported by the current Xcode; Xcode from the App Store; command line tools.
2. Node.js LTS, Git, the GitHub repository cloned. CocoaPods or Swift Package Manager, whichever the Capacitor major
   version in use defaults to *(verify when adding the iOS project)*.
3. Apple Developer Program membership (annual fee). Enrol as an **organisation** if PositionXR will be sold by a
   company: the seller name shown in the store is the legal entity, and organisation enrolment needs a D-U-N-S number
   (allow several weeks). Decide this early.
4. In Xcode: the team, automatic signing, the bundle identifier, capabilities (In-App Purchase, Associated Domains
   for deep links).
5. Mac loop: `git pull`, `npm ci`, `npm run build:web`, `npx cap sync ios`, open `ios/App` in Xcode, run on the
   simulator or a device, debug the web view with Safari's Develop menu.
6. Optional later: a cloud macOS build (GitHub Actions macOS runners, or a mobile CI service) with signing through
   App Store Connect API keys, so routine TestFlight builds no longer need the Mac. Device debugging still does.

## 6. Shared GitHub workflow

- **One repository, one `main`.** Feature branches and pull requests, even when working alone, so each change has
  a reviewable diff and CI result. Windows and the Mac both pull from GitHub; nothing is copied between them by hand.
- **Committed:** core source, `capacitor.config.json`, `android/`, `ios/` (native projects are source in Capacitor
  projects), icon/splash sources, docs. **Never committed:** `www/`, `node_modules/`, keystores, certificates,
  provisioning profiles, `.env` files, API keys for stores. Signing secrets go in a password manager and, for CI,
  GitHub Actions secrets.
- **CI (GitHub Actions):** on every pull request: unit tests, `build:web`, a check that `www/` contains no dev-only
  files and no remote script URLs; Android debug build on Linux. Later: iOS build on macOS runners; release
  workflows that build signed artifacts from tags.
- **Versions:** one semantic version for the product (`package.json`), shared by web, iOS (`CFBundleShortVersionString`)
  and Android (`versionName`); build numbers (`CFBundleVersion`, `versionCode`) increase with every store upload,
  set by the release script or CI.
- **Releases:** tag `vX.Y.Z` on `main`; the web deploy, the Android bundle and the iOS archive are built from the same
  tag, so all platforms run the same core.
- The regression sweep baselines stay in the repository as today; native work must not change the fingerprints.

## 7. Android build and testing workflow (Windows)

1. `npm run build:web` then `npx cap sync android` (copies `www/` and plugin code into `android/`).
2. Debug: run from Android Studio on the emulator and devices; inspect with `chrome://inspect`.
3. Release: an **upload key** (keystore created once, backed up in two safe places, never in git) signs an Android App
   Bundle (`.aab`); Google Play App Signing holds the real app signing key.
4. Play Console (one-time registration fee): create the app, upload to **internal testing** (fast, up to 100 testers),
   then **closed testing**. *(verify at submission)* New personal developer accounts must run a closed test with a
   minimum number of testers for a minimum period before production access; organisation accounts are treated
   differently. Another reason to decide the account type early.
5. Keep `targetSdkVersion` at the level Google requires (it rises each year) and test on the oldest supported Android
   version as well as the newest.
6. Pre-launch report in Play Console (automatic device tests) as an extra smoke test.

## 8. iOS build and TestFlight workflow (Mac)

1. On the Mac: pull, `npm ci`, `npm run build:web`, `npx cap sync ios`.
2. Xcode: run on the simulator (iPhone and iPad sizes) and on physical devices; Safari Web Inspector for the web view;
   Instruments for memory, GPU and energy.
3. App Store Connect: create the app record with the bundle identifier; set up agreements, tax and banking before
   any paid feature.
4. Archive in Xcode (Product > Archive), validate, upload; or use the App Store Connect API from CI later.
5. TestFlight: internal testers immediately; external testers after a short beta review.
6. Submit for review with review notes, a demo account and screenshots (section 11).

---

## 9. Capacitor integration plan

| Step | What | Machine |
|---|---|---|
| C1 | `build-web.mjs`: copy `index.html`, `src/`, `styles/`, `vendor/`, `assets/` to `www/`; exclude `tests/`, `tools/`, `_original/`, `docs/` | Windows |
| C2 | Vendor supabase-js into `vendor/supabase/` with version and integrity notes, like Three.js | Windows |
| C3 | `src/platform/` adapter with the web implementation only; route `STORE` through it (behaviour identical) | Windows |
| C4 | Add Capacitor (`npx cap init`, `webDir: www`), the Android project, official plugins: App, StatusBar, SplashScreen, Keyboard, Preferences, Network, Haptics, Browser | Windows |
| C5 | Native implementation of the adapter; Android back button through the view stack; status bar overlay and safe areas; keyboard resize mode; splash hidden when the room is ready | Windows |
| C6 | iOS project (`npx cap add ios`), signing, the same plugins; test on iPhone and iPad | Mac |
| C7 | Icons and splash screens from one source (Capacitor assets tool), adaptive icon on Android, dark/light variants | Windows (generation), Mac (check in Xcode) |
| C8 | Orientation: phones portrait and landscape, tablets all orientations; the room and BEV already resize on `ResizeObserver` | both |
| C9 | Lifecycle: on pause stop any rendering and timers, release the BEV renderer's work, persist state; on resume restore and re-render; handle WebGL context loss (re-create renderers if the OS discarded them) | both |
| C10 | Deep links (universal links on iOS, app links on Android) for email confirmation and password reset | both |

Native feel checklist: no browser rubber-band scrolling on the app shell, no text selection or long-press callouts on
controls, no 300 ms tap delay, no zoom on inputs (16 px inputs already), system fonts, haptics on key actions, Android
back closes layers, the status bar colour follows the theme, no visible web navigation, no "loading" white flash
(splash until the first room frame).

Touch in the room: one-finger drag of equipment and orbit, two-finger pinch zoom and pan already exist; verify on
devices with palms and stray touches; consider larger drag handles on phones.

---

## 10. Offline functionality strategy

**Works offline (the whole simulator):** the room, patient model, skeleton, Three.js, projections and techniques,
positioning instructions, radiograph rendering, grading, Learning mode, practical exams and the local exam history.
In the app all of this ships inside the package, so it works offline from the first launch.

**Needs a connection:** sign-in and sign-up, password reset, cloud sync of results, subscription purchase, restore and
verification, account deletion, crash report upload (queued), opening the privacy policy and support pages.

Design:
- **App:** all files are local; nothing to cache. Supabase calls fail fast when offline (`PXP.net`), with a clear
  "offline: results are saved on this device and will sync when you are back online" status. Attempt sync already
  uses a local queue (`pxr_queue_v1`); keep it and retry on reconnect.
- **Web:** a service worker with a versioned cache (app shell, vendor, assets) generated by `build-web.mjs` from the
  file list, so the website also works offline after the first visit and updates cleanly on the next version.
  Not used inside the Capacitor app.
- **Entitlements offline:** cache the last verified entitlement with its expiry and a grace period (for example 7
  days offline), so a paying student is not locked out on a plane; re-verify when online.
- **UI labelling:** a small connectivity indicator in the account menu; features that need the network say so
  instead of failing silently.

---

## 11. Mobile performance testing strategy

**Device matrix (minimum):** a low-end and a recent iPhone (for example an A13-class iPhone and a current one), an
entry iPad (3 GB RAM class), a mid-range Android phone, a low-end Android phone (3-4 GB RAM, Mali or Adreno 6xx class
GPU), an Android tablet. Final models chosen with the user from what is available; buy or borrow the low-end ones,
they decide the minimum requirements.

**Early spike (before any real integration):** wrap the current build in a throwaway Capacitor project and measure on
the devices: WebGL2 availability, `EXT_color_buffer_half_float` / `EXT_color_buffer_float` support and correctness of
the x-ray readback, startup time, first exposure, memory, frame time while dragging. This answers the biggest
technical risk early, without touching the core.

**Metrics and targets (to confirm after the spike):**

| Metric | Target |
|---|---|
| Cold start to interactive room | < 5 s on the low-end devices |
| Frame time while dragging equipment | 30 fps minimum on low-end, 60 fps on recent devices |
| First pose solve for a new technique | < 1 s on low-end (with a visible cue if longer) |
| Exposure (render + evaluation) | < 2 s on low-end |
| Memory after 50 exposures across projections | no steady growth; stays under the device's web view limit |
| 15-minute session | no thermal throttling warnings on recent devices; acceptable warmth on low-end |
| Battery | measured % per 30 minutes of active use, compared against a reference 3D app |

**Tools:** an automated `tests/browser/perf-run.js` (like the sweep: scripted drags, technique changes and 50
exposures, reporting timings and `performance.memory` where available) runnable on devices through remote debugging;
Chrome remote debugging and Android Studio profiler (Windows); Safari Web Inspector and Xcode Instruments (Mac).

**Likely tuning levers (only if measurements call for them):** device-class pixel ratio caps, turning off
antialiasing on low-end GPUs, sharing one WebGL context for the tube's-eye view, `preserveDrawingBuffer` only for
captures, skipping 2D table view drawing while it is hidden, moving pose solving to a worker, lower x-ray working
resolution on low-end devices (only if it leaves the graded result unchanged). None of these changes grading.

---

## 12. Subscription and entitlement architecture

**Principle:** one account and one entitlement, whatever the store. Supabase is the source of truth for "what can
this user use"; the stores and the web payment provider only report purchases.

```
 Web checkout (Stripe or similar) --webhook-->  \
 App Store Server Notifications v2 ----------->  >  Supabase edge functions: verify, then write
 Google Play Real-time developer notifications /     entitlements(user_id, product, source, expires_at, status)
                                                          |
 App / website  --- reads its own entitlements (row-level security) ---> unlocks features
```

- **Products:** decide the model first (free tier with paid content, subscription, institutional licence for schools,
  or a mix). The free tier must remain a meaningful app for review.
- **Purchases in the iOS app:** digital content unlocked in the app must be sold through Apple in-app purchase, with
  a Restore Purchases control *(verify at submission: rules on external purchase links differ by storefront and have
  changed recently)*. Content bought on the web can be used in the app when the user signs in (multiplatform rule),
  as long as the app does not steer users to buy elsewhere where that is not allowed.
- **Purchases in the Android app:** Google Play Billing for digital goods, with regional exceptions *(verify)*.
- **Institutional sales:** licences sold directly to schools for their students may fall under different rules on
  both stores *(verify; this could be important for PositionXR's market)*.
- **Implementation choice:** either (a) direct integration: StoreKit 2 and Play Billing through a Capacitor purchases
  plugin, server-side receipt verification and notification handling in Supabase edge functions, or (b) a purchase
  aggregation service (RevenueCat or similar) that handles receipts, notifications and cross-platform entitlements
  and posts to Supabase by webhook. Recommendation: (b) for the first release (much less store-specific code, proven
  restore and edge cases), keeping Supabase as the entitlement store so the provider can be replaced later.
- **Accounts:** email and password today. If third-party sign-in (Google and others) is added, Apple requires Sign in
  with Apple as an equivalent option *(verify)*. Sessions persist in secure storage in the app; refresh tokens rotate.
- **Account deletion:** in-app "Delete account" (both stores require it when accounts can be created in the app) and a
  web page for deletion requests (Google requires a link in the listing). Implemented as an edge function that deletes
  the auth user and their data; explain that store subscriptions must be cancelled in the store.
- **Sync:** results and progress keyed by user, already partly in place (attempt sync); the same account works on the
  web and in both apps.

Nothing in this section will be implemented until the business model is decided and approved.

---

## 13. Phased implementation plan (fits around Phase 3)

| Phase | Content | When | Acceptance criteria |
|---|---|---|---|
| **M0 Groundwork** (small, now) | GitHub remote; vendor supabase-js; `build-web.mjs` and `www/`; `src/platform/` web adapter with `STORE` routed through it; per-environment config | Alongside Phase 3; each item is a separate small commit | `npm start`, unit tests and sweep unchanged (grading and pixel fingerprints identical); `www/` runs from a plain static server with the network off (after removing Supabase) and contains no dev files |
| **M1 Device spike** | Throwaway Capacitor Android (Windows) and iOS (Mac) wrappers of `www/`; run the perf script on the device matrix | Soon, in a separate branch, not merged | Report: WebGL2 and half-float support per device, startup, frame times, exposure time, memory after 50 exposures; decision on minimum OS versions and any renderer fallback |
| **M2 Renderer robustness** (only if M1 finds problems) | Fallback for the x-ray readback; context-loss handling; device-class quality settings | After M1 | Same radiographs within the sweep tolerance on desktop (fingerprints unchanged by default path); spike devices pass the targets |
| **M3 Native projects** | Real `android/` and `ios/` projects, plugins, native adapter, back button, status bar, safe areas, keyboard, lifecycle, orientation, icons and splash | After the Phase 3 room and positioning are stable (3d/3e) | Runs on every matrix device; Android back closes layers; rotation keeps state; backgrounding during an exposure and resuming works; no web-like artefacts from the native-feel checklist |
| **M4 Accounts for stores** | Account deletion (in-app and web), secure session storage, deep links for email flows, offline sync states, staging environment | Before any external testing | Delete account removes all user data (verified in the database); sign-in survives app restarts; offline use shows correct states and syncs later |
| **M5 Offline web and polish** | Service worker for the web version; offline indicators; haptics; performance tuning from M1 data | With M3/M4 | Website works offline after one visit and updates on a new version; performance targets met |
| **M6 Monitoring and testing** | Crash and error monitoring (JS and native), privacy-reviewed; TestFlight and Play internal testing with real students | Before release | Crash-free sessions above an agreed level over the beta; no data collected beyond the privacy policy |
| **M7 Payments** (after business model approval) | Products, purchases plugin or aggregator, entitlement tables and edge functions, Restore Purchases, web checkout | Late, after approval | Purchase, restore, renewal, expiry, refund and cross-platform sign-in tested in sandbox on both stores and the web |
| **M8 Store release** | Listings, screenshots, privacy disclosures, review notes, demo account, final checklist | When the product is complete | Section 14 checklist complete; approval on both stores |

Phase 3 continues in parallel; only M0 touches the main branch before Phase 3 is done, and M0 is designed to be
invisible to grading and imaging.

---

## 14. App Store and Google Play release checklist

**Both stores**
- [ ] Developer accounts in the company's name (organisation enrolment, D-U-N-S for Apple)
- [ ] Final product name, bundle identifier and package name (for example `com.<company>.positionxr`; cannot change
      after the first upload)
- [ ] Privacy policy and terms published on a public URL; support URL and contact email
- [ ] Account deletion in the app and on the web
- [ ] Demo account for reviewers with full access, plus review notes explaining the simulator and the educational,
      not-for-clinical-use purpose
- [ ] Icons, splash screens, screenshots for each required device size (phone and tablet, both platforms), optional
      preview video
- [ ] Descriptions, keywords, category (Education or Medical; choose deliberately), age rating questionnaire
- [ ] Third-party licences listed in the app (Three.js MIT, supabase-js MIT, BodyParts3D CC BY 4.0 credit)
- [ ] Crash monitoring active; no debug code, dev server or URL switches reachable in the build
- [ ] Offline behaviour tested in airplane mode
- [ ] Version numbers and build numbers set; release tagged in git

**Apple**
- [ ] App Privacy details (nutrition labels) matching actual data collection
- [ ] Privacy manifest (`PrivacyInfo.xcprivacy`) including required-reason API declarations from plugins
- [ ] In-app purchases configured, Restore Purchases present, paid agreements signed (when M7 is done)
- [ ] Sign in with Apple if any third-party sign-in exists
- [ ] Minimum functionality: native navigation, no external-browser dependence for core features, polished on iPad
      (iPad layouts, not a stretched phone app)
- [ ] TestFlight external test round completed
- [ ] Export compliance answered (standard HTTPS only)

**Google**
- [ ] Data safety form matching actual collection; account deletion link in the listing
- [ ] Target API level at the current requirement
- [ ] Play App Signing enrolled; upload key backed up
- [ ] Internal and closed testing completed (closed test requirements for the account type met)
- [ ] Play Billing products configured (when M7 is done)
- [ ] Pre-launch report reviewed

---

## 15. What needs the Mac and what does not

| Work | Windows | Mac |
|---|---|---|
| Core simulator development, sweep, unit tests | yes | optional |
| Build script, platform adapter, web deploy | yes | |
| Android project, builds, emulator, device testing, signing, Play Console | yes | |
| Icon and splash generation | yes | check in Xcode |
| iOS project creation and configuration | | yes |
| iOS Simulator, iPhone and iPad device testing, Safari Web Inspector | | yes |
| Signing certificates, provisioning, capabilities | | yes (or CI with API keys later) |
| Archive, TestFlight upload, App Store submission | | yes (or macOS CI later) |
| App Store Connect listing, privacy labels, screenshots upload | web browser on either | |

---

## 16. Decisions needed from you

1. Approve Capacitor and the architecture in section 3 (shared core, `src/platform/` adapter, `www/` build output,
   native projects committed in `android/` and `ios/`).
2. Approve **M0 groundwork now** (GitHub remote, vendoring supabase-js, build script, web platform adapter), on the
   condition that fingerprints stay identical.
3. Approve the **M1 device spike** soon on a separate branch, and say which test devices you have or can get
   (iPhone, iPad, Android phone, Android tablet, including one low-end Android).
4. The company / seller name for developer accounts, organisation vs individual enrolment, and the bundle identifier.
5. Minimum OS versions: proposed iOS/iPadOS 16.4 or later (import maps) and Android with a current System WebView
   (WebGL2 required); final values after M1.
6. The business model direction (free tier contents, subscription vs institutional licence) before M7; the choice
   between direct store integration and a purchase aggregator.
7. Whether the GitHub repository is private under your account or under an organisation.
