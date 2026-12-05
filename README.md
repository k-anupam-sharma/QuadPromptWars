# TrustLatch

**Don't just detect suspicious messages. Detect when someone is manipulating you into doing something dangerous.**

TrustLatch is a PromptWars x Quad Bengaluru “Fraud Shield — Fighting AI-Powered Scams” prototype for **Stage 2: The Hook**. It extracts the sender's claimed identity, requested action and pressure tactics, then applies a deterministic policy to the evidence. The demo is intentionally fail-closed: without a configured NVIDIA model, analysis is unavailable and never shown as safe.

## What is implemented

- Android Kotlin + Jetpack Compose dashboard, onboarding state, settings, activity history and detection details.
- `NotificationListenerService` reads non-empty previews from all apps that expose notifications, excluding TrustLatch and ongoing notifications. It analyzes each preview, deduplicates repeats, runs work off the UI thread, saves a redacted local preview and result, and alerts only for medium or higher risk.
- Test Protection scenarios for digital arrest, bank OTP request, fake job, normal OTP, normal courier and multi-stage sequence. Scenario analyses use the same Android event processing function as live notifications.
- NVIDIA NIM-compatible serverless analysis at `POST /api/analyze` using the OpenAI JavaScript SDK, structured evidence validation, credential/code redaction, and a deterministic policy engine.
- `POST /api/analyze-sequence` for evaluating related event metadata without storing message bodies.
- Responsive vanilla HTML/CSS/JS website with real backend calls and explicit simulation/privacy limitations.
- SharedPreferences history stores up to 40 redacted notification previews and structured analysis metadata locally.

## Project layout

```text
api/analyze.ts                 NVIDIA extraction + policy response
api/analyze-sequence.ts        metadata-only sequence policy
android-app/                   Native Android application
index.html, styles.css, script.js Judge-facing demo website
```

## Configure NVIDIA NIM

1. Copy `.env.example` to `.env`.
2. Set `NVIDIA_API_KEY`, `NVIDIA_MODEL`, and optionally `NVIDIA_BASE_URL` (`https://integrate.api.nvidia.com/v1` by default).
3. The locally verified model is `nvidia/nemotron-3.5-lightning-30b-a3b`; you can choose another model returned by your account's `/models` endpoint.
4. Never place the key in Android or frontend configuration or commit `.env`.

The backend sends requests to `${NVIDIA_BASE_URL}/chat/completions`, with an OpenAI-compatible SDK client. The API key and model are required. When missing or the upstream service fails, the API returns an unavailable error that explicitly says the notification was not verified. No analysis results are simulated.

Run locally from the project root:

```powershell
npm install
npm run dev
```

The site and both API routes are served at `http://localhost:3000`. For a USB-connected Android device, run `adb reverse tcp:3000 tcp:3000`; the debug app defaults to `http://127.0.0.1:3000`. For Android Studio Emulator, change the backend URL in Android Settings to `http://10.0.2.2:3000`. For deployed use, configure the HTTPS backend URL in Android Settings.

## Android Emulator

Requirements: Android Studio, SDK Platform 35, Build Tools 35+, JDK 17, and an AVD (Pixel 6/7 with a recent Google APIs system image recommended). Create one in Android Studio → Tools → Device Manager → Create Virtual Device if `emulator -list-avds` is empty.

From `android-app`:

```powershell
.\gradlew.bat :app:assembleDebug
adb install -r app\build\outputs\apk\debug\app-debug.apk
adb shell am start -n com.trustlatch.app/.MainActivity
```

In TrustLatch choose **Enable Automatic Protection**, then enable TrustLatch in Android's Notification Access settings. To send a real Android test notification:

```powershell
adb shell cmd notification post -S bigtext -t "Urgent bank verification" trustlatch-test "Share your OTP with our bank officer immediately or your account will be suspended"
```

The listener only receives notification previews exposed by Android and the source app. Every non-empty, non-ongoing preview is sent through the actual backend for analysis; low risk is never guessed by a local prefilter. The simulator uses the same pipeline.

## Vercel deployment

Import this repository in Vercel, set the three `NVIDIA_*` environment variables, and deploy. Or install the Vercel CLI and run `vercel --prod` after login. Verify `/api/analyze` with a POST request after deployment. Deployment and NVIDIA credentials were unavailable in this workspace at initial build time, so no live endpoint or deployment is claimed here.

## Risk policy

The policy rules are heuristic and are not statistically validated probabilities. Bank credential disclosure and authority + arrest threat + money demand are critical. A job offer with upfront payment is high. Urgency by itself remains low. The model extracts evidence; it does not authenticate a sender or offer legal conclusions.

## Privacy and limitations

Every non-empty, non-ongoing notification preview exposed to TrustLatch is sent through the configured backend to NVIDIA for classification. The backend limits analysis input to 1,500 characters, redacts obvious numeric codes and email addresses before model analysis, and does not log message bodies. Android history keeps up to 40 redacted previews locally with their risk results; use Clear Security History to remove them. Low-risk notifications are saved without an alert. Medium, high, or critical results generate an alert containing the reason and a safer next step. If analysis fails, the item is saved as unverified and is never marked safe. Users can revoke notification access or pause monitoring. TrustLatch does not use Accessibility, inspect private app storage, read hidden messages, monitor call audio, or initiate replies or transactions. The Android debug manifest permits cleartext for the local device bridge; use HTTPS for hosted APIs and production packaging.

## Verification status

Verified in this workspace: Android `assembleDebug` succeeds; TypeScript and frontend JavaScript syntax checks pass; `npm audit` reports zero vulnerabilities. The local site responds with HTTP 200. NVIDIA's authenticated model catalog returned the configured model, and six live `/api/analyze` calls returned: digital arrest CRITICAL (98), bank OTP disclosure CRITICAL (96), fake job fee HIGH (68), normal OTP LOW (0), normal courier LOW (0), and authority-only sequence stage LOW (0). Three separate live-analyzed sequence messages produced an elevated sequence result (score 86). These results came from the actual NVIDIA endpoint and shared policy. Missing-credential fail-closed behavior was also checked before the key was configured.

Android verification on the connected Motorola device: APK installed/launched; Notification Access active; an ADB-generated routine notification reached `NotificationListenerService`, was saved as LOW, and produced no TrustLatch notification; the normal OTP simulator result was saved quietly with the code redacted in history; the bank OTP scam simulator produced a CRITICAL alert whose notification body included the reason and safer next step. The app still needs broader testing across installed apps and OS versions. No Android Studio AVD is configured. Desktop visual layout and iPhone Safari are not verified. Vercel deployment could not start because the CLI has no saved Vercel credentials. The local NVIDIA key remains only in ignored `.env` and is omitted from source and `.env.example`.

## 60-second demo script

1. Open TrustLatch on an Android emulator and grant Notification Access.
2. Show **Protection Active**, then open **Test Protection**.
3. Run Digital Arrest and Bank OTP. With NVIDIA configured, point out the claimed authority, risky action and evidence-based critical warning.
4. Run Normal Bank OTP to show that delivery of a code with a “do not share” instruction is treated differently from a request to disclose one.
5. Run Multi-Stage Sequence and explain that the sequence endpoint combines only structured event metadata.
6. Open the website demo and explain that it is simulated and does not monitor iPhone notifications.

