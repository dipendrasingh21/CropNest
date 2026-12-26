# CropNest Development Status

Last checked: 30 October 2026

CropNest is an active monorepo project. The Android app's UI and APK release
are not complete yet; the remaining work below must be finished and verified
before calling the app release-ready.

## Completed and checked

- The repository contains the API, mobile app, admin web app, shared packages,
  database migrations, and GitHub Actions workflow.
- Project identity is CropNest. Mobile Expo configuration resolves its icon,
  splash, and Android adaptive icon assets.
- The supplied farm image is used on the admin login page. The CropNest logo
  is used on the admin and mobile login screens.
- TypeScript checks, monorepo builds, lint, and formatting passed during the
  latest full validation. Lint reported existing warnings.
- API unit tests passed: 26 suites, 333 tests.
- Mobile tests passed: 20 suites, 185 tests.
- Admin web production build passed.
- All 14 Prisma migrations are applied to the configured local database.
- Environment files, build output, and editor configuration are excluded by
  `.gitignore`.

## Known issues and work remaining

### Admin web

- Latest admin test run: 44 passed and 9 failed out of 53. All 9 failures are
  in `apps/web-admin/src/__tests__/admin-foundation.test.tsx`.
- Failing test areas include audit summary content, dashboard error/loading
  states, user management, Super Admin actions, notifications, and order,
  payment, and transport status updates.
- Investigate each failure against the expected UI and API behavior. Do not
  treat the test failures alone as proof that a particular UI feature is
  broken.
- Re-run the complete admin test suite after fixes.

### Mobile UI and Android APK

- Mobile UI work is still in progress. Review and finish the farmer, buyer,
  storage-owner, transporter, and authentication screens on Android-sized
  displays; verify navigation, loading/empty/error states, and visual
  consistency on a device or emulator.
- A production-ready Android APK has **not** been built or installed yet.
- Expo configuration and icon/splash files are present, and
  `apps/mobile/eas.json` has an internal APK (`preview`) profile.
- Local Expo web bundling failed on Windows with Node.js 24 while creating a
  `node:sea` path. Recheck the native Android/EAS build rather than assuming
  that the web bundler result predicts the APK result.
- Before building an APK, log in to Expo, link the project with EAS, configure
  `EXPO_PUBLIC_API_BASE_URL` for the preview build, build the APK, install it
  on an Android device, and verify login and API-backed flows.
- Do not use `localhost` as the API URL in an installed APK. Use a reachable
  HTTPS API, or a computer LAN address for same-network development testing.

### Market-price sync and database

- One stale market-price sync job was marked `FAILED` after its worker lease
  expired and the local API process was stopped. No database reset or data
  deletion was performed.
- That job recorded 999 persisted records, 103 auto-created crops, 129
  auto-created varieties, and 200 auto-created mandis. These records remain
  in the database.
- Review the failed job and the large number of auto-created master records
  before manually retrying an external sync. Check duplicate/alias quality
  and rejected-record counts first.
- The sync code already normalizes names, uses an explicit crop alias map,
  tags auto-created master records as `AGMARKNET_AUTO`, and excludes
  auto-generated crop/variety prices from Smart Rate forecasting.
- The `Smart_Cold_Storage_Complete_58_Issues_and_API_Errors.pdf` mentioned
  outside the repository was not available during this check. Claims such as
  “16k+ rejected records” have not been independently verified.

## Safe local run commands

Start the API and admin web in separate PowerShell terminals from the
`CropNest` repository root:

```powershell
npm run dev:api
```

```powershell
npm run dev:web-admin
```

The admin web app is at `http://localhost:5173`; the API health endpoint is at
`http://localhost:3000/health`. Check the market-price sync configuration
before starting the API because scheduled/worker jobs may process queued
external sync work.

## Android APK build checklist

From `apps/mobile`, after configuring an API URL reachable by the phone:

```powershell
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_API_BASE_URL --value "https://YOUR-API-DOMAIN/api/v1" --visibility plaintext
npx eas-cli@latest build --platform android --profile preview
```

Replace the example URL with the real reachable API address. After EAS
finishes, install its APK on an Android device and verify the app before
sharing or releasing it. The production EAS profile creates an AAB, not an
APK.
