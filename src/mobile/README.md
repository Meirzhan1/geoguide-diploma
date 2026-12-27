# GeoGuide Android app

React Native app built with Expo SDK 58 as a development build. It covers GEO-29 (build setup) and GEO-34 (place cards by ID).

## Prerequisites

- Node.js 22.13+ (22.x) or 24.3+ (24.x)
- JDK 17, with `JAVA_HOME` set
- Android Studio with Android SDK Platform 37, Build-Tools 37.0.0 and Platform-Tools, with `ANDROID_HOME` set to the SDK folder and `adb` on `PATH`
- An Android 7.0+ emulator, or a phone with USB debugging enabled
- The [FastAPI backend and database](../../README.md) with pilot data imported

## Install and launch

From a clean checkout, in Windows PowerShell:

```powershell
cd src/mobile
npm ci
Copy-Item .env.example .env
npm run android
```

`npm run android` generates the native project, builds the development app, installs it on the running emulator or connected phone and starts Metro. The first build downloads Gradle dependencies and takes longer. For later launches without native changes, run `npm start` and open the installed GeoGuide app.

The `android/` folder is generated and ignored by Git. Change native settings in `app.json`.

## Backend URL

Set `EXPO_PUBLIC_API_URL` in `src/mobile/.env`. No source change is needed. Restart Metro after editing the file.

| Device | Value | Backend command, from the repository root |
|---|---|---|
| Android emulator | `http://10.0.2.2:8000` | `.\.venv\Scripts\python.exe -m uvicorn src.backend.main:app --host 127.0.0.1 --port 8000` |
| Phone over USB | `http://127.0.0.1:8000`, after `adb reverse tcp:8000 tcp:8000` | Same as above |
| Phone on the same Wi-Fi | `http://<computer LAN address>:8000` (find it with `ipconfig`) | Same, with `--host 0.0.0.0` |

For Wi-Fi, allow port 8000 through the Windows firewall on private networks only. The development build accepts plain HTTP. A release build needs an HTTPS address.

`EXPO_PUBLIC_` values are embedded in the app, so never put a key or password there.

## Checks

```powershell
npm run typecheck
npm test
```

The tests replace the network. They cover the three UUIDs, all card fields, missing hours, a delayed reply after switching places, HTTP 404, Retry after a connection failure and a card with the wrong ID.

## Manual check on Android

Record the Android version, device or emulator, app commit, backend commit and actual result in the pull request.

| Step | Expected result |
|---|---|
| Launch the app | The GeoGuide screen lists three places and does not crash. |
| Open each place in turn | The card matches `GET /places/{id}` for that place and shows "Hours unavailable". |
| Stop the backend and select a place | A connection message and Retry appear. |
| Restart the backend and press Retry | The selected card opens without restarting the app. |
