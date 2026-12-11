# Tank Battle 2D — Complete Offline Android APK Project

This directory contains the **complete, ready-to-build Capacitor Android APK project** for **Tank Battle 2D** (100% offline HTML5 Canvas + JS + CSS wrapped inside native Android WebView via Capacitor).

---

## 1. Project File Structure

```text
tank-battle-2d-apk/
├── package.json
├── capacitor.config.json
├── README.md
├── www/
│   ├── index.html
│   ├── style.css
│   └── js/
│       ├── main.js
│       ├── game.js
│       ├── player.js
│       ├── enemy.js
│       ├── bullet.js
│       ├── particle.js
│       ├── ui.js
│       ├── shop.js
│       ├── achievements.js
│       ├── missions.js       (All 100 mission definitions)
│       ├── ads.js            (AdMob Rewarded Video Ads only)
│       ├── save.js           (Offline LocalStorage persistence)
│       └── audio.js          (Offline Web Audio API SFX & music)
└── android/
    ├── build.gradle
    ├── settings.gradle
    ├── variables.gradle
    ├── gradle.properties
    └── app/
        ├── build.gradle
        └── src/main/
            ├── AndroidManifest.xml
            ├── java/com/ironforge/tankbattle2d/MainActivity.java
            └── res/
                ├── values/strings.xml
                ├── values/styles.xml
                └── xml/file_paths.xml
```

---

## 2. Step-by-Step APK Build Instructions

1. **Install Prerequisites**
   - Install **Node.js (v18+)** and **Android Studio** (with Android SDK Platform 34 & Build-Tools installed).
2. **Open Terminal in `/tank-battle-2d-apk/`**
3. **Install Dependencies**
   ```bash
   npm install
   ```
4. **Initialize / Sync Android Project**
   - If you want Capacitor to regenerate or update plugin bindings (`capacitor.build.gradle`, `capacitor.settings.gradle`):
   ```bash
   npx cap add android
   npx cap sync android
   ```
   *(If `android/` already exists, running `npx cap sync android` copies `www/` into `android/app/src/main/assets/public/` and configures the `@capacitor-community/admob` plugin.)*
5. **Open in Android Studio**
   ```bash
   npx cap open android
   ```
6. **Build the Installable `.apk` File**
   - In Android Studio top menu: **Build → Build Bundle(s) / APK(s) → Build APK(s)**
   - For Play Store release: **Build → Generate Signed Bundle / APK → APK** (create/select your `.jks` keystore).
7. **Locate Your APK**
   - Debug APK output path:
     `android/app/build/outputs/apk/debug/app-debug.apk`
8. **Install on Android Phone**
   - Transfer `app-debug.apk` to your Android device (via USB or ADB: `adb install app-debug.apk`).
   - Enable **"Install from unknown sources"** when prompted, tap Install, and launch **Tank Battle 2D** from your home screen.

---

## 3. Google AdMob Setup Instructions (Rewarded Ads Only)

The project uses **Rewarded Video Ads ONLY** (Revive on death, +500 Coins in Shop, Free Repair Kit, Free Shield) and never blocks offline play.

1. Create an account at [Google AdMob](https://apps.admob.com) and register a new **Android** app named `Tank Battle 2D`.
2. Copy your **App ID** (format: `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`).
3. Create **3 Rewarded Ad Units** (`Revive`, `Bonus Coins`, `Free Powerup`) and copy their **Ad Unit IDs** (format: `ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ`).
4. Paste your **App ID** into:
   - `android/app/src/main/AndroidManifest.xml` (`com.google.android.gms.ads.APPLICATION_ID`)
   - `www/js/ads.js` (`ADMOB_CONFIG.APP_ID`)
5. Paste your **3 Rewarded Ad Unit IDs** into `www/js/ads.js` (`REWARDED_REVIVE_ID`, `REWARDED_COINS_ID`, `REWARDED_POWERUP_ID`) and set `IS_TESTING: false`.
6. Run `npx cap sync android` before rebuilding the APK.

---

## 4. App Icon & Splash Screen Setup

1. Create two source PNGs inside `assets/` at the root of `tank-battle-2d-apk/`:
   - `assets/icon-only.png` (`1024x1024` square tank emblem)
   - `assets/splash.png` (`2732x2732` centered logo on `#0b0f17` background)
2. Generate all Android `mipmap-*` & `drawable-*` densities automatically:
   ```bash
   npm install -D @capacitor/assets
   npx capacitor-assets generate --android
   ```
3. Run `npx cap sync android` and rebuild the APK.

---

## 5. Replacing Procedural Art & Sound with Custom Files (Optional)

Currently, all tank sprites, explosions, and sound effects are procedurally rendered/synthesized in `player.js`, `enemy.js`, `particle.js`, and `audio.js` so the APK works out-of-the-box with zero external files.
- **Custom Images**: Place PNG sprites inside `www/assets/images/`, preload them with `new Image()` in `main.js`, and draw them with `ctx.drawImage(...)` inside `player.js` / `enemy.js`.
- **Custom Audio**: Place `.ogg` / `.mp3` files inside `www/assets/audio/` and load them via `new Audio('assets/audio/cannon.ogg')` inside `www/js/audio.js`.

---

## 6. Offline & QA Testing Checklist

- [ ] **Airplane Mode Test**: Turn ON Airplane Mode → Launch app → Loading bar completes → Animated intro plays → Deploy Mission 1 → Play, shoot, win → Relaunch app → Verify coins, stars, and Mission 2 unlock persist.
- [ ] **Revive Test (Online & Offline)**: Die in a mission online → Verify "WATCH AD TO REVIVE" restores 100% HP at death location (max 1 per mission; hidden on 2nd death). Die in Airplane Mode → Verify revive button is hidden gracefully and "RETURN TO MAP" works.
- [ ] **Shop Test**: Buy Weapon/Armor upgrade and a new Tank → Verify confirmation/deduction and stat increase in Mission 2.
- [ ] **Achievements Test**: Kill first enemy → Open Achievements → Verify "First Blood" shows 1/1 and Claim button credits +100 Coins & +1 Gem.
- [ ] **Multitouch Test**: Move tank continuously with left virtual joystick while tapping/holding right Fire button simultaneously.
