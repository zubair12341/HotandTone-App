# Hot & Toned App — Android APK Build Guide

## Method 1: EAS Build (Recommended — No Android Studio needed)

EAS Build runs on Expo's cloud servers. You get a download link for the APK.

### One-time setup
```cmd
npm install -g eas-cli
eas login
eas build:configure
```

### Build Preview APK (for testing on your phone)
```cmd
cd "D:\hotandtoned app\HotandTone"
npm run build:apk
```

This will:
1. Upload your code to Expo's servers
2. Build the APK in the cloud (~10-15 minutes)
3. Give you a download link for the .apk file
4. Install directly on your Android device

### Build Production AAB (for Google Play Store)
```cmd
npm run build:prod
```

---

## Method 2: Local Build (Requires Android Studio)

If you want to build locally without EAS:

### Prerequisites
- Android Studio installed
- JDK 17 installed
- ANDROID_HOME environment variable set

### Steps
```cmd
cd "D:\hotandtoned app\HotandTone"
npx expo run:android --variant release
```

The APK will be at:
`android/app/build/outputs/apk/release/app-release.apk`

---

## Method 3: Expo Go (Current — for quick testing only)
```cmd
npx expo start --clear
```
Scan QR with Expo Go app — no build needed, but requires laptop nearby.

---

## APK Install on Android Phone

Once you have the .apk file:
1. Transfer to phone (USB, Google Drive, or WhatsApp yourself)
2. On phone: Settings → Security → Allow Unknown Sources (or Install Unknown Apps)
3. Open the .apk file to install
4. Done — the app runs standalone, no Expo Go needed!

---

## Current App Configuration

| Setting          | Value                    |
|-----------------|--------------------------|
| App Name        | Hot & Toned              |
| Package ID      | com.hotandtoned.app      |
| Version         | 1.0.0 (versionCode: 1)  |
| Min Android     | API 24 (Android 7.0+)   |
| Target Android  | API 35 (Android 15)     |
| Orientation     | Portrait only            |

---

## Important: API URL for Production

Before building, make sure your API base URL in `services/api.ts` points to your 
**live Laravel server** (not localhost):

```ts
// services/api.ts
const BASE_URL = 'https://hotandtonedpilatesstudio.com/api/v1';
//               ↑ Make sure this is your live URL, not 127.0.0.1
```

---

## Troubleshooting

**Build fails with "Unable to find expo account"**
→ Run `eas login` first

**APK installs but shows blank screen**
→ Check that BASE_URL in api.ts points to live server

**"Package not signed" error when installing**
→ Enable "Install from Unknown Sources" in Android settings

**App crashes on launch**
→ Check that all env variables / API URLs are correct
