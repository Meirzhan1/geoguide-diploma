# GeoGuide Android app

React Native app built with Expo SDK 58 as a development build. It covers GEO-29 (build setup), GEO-34 (place cards by ID), GEO-37 (photo recognition), GEO-40 (design system) and GEO-41 (AI guide chat).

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

After pulling a change to `app.json` or a native package, such as the GEO-37 photo picker or the GEO-41 icon font, rebuild from `src/mobile`:

```powershell
npm ci
npx expo prebuild --platform android --clean
npm run android
```

## Backend URL

Set `EXPO_PUBLIC_API_URL` in `src/mobile/.env`. No source change is needed. Restart Metro after editing the file.

| Device | Value | Backend command, from the repository root |
|---|---|---|
| Android emulator | `http://10.0.2.2:8000` | `.\.venv\Scripts\python.exe -m uvicorn src.backend.main:app --host 127.0.0.1 --port 8000` |
| Phone over USB | `http://127.0.0.1:8000`, after `adb reverse tcp:8000 tcp:8000` | Same as above |
| Phone on the same Wi-Fi | `http://<computer LAN address>:8000` (find it with `ipconfig`) | Same, with `--host 0.0.0.0` |

For Wi-Fi, allow port 8000 through the Windows firewall on private networks only. The development build accepts plain HTTP. A release build needs an HTTPS address.

`EXPO_PUBLIC_` values are embedded in the app, so never put a key or password there.

## Design

`src/theme.ts` holds the design tokens: colours, spacing, corner radius, type and the 48 dp touch target. Icons come from Ionicons through `src/Icon.tsx`. The photos in `assets/places` are copies of the licensed GEO-31 images. Each one must be shown with its attribution from `src/places.ts`.

## Photo recognition

1. The visitor chooses a photo in the Android system picker. The app does not ask for camera or storage access.
2. The app sends it as the `file` field to `POST /recognize` ([contract](../../docs/api/recognition.md)).
3. For `recognized`, the app asks the visitor to confirm the place. Only then does it request `GET /places/{id}` with the returned UUID.
4. For `unknown`, the app offers another photo or the place list and opens no card.

Recognition can confuse other mountain lakes with Kolsai or Kaindy, so keep the confirmation step. Connection failures show Retry, which sends the same photo again. Files that the server rejects (HTTP 413, 415 and 422) ask for another photo.

## AI guide

The Guide tab sends a question about the selected place to `POST /ask` ([contract](../../docs/api/guide.md)). An answer is a verified passage with a link to its source. `no_evidence` is shown as a refusal. Questions with Cyrillic letters are sent with language `ru`. Switching the place clears the conversation, and a late reply for the previous place is ignored.

## Checks

```powershell
npm run typecheck
npm test
```

The tests replace the network. They cover the three UUIDs, all card fields, missing hours, a delayed reply after switching places, HTTP 404, Retry after a connection failure and a card with the wrong ID. The recognition tests cover confirmation, unknown photos, Retry, duplicate taps, late replies and rejected files. The guide tests cover an answer with its source, a refusal, Retry and a late reply after switching places.

## Manual check on Android

Record the Android version, device or emulator, app commit, backend commit and actual result in the pull request.

| Step | Expected result |
|---|---|
| Launch the app | The GeoGuide screen shows "Choose a photo" and three places and does not crash. |
| Open each place in turn | The card matches `GET /places/{id}` for that place and shows "Hours unavailable". |
| Stop the backend and select a place | A connection message and Retry appear. |
| Restart the backend and press Retry | The selected card opens without restarting the app. |
| Choose a new photo of each pilot place | The app asks "Is this ...?" with the right name. The card opens only after confirmation. |
| Choose a photo of another place | The app says that the place could not be identified and opens no card. |
| Stop the backend, choose a photo, restart the backend and press Retry | An error appears first. Retry then recognizes the same photo. |
| Open the Guide tab and ask a suggested question for each place | An answer about that place appears with a source link. |
| Ask "What is the ticket price?" | The guide refuses and does not guess. |
| Ask a question in Russian | The answer is in Russian. |
| Switch tabs and return | The open card and the conversation are kept. |
