# AnganConnect

An **offline-first mobile application and backend API** built for **Anganwadi Workers (AWWs)** and **Supervisors (CDPO / DPO)** to manage community families, maternal and child health records, daily Anganwadi Center (AWC) operations, and beneficiary documents across both **urban (*Sheri*)** and **rural (*Gramin*)** centers.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Offline-First Architecture & Sync](#offline-first-architecture--sync)
- [API Endpoints](#api-endpoints)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Backend Setup](#backend-setup)
  - [Database Seeding & Demo Credentials](#database-seeding--demo-credentials)
  - [Mobile App Setup](#mobile-app-setup)
- [Building with EAS](#building-with-eas)

---

## Features

### Offline-First Data & Synchronization
- Local SQLite persistence via **WatermelonDB** (`src/database/schema.js`, schema v8) so workers can register families, log health checkups, and record daily attendance without internet connectivity.
- Automatic and manual bi-directional sync (`pull` / `push`) queued through a local `sync_queue` table and scoped per `awcCode`.
- Network connectivity awareness via `@react-native-community/netinfo` with live sync status indicators and unsynced record badges.

### Community & Beneficiary Management
- **Role- & Area-Aware Workflows**: Supports both rural (*Gramin*: Tehsil → Village → Family → Member) and urban (*Sheri*: Ward/City → Family → Member) hierarchies.
- **Beneficiary Categories**: Tracks pregnant women (LMP, EDD, pregnancy month, first pregnancy status), lactating mothers, and children, along with masked Aadhaar, Samagra ID, eKYC status, and home-visit/counselling flags.
- **GPS Location Tagging**: Captures family household coordinates (`latitude`, `longitude`) via `expo-location`.

### Maternal & Child Health Tracking
- Records **weight, height, MUAC, blood pressure (systolic/diastolic), hemoglobin, and fundal height** with notes and timestamps.
- **Nutrition Classification**: Computes simplified WHO Weight-for-Age Z-score (WAZ) approximations (`src/utils/nutritionUtils.js`) to classify children (0–60 months) into **NORMAL**, **MAM** (Moderate Acute Malnutrition), or **SAM** (Severe Acute Malnutrition).
- **Malnutrition Alerts & Growth Charts**: Tracks malnutrition alerts (`malnutrition_alerts`) and visualizes growth trends with `victory-native`.

### Daily AWC Tracking
- Logs daily center operations (`daily_tracking`): whether the center opened on time, attendance count, Hot Cooked Meal (HCM) count, and snack distribution count.

### Document Management & DigiLocker Integration
- Captures and uploads beneficiary/family documents via `expo-image-picker`, with rename and action-sheet controls.
- Integrates a **DigiLocker OAuth flow** (`/api/v1/digilocker/*`) along with a built-in **Mock DigiLocker** server (`/mock-digilocker/*`) for local development and testing.

### Security, Localization & Theming
- **Authentication & App Lock**: JWT-based authentication with server-side token blacklisting (`TokenBlacklist`), secure credential storage (`expo-secure-store`), 4-digit PIN lock (`PinSetupScreen` / `PinLockScreen`), and biometric unlock (`expo-local-authentication`).
- **Bilingual UI**: Full **English (`en`)** and **Hindi (`hi`)** localization powered by `i18next`, `react-i18next`, and `expo-localization`.
- **Theming**: Reactive light/dark theme support via `ThemeContext`.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Mobile App** | React Native `0.81.5`, Expo SDK `54`, React `19.1`, React Navigation `7` (Native Stack & Bottom Tabs), React Native Paper `5`, React Native Reanimated `4` |
| **Local Database & State** | `@nozbe/watermelondb`, `zustand`, `@react-native-async-storage/async-storage`, `expo-secure-store` |
| **Charts & Visualization** | `victory-native`, `react-native-svg` |
| **Localization** | `i18next`, `react-i18next`, `expo-localization` |
| **Backend API** | Node.js, Express `4`, Mongoose `8` (MongoDB), `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `dotenv` |
| **Build & Hosting** | Expo Application Services (EAS Build), Railway (backend) |

---

## Project Structure

```text
AnganConnect/
├── App.js                        # Root app entry (theme, i18n, navigation, error boundary)
├── app.json                      # Expo configuration & native permissions
├── eas.json                      # EAS Build profiles (development, preview, production)
├── package.json                  # Frontend dependencies & scripts
├── src/
│   ├── components/               # Reusable UI components, skeletons, charts, modals
│   ├── data/                     # Mock/reference datasets
│   ├── database/
│   │   ├── schema.js             # WatermelonDB schema (v8)
│   │   ├── migrations.js         # Schema migrations & AsyncStorage migration
│   │   └── models/               # WatermelonDB models (Family, Beneficiary, HealthRecord, Document, DailyTracking, MalnutritionAlert, SyncQueue)
│   ├── hooks/                    # Custom hooks (e.g., useWorkerType)
│   ├── i18n/                     # i18next config and en/hi locale files
│   ├── navigation/               # Root, Auth, App, MainTab, Communities, Health, Profile stacks
│   ├── screens/                  # Auth, Home, Communities, HealthTracker, DailyTracking, Documents, Profile, Error screens
│   ├── services/                 # ApiClient, AuthService, SyncService, DigiLockerService, SecurityService, etc.
│   ├── store/                    # Zustand stores (authStore, syncStore) & syncEmitter
│   ├── theme/                    # ThemeContext and design tokens
│   └── utils/                    # Nutrition Z-score calculations, formatting, animation helpers
└── backend/
    ├── server.js                 # Express app, middleware, route mounting, MongoDB connection
    ├── package.json              # Backend dependencies & scripts
    ├── middleware/
    │   └── auth.js               # JWT verification, token blacklist check, AWC scope enforcement
    ├── models/                   # Mongoose schemas (User, Family, Beneficiary, HealthRecord, Document, DailyTracking, TokenBlacklist, DigilockerCode, DigilockerState)
    ├── routes/
    │   ├── auth.js               # Login, logout, current user, token refresh
    │   ├── sync.js               # AWC-scoped pull/push synchronization
    │   ├── digilocker.js         # DigiLocker OAuth URL, callback, and verification status
    │   └── mockDigilocker.js     # Built-in mock DigiLocker authorization & document endpoints
    └── scripts/
        ├── seed.js               # Seeds test Sheri & Gramin workers and sample AWC data
        └── seed-large.js         # Seeds a larger dataset for performance testing
```

---

## Offline-First Architecture & Sync

The mobile client writes all mutations directly to **WatermelonDB**:
1. `families`
2. `beneficiaries`
3. `health_records`
4. `documents`
5. `daily_tracking`
6. `malnutrition_alerts`
7. `sync_queue`

When connectivity is available, `SyncService` processes pending `sync_queue` entries via `POST /api/v1/sync/push` and fetches remote updates via `GET /api/v1/sync/pull`, scoped to the authenticated worker's `awcCode`.

---

## API Endpoints

Base path: `/api/v1`

| Group | Method & Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| **System** | `GET /api/v1` | Public | API status & version info |
| | `GET /api/v1/health` | Public | Server health check & uptime |
| **Auth** | `POST /api/v1/auth/login` | Public | Authenticate worker/supervisor/admin (10-digit mobile + password + role) |
| | `POST /api/v1/auth/logout` | Bearer JWT | Blacklist current JWT token |
| | `GET /api/v1/auth/me` | Bearer JWT | Get authenticated user profile |
| | `POST /api/v1/auth/refresh` | Bearer JWT | Refresh JWT token |
| **Sync** | `GET /api/v1/sync/pull` | Bearer JWT + AWC Scope | Pull updated families, beneficiaries, health records, documents, and daily tracking logs |
| | `POST /api/v1/sync/push` | Bearer JWT + AWC Scope | Push queued local creates, updates, and soft deletes |
| **DigiLocker** | `GET /api/v1/digilocker/authorize-url` | Bearer JWT | Generate DigiLocker OAuth authorization URL |
| | `GET /api/v1/digilocker/callback` | Public | OAuth callback handler |
| | `GET /api/v1/digilocker/status/:beneficiaryId` | Bearer JWT | Check beneficiary DigiLocker verification status |
| **Mock DigiLocker** | `GET /mock-digilocker/authorize` | Public | Mock DigiLocker consent page |
| | `POST /mock-digilocker/authorize-submit` | Public | Submit mock DigiLocker consent |
| | `POST /mock-digilocker/token` | Public | Exchange mock auth code for token |
| | `GET /mock-digilocker/documents` | Public | Fetch mock verified documents |

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (local instance or MongoDB Atlas URI)
- **Expo CLI / EAS CLI** and **Android Studio** or **Xcode** (required to build a native development client because `@nozbe/watermelondb` uses native SQLite bindings)

### Backend Setup

1. Navigate to the backend directory and install dependencies:
   ```bash
   cd backend
   npm install
   ```

2. Create a `.env` file inside `backend/` with the following variables:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/anganconnect
   JWT_SECRET=your_jwt_secret_here
   JWT_EXPIRES_IN=7d
   ```

3. Start the backend server:
   ```bash
   # Development (with nodemon)
   npm run dev

   # Production
   npm start
   ```
   The API will be available at `http://localhost:5000/api/v1`.

### Database Seeding & Demo Credentials

From the `backend/` directory, run the seed script to populate sample families, beneficiaries, health records, and two test worker accounts:

```bash
npm run seed
```

For a larger dataset:

```bash
npm run seed:large
```

Seeded worker credentials (`role: worker`):

| Worker Type | Name | AWC Code | Mobile | Password |
| :--- | :--- | :--- | :--- | :--- |
| Urban (*Sheri*) | Seema Sharma | `SHERI001` | `9999999991` | `test1234` |
| Rural (*Gramin*) | Sunita Devi | `GRAMIN001` | `9999999992` | `test1234` |

### Mobile App Setup

1. From the repository root, install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the project root pointing to your backend API:
   ```env
   EXPO_PUBLIC_API_URL=http://<YOUR_LOCAL_IP>:5000/api/v1
   ```
   *(Use your machine's LAN IP when testing on a physical device or Android emulator, or your deployed Railway URL.)*

3. Build and run the native development client:
   ```bash
   # Android
   npx expo run:android

   # iOS
   npx expo run:ios
   ```
   Or start the Metro bundler for an already-installed dev client:
   ```bash
   npx expo start
   ```

---

## Building with EAS

`eas.json` defines three Android build profiles pre-configured with the production API URL:

- **Development Client**: `eas build --profile development --platform android`
- **Preview APK**: `eas build --profile preview --platform android`
- **Production APK**: `eas build --profile production --platform android`
