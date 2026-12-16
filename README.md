# ChessMind

**ChessMind** is a 100% client-side, offline-first chess game analyzer, personal repertoire explorer, and tactical training suite for **Lichess**, **Chess.com**, and **PGN** archives — built for both web (PWA) and native **Android** with bundled **Stockfish** analysis.

## Features

- **100% Offline Analysis**:
  - **Web / PWA**: Parallel Stockfish Web Worker pool (`Stockfish 17.1` / `stockfish.js` WASM) with persistent IndexedDB queue, pause/resume, auto-resume, and optional position caching.
  - **Android Native**: Self-contained ARM64 `libstockfish.so` execution inside `AnalysisForegroundService` with wake-lock protection and two-pass MultiPV evaluation.
- **Lichess-Compatible Accuracy & Move Classification**: Win-probability curve accuracy (`ACPL`, `Blunder`, `Mistake`, `Inaccuracy`, `Best`, `Great`, `Book`) with Move Coach explanations and board event highlights.
- **Transposition-Proof Personal Opening Tree**: Progressive 3-level opening classification, win/draw/loss statistics by White and Black, and leak-spot detection.
- **Tactical Puzzles & Retry Mistakes**: Spaced-repetition puzzles extracted from your real game mistakes plus an interactive board-based retry drill.
- **Clock Radar & Daily Readiness**: Time-trouble, rushing, and behavioral session diagnostics.
- **Bilingual & Responsive**: Full Arabic (RTL) and English (LTR) UI with Light and Dark themes.
- **Android In-App Updates**: Checks the repository's GitHub Releases endpoint directly for newer APK releases without embedded credentials.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS 4, Lucide Icons, Motion
- **Chess & Engine**: `chess.js`, Stockfish WASM / ARM64 UCI, IndexedDB
- **Mobile**: Capacitor Android (`@capacitor/android`, `@capacitor/core`)

## Local Development

**Prerequisites:** Node.js 24+

```bash
npm install
npm run dev
```

### Verification Commands

```bash
npm test
npm run lint
npm run build
```

## Android Build & Signing

Sync web assets to the Android project:

```bash
npm run build
npx cap sync android
```

### Release Signing Configuration

Release signing credentials are never committed to git. To sign release builds locally, either export the four environment variables below or create an untracked `android/keystore.properties` file:

```properties
storeFile=app/your-signing.keystore
storePassword=YOUR_STORE_PASSWORD
keyAlias=YOUR_KEY_ALIAS
keyPassword=YOUR_KEY_PASSWORD
```

Alternatively, pass them via environment variables (`KEYSTORE_FILE`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`) before running `./gradlew assembleRelease`.

In GitHub Actions, `.github/workflows/build-apk.yml` decodes `KEYSTORE_BASE64` and verifies the certificate fingerprint before assembling and publishing the signed release APK.
