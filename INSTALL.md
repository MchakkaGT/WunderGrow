# WunderGrow — Installation Guide

**Version 1.0** | April 2026

This guide explains how to acquire, build, and run WunderGrow on Android, iOS, and web. Follow every step in order; skipping a step is the most common cause of installation failures.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Dependent Libraries](#2-dependent-libraries)
3. [Download Instructions](#3-download-instructions)
4. [Build Instructions](#4-build-instructions)
5. [Running the Application](#5-running-the-application)
6. [Troubleshooting](#6-troubleshooting)

---

## 1. Prerequisites

Install the following software before proceeding. Links are provided for each item.

### Required for all platforms

| Software | Minimum Version | Link |
|----------|----------------|------|
| Node.js | 18 (LTS or later) | https://nodejs.org |
| npm | 9 (bundled with Node) | included with Node.js |
| Git | Any recent version | https://git-scm.com |

Verify your versions after installation:

```bash
node --version    # should print v18.0.0 or higher
npm --version     # should print 9.0.0 or higher
git --version
```

### Required to run on an Android emulator

| Software | Notes | Link |
|----------|-------|------|
| Android Studio | Bundles the Android SDK and emulator | https://developer.android.com/studio |

After installing Android Studio:

1. Open Android Studio and choose **More Actions → Virtual Device Manager**.
2. Click **Create Device** and select **Medium Phone** (or any phone profile).
3. Select a system image with **API level 34** (Android 14). API 34 is recommended for stability; newer images may have GPU compatibility issues.
4. Finish the wizard and start the emulator. Wait until the Android home screen is fully visible before launching the app.

### Required to run on a physical Android or iOS device

| Software | Notes | Link |
|----------|-------|------|
| Expo Go (Android) | Install from Play Store | https://play.google.com/store/apps/details?id=host.exp.exponent |
| Expo Go (iOS) | Install from App Store | https://apps.apple.com/app/expo-go/id982107779 |

Your phone and your computer must be on the **same Wi-Fi network**.

### Required to run on iOS simulator (macOS only)

| Software | Notes | Link |
|----------|-------|------|
| Xcode | Version 15 or later | https://developer.apple.com/xcode |

Install Xcode from the Mac App Store, then open it once to accept the license agreement and install the command-line tools.

### Web browser (no extra software needed)

Any modern browser (Chrome, Firefox, Edge, Safari) works. No additional installation is required for the web target.

---

## 2. Dependent Libraries

All JavaScript and React Native dependencies are declared in `package.json` and will be installed automatically by `npm install` in the next section. You do not need to install any of these manually.

Key runtime libraries include:

- **Expo 54** — the core React Native toolchain and runtime
- **Firebase 12** — authentication and realtime database (hosted; no local server needed)
- **react-native-reanimated 4** — animation engine (requires the Hermes JS engine, enabled by default in Expo 54)
- **three.js / @react-three/fiber** — 3D rendering for farm visuals
- **AsyncStorage** — local on-device data persistence

---

## 3. Download Instructions

Clone the repository from GitHub:

```bash
git clone https://github.com/<org>/WunderGrow.git
cd WunderGrow
```

Replace `<org>` with the correct GitHub organization or username provided by the development team.

If you do not have Git installed, you can download a ZIP archive from the repository's GitHub page:

1. Navigate to the repository on GitHub.
2. Click the green **Code** button → **Download ZIP**.
3. Extract the ZIP and open a terminal inside the extracted folder.

---

## 4. Build Instructions

### Install dependencies

From the project root directory, run:

```bash
npm install
```

This downloads all required packages into the `node_modules/` folder. It typically takes 1–3 minutes depending on your internet connection. You must be connected to the internet.

### Configure your own Firebase project

This snapshot does not include access to the original project's backend.

1. Create a separate Firebase project for development and register a web app.
2. Copy `.env.example` to `.env.local` and fill in the Firebase web app settings.
3. Enable the required Authentication providers and Realtime Database in that project.
4. Configure and review the deployed database rules for ownership and roles. The
   rules discussed in the architecture notes are conceptual; deployed rules are
   not included in this snapshot.
5. Restart Expo after changing the environment file.

`EXPO_PUBLIC_*` values are embedded in the client bundle. Use these only for
Firebase's public client configuration, never for an Admin SDK key, password,
or other private credential. Keep `.env.local` untracked.

For the optional module seeder, configure Application Default Credentials outside
this repository and set `FIREBASE_DATABASE_URL` to your own database URL before
running `scripts/seedModules.ts`. The seeder writes module data to that database;
review its contents and destination first. See [SECURITY.md](SECURITY.md).

### Web static build (optional — for deploying to a web server)

To produce a production-ready static web export:

```bash
npm run build
```

The output is placed in the `dist/` directory and can be hosted on any static file server or deployed to Vercel.

No native compilation step is required for development runs — Expo bundles the app on the fly when you start the dev server (see Section 5).

---

## 5. Running the Application

### Start the development server

```bash
npx expo start
```

This starts the Metro bundler and displays a menu in your terminal and a QR code.

### Open on an Android emulator

1. Start your Android emulator from Android Studio's Virtual Device Manager and wait for it to fully boot.
2. In the terminal running Expo, press **`a`**.

Alternatively:

```bash
npx expo start --android
```

### Open on a physical device (Android or iOS)

1. Make sure Expo Go is installed (see Section 1).
2. On Android: open **Expo Go** and tap **Scan QR Code**, then scan the QR code shown in the terminal.
3. On iOS: open the **Camera** app, point it at the QR code, and tap the Expo Go banner that appears.

### Open in a web browser

In the terminal running Expo, press **`w`**, or run:

```bash
npx expo start --web
```

The app opens at `http://localhost:8081` in your default browser.

### Open on an iOS simulator (macOS only)

In the terminal running Expo, press **`i`**, or run:

```bash
npx expo start --ios
```

---

## 6. Troubleshooting

### Android emulator is stuck on the boot screen

Your GPU driver may be incompatible with the emulator's default renderer.

**Option A — Change the renderer in the emulator settings:**
1. In the running emulator, click the three-dot menu (Extended Controls) → **Settings** → **Advanced**.
2. Change the **OpenGL ES renderer** to **SwiftShader software renderer** or **Desktop native OpenGL** and restart the emulator.

**Option B — Edit the AVD config file directly:**
1. Locate the config file at `~/.android/avd/<device_name>.avd/config.ini` (Linux/macOS) or `%USERPROFILE%\.android\avd\<device_name>.avd\config.ini` (Windows).
2. Set `hw.gpu.mode = guest` and restart the emulator.

**Option C — Enable hardware virtualization:**
- **Linux**: run `ls /dev/kvm`. If the file is missing, install KVM (`sudo apt install qemu-kvm` on Debian/Ubuntu) and add your user to the `kvm` group.
- **Windows**: enable WHPX or HAXM in Windows Features (search "Turn Windows features on or off") and verify that virtualization is enabled in your BIOS.

---

### "Network request failed" or Firebase connection errors

The app requires an active internet connection to authenticate and sync data.

- Verify your device or emulator has network access (open a browser and navigate to any website).
- If using a physical device via Expo Go, confirm the device and computer are on the same Wi-Fi network.
- Corporate or university firewalls may block Firebase's WebSocket connections. Try a personal hotspot.

---

### Metro bundler errors after pulling new code

Dependencies may be out of date or the build cache may be stale.

```bash
rm -rf node_modules
npm install
npx expo start --clear
```

On Windows, use `rmdir /s /q node_modules` instead of `rm -rf`.

---

### `npm install` fails with permission errors

Never run `npm install` with `sudo`. Instead, fix npm's default directory ownership:

```bash
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'
export PATH=~/.npm-global/bin:$PATH
```

Add the `export PATH` line to your `~/.bashrc` or `~/.zshrc` to make it permanent.

---

### App crashes immediately on launch (Hermes / Reanimated error)

React Native Reanimated 4 requires the Hermes JavaScript engine, which is the default in Expo 54. If you see a crash mentioning Reanimated on startup:

1. Open `app.json` and confirm `"jsEngine": "hermes"` is set (or that it is absent, which also defaults to Hermes).
2. Clear the Expo cache: `npx expo start --clear`.
3. If the issue persists on an emulator, wipe the emulator's data from Android Studio's Virtual Device Manager and relaunch.

---

### Expo Go version mismatch warning

If Expo Go warns about a version mismatch, update the app on your device:
- Android: update via Google Play Store.
- iOS: update via App Store.

Alternatively, use an emulator or the web browser target, which do not depend on the Expo Go client version.

---

For additional help, consult the [Expo documentation](https://docs.expo.dev) or open an issue on the project's GitHub repository.
