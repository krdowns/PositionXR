# M1 device spike (branch `spike/capacitor`, not for merging)

Purpose: measure the current PositionXR on real phones and tablets before any real native work
(docs/MOBILE-PLAN.md, M1). The spike wraps the unchanged web build in Capacitor 9.2 and adds a **Device test**
button that runs `tests/browser/device-test.js` and shows the results with a **Copy** button.

What it is not: not the real app. App id `dev.positionxr.spike`, debug builds only, no icons, splash, plugins,
signing or store setup. It is thrown away when M3 starts; only the measurements are kept.

Platform minimums found: Capacitor 9.2 targets Android API 26+ (compile/target SDK 37) and iOS 16.0+;
the spike sets iOS to **16.4** because the app's import map needs Safari 16.4.

## Android (Windows)

1. Install **Android Studio** (current stable) and, in its first-run wizard, the Android SDK and an emulator image.
   It brings its own JDK. On the phone: Settings > About > tap Build number 7 times, then Developer options >
   USB debugging on; connect by USB and accept the computer's key.
2. In the project folder, on the spike branch:
   ```powershell
   git switch spike/capacitor
   npm ci
   npm run spike:build
   npx cap open android
   ```
3. In Android Studio: wait for Gradle sync, choose the phone in the device menu, press Run.
4. In the app: wait for the room, press **Device test** (about a minute; keep the screen on and the app in front),
   then **Copy** and paste the results into the conversation. Repeat on each Android device.
5. Optional: Chrome on Windows, `chrome://inspect`, shows the app's console and performance tools.

## iOS (Mac)

1. Install Xcode; open it once to install components. Sign in with an Apple ID in Xcode > Settings > Accounts
   (a free personal team is enough for the spike; apps signed with it expire after 7 days).
2. On the Mac:
   ```
   git clone <repository> && cd positionxr && git switch spike/capacitor
   npm ci
   npm run spike:build:ios
   npx cap open ios
   ```
   (`spike:build:ios` creates the links that Windows could not create when the iOS project was generated.)
3. In Xcode: select the App target > Signing & Capabilities > your team; change the bundle id if Xcode reports it
   taken (for example add your initials). Connect the iPhone or iPad, trust the computer, enable Developer Mode on
   the device (Settings > Privacy & Security), select it and press Run.
4. Press **Device test**, then **Copy**, and paste the results. Safari > Develop > (device) shows the console.

## Devices wanted

At least: one recent iPhone, one older iPhone (A13 class or similar), an iPad, a recent Android phone, a low-end
Android phone (3-4 GB RAM), an Android tablet. Report each device's model with its results.

## What the results decide

| Result | Decision |
|---|---|
| `webgl.webgl2` false on a device | below the minimum; the app will show an "unsupported device" message there |
| `halfFloatReadback.ok` false | M2: add a fallback for the x-ray image-quality readback (imaging model unchanged) |
| `poseSolve.*.first` over ~1000 ms | M2: progress cue or moving the pose solver to a worker |
| `drag.fpsMedian` under 30 | M2: device-class pixel ratio and antialiasing settings |
| `exposure.time.median` over ~2000 ms | M2: profile the x-ray path on that GPU |
| heap growth or crashes during 50 exposures | M2: memory investigation |
| `exposure.imageMean` far from the desktop values | GPU precision differences in the radiograph: investigate before release |

Desktop reference (Intel Iris Xe laptop, Chrome): readback ok; first pose solve 260-390 ms, cached 11-22 ms; drag
60 fps; exposure median 50 ms (p95 87 ms); image means handPA 27.1, wristPA 33.2, elbowLat 36.9, shAP 85.2,
footAP 27.7, ankleMo 43.9, kneeLat 49.3, chestPA 136.5, spLLat 118, skCaldwell 75.2.
