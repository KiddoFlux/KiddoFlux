# Development of the product has been stopped.

# KiddoFlux

Mobile app that organizes the school run for parents. Neighbouring families from the same class or school share trips through a fair carpool rotation: each parent drives 3 to 5 of the 10 weekly slots (5 days × morning and afternoon), drivers in a group are balanced across available slots, and child seats are matched for children under 135 cm.

---

## Documentation

- [Child Matching Algorithm](CHILD_MATCHING_ALGORITHM.md) — specification, constraints, distance/fairness logic, and integration guide
- [School Arrival Validation](SCHOOL_ARRIVAL_VALIDATION.md) — how arrival verification works, who needs a QR scan, and what data is stored
- [User Data Model](USER_DATA.md) — Firebase parent/child schema and demo accounts
- [Credentials Setup](CREDENTIALS.md) — Firebase configuration files required for local dev & builds
- [Backend Guide](backend/README.md) — demo profiles, Firestore seed & matching scripts, and backend tests
- [Prototype Requirements (RO)](requirements_ro.md) — original prototype specification

---

## Mobile App

**Stack:** Expo SDK 58 · React Native 0.88.1 · React 19.3 · TypeScript (strict) · NativeWind v4 · Tailwind CSS v3.4

### 1. Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) | **20.19.4 or newer** (LTS recommended) | Check with `node -v`. npm comes with it. |
| [Git](https://git-scm.com/) | any recent | |
| [Expo Go](https://expo.dev/go) on your phone | **SDK 58** | For running on a real device during local testing. |
| Android Studio (optional) | latest | Only if you want the Android emulator. |
| Xcode (optional, macOS only) | latest | Only if you want the iOS simulator. |

You do **not** need to install Expo CLI globally. Always use `npx expo ...`.

### 2. Install & Configure

```bash
git clone <repo-url> KiddoFlux
cd KiddoFlux/mobile
npm install
```

Create your local env file from the template:

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

See [CREDENTIALS.md](CREDENTIALS.md) for the Firebase values (`EXPO_PUBLIC_FIREBASE_*`, `google-services.json`, `GoogleService-Info.plist`). `.env` is git-ignored; never commit secrets.

| Variable | Description |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Optional base URL for a backend API (can remain empty). |
| `EXPO_PUBLIC_FIREBASE_*` | Firebase Web/JS SDK credentials for Auth & Firestore. |

### 3. Run Locally

```bash
cd mobile
npx expo start
```

- **Phone:** scan the QR code with Expo Go (Android) or the Camera app (iOS) on the same Wi-Fi network (or use `npx expo start --tunnel`).
- **Android emulator:** press `a` (with the emulator running).
- **iOS simulator (macOS):** press `i`.

Clear the Metro cache if styles don't update or after changing `tailwind.config.js`, `global.css`, `babel.config.js`, `metro.config.js`, or `.env`:

```bash
npx expo start -c
```

### 4. Mobile Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run android` / `npm run ios` | Start and open on Android / iOS |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run format` | Format all files with Prettier (and sort Tailwind classes) |
| `npx expo-doctor` | Check dependency versions and project config |

### 5. Mobile Folder Structure

```
mobile/
├── app.json              # Expo config (name, slug, icons, splash)
├── app.config.js         # Dynamic Expo config (package IDs, Firebase native files)
├── eas.json              # EAS Build profiles (including preview APK)
├── global.css            # Tailwind directives, imported once in src/app/_layout.tsx
├── tailwind.config.js    # Tailwind config + NativeWind preset
├── babel.config.js       # babel-preset-expo with NativeWind JSX
├── metro.config.js       # Metro bundler wrapped with withNativeWind
├── nativewind-env.d.ts   # Enables the `className` prop types
├── .env.example          # Template for .env
├── assets/               # Icons and splash images
└── src/
    ├── app/              # Expo Router routes; _layout.tsx is the root (fonts, loading screen)
    ├── data/             # Demo profiles & coordinates for offline/demo fallback
    ├── features/         # Feature modules (home, calendar, map, plan-rides, profile, settings, about, auth, loading)
    ├── components/       # Reusable UI components
    ├── theme/            # Shared colors, shadows, and icon settings
    ├── types/            # Shared TypeScript types
    └── utils/            # Pure helper functions (including child matching & car-seat rules)
```

### 6. Building a Test APK (Android)

[`mobile/eas.json`](mobile/eas.json) defines a `preview` profile (`buildType: "apk"`) to generate a standalone `.apk` that anyone can install on Android to test the app (no Android Studio or local JDK required when building on EAS cloud).

> [!NOTE]
> `mobile/.env` and `mobile/google-services.json` are git-ignored, so EAS cloud builds require uploading them to your EAS project environment before building.

1. Log in to Expo and link the project (first time only):

```bash
cd mobile
npx eas-cli@latest login
npx eas-cli@latest init
```

2. Upload `google-services.json` and Firebase env vars from `mobile/.env` to the `preview` environment on EAS:

```bash
npx eas-cli@latest env:create --scope project --environment preview --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret
npx eas-cli@latest env:create --scope project --environment preview --name EXPO_PUBLIC_FIREBASE_API_KEY --value "<from mobile/.env>" --visibility plaintext
npx eas-cli@latest env:create --scope project --environment preview --name EXPO_PUBLIC_FIREBASE_PROJECT_ID --value "kiddoflux2026" --visibility plaintext
npx eas-cli@latest env:create --scope project --environment preview --name EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET --value "<from mobile/.env>" --visibility plaintext
npx eas-cli@latest env:create --scope project --environment preview --name EXPO_PUBLIC_FIREBASE_APP_ID --value "<from mobile/.env>" --visibility plaintext
```

3. Build the shareable APK:

```bash
npx eas-cli@latest build --platform android --profile preview
```

4. Once finished, EAS prints a download URL and QR code for the `.apk` that anyone can download and install on an Android device (enable *Install unknown apps* if prompted). Demo login: `0700 100 001` … `0700 100 015`, code `123456`.

### 7. Troubleshooting

| Problem | Fix |
| --- | --- |
| `className` has no effect | Run `npx expo start -c`. Check `content` in `tailwind.config.js` and `global.css` import in `src/app/_layout.tsx`. |
| Expo Go says "incompatible SDK" | Update Expo Go from the app store to support SDK 58. |
| Phone can't connect to the dev server | Put both devices on the same Wi-Fi, or run `npx expo start --tunnel`. |
| Version mismatch warnings | Run `npx expo install --fix`, then `npx expo-doctor`. |

---

## License

Licensed under the **GNU General Public License v3.0 (GPLv3)** — see [`LICENSE`](LICENSE).
