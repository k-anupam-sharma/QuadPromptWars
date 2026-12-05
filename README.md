# TrustLatch

**TrustLatch helps people pause when a message pressures them to share a code, send money, install an app, or act quickly.**

It is an Android scam-protection app with a small website demo. TrustLatch reads notification previews you allow Android to share, asks an AI service to identify possible scam signals, and applies clear rules to decide whether to alert you.

| Try it | Link |
| --- | --- |
| Website | [trustlatch.vercel.app](https://trustlatch.vercel.app) |
| Download Android APK | [TrustLatch preview APK](https://github.com/k-anupam-sharma/QuadPromptWars/releases/download/v1.0.0-preview/TrustLatch.apk) |
| GitHub release notes | [v1.0.0 Preview](https://github.com/k-anupam-sharma/QuadPromptWars/releases/tag/v1.0.0-preview) |

> The APK is a debug-signed preview build for testing. It is not a Play Store release.

## At a glance

- **Android app:** checks visible notification previews after you grant Notification Access.
- **AI analysis:** NVIDIA NIM extracts evidence such as claimed identity, requested action, and pressure tactics.
- **Safety rules:** TrustLatch scores that evidence with explicit rules; a score is a heuristic, not a probability.
- **Quiet for low risk:** low-risk results are saved in the app without a TrustLatch alert.
- **Alert for risk:** medium, high, and critical results show a plain-language reason and safer next step.
- **Website demo:** lets you choose sample messages and analyze them. It does not monitor your browser or phone.

## How a notification is checked

```mermaid
flowchart TD
    A[Notification arrives] --> B{Protection enabled?}
    B -- No --> X[Ignore]
    B -- Yes --> C{Own app, ongoing, empty, or repeated?}
    C -- Yes --> X
    C -- No --> D[Read visible preview]
    D --> E[Send preview to TrustLatch API]
    E --> F[Redact obvious codes and email addresses]
    F --> G[NVIDIA AI extracts scam evidence]
    G --> H[TrustLatch rules assign a risk level]
    H --> I[Save redacted preview and result on the phone]
    I --> J{Risk level}
    J -- Low --> K[Keep quietly in Activity]
    J -- Medium, High, or Critical --> L[Alert with reason and safer next step]
    E -. Analysis unavailable .-> M[Save as Unverified; never call it safe]
```

TrustLatch only sees notification text that Android and the sending app expose. It skips its own notifications, ongoing notifications, empty previews, and repeat previews seen within two minutes. It does not open private app data or hidden messages.

## How the pieces fit together

```mermaid
flowchart LR
    A[Android app] -->|POST /api/analyze| B[TrustLatch backend]
    C[Website sample demo] -->|POST /api/analyze| B
    B -->|Redacted text| D[NVIDIA NIM]
    D -->|Structured evidence| B
    B --> E[Rule-based risk result]
    E -->|Result| A
    A --> F[Local Activity history]
    A --> G[Android alert for medium or higher risk]
    A -. optional event details .-> H[POST /api/analyze-sequence]
```

The model extracts evidence; TrustLatch’s backend applies the risk rules. The optional sequence endpoint receives event details (such as identities, actions, and pressure tactics), not message bodies.

## Risk levels

| Score | Level | What TrustLatch does |
| ---: | --- | --- |
| 0–29 | Low | Saves quietly; no alert |
| 30–54 | Medium | Shows an alert |
| 55–79 | High | Shows an alert |
| 80–100 | Critical | Shows an alert |

Examples of strong signals include a claimed bank contact asking for a one-time code, an authority claim paired with an arrest threat and payment demand, or a job offer that asks for an upfront fee. Urgency alone is not treated as proof of a scam. The rules are practical safeguards, not statistically validated probabilities, and they cannot authenticate who sent a message.

## Run the website and API locally

You need Node.js and an NVIDIA API key/model available to your account.

1. Copy `.env.example` to `.env`.
2. Set `NVIDIA_API_KEY` and `NVIDIA_MODEL`. `NVIDIA_BASE_URL` is optional; it defaults to `https://integrate.api.nvidia.com/v1`.
3. Install dependencies and start the local server:

```bash
npm install
npm run dev
```

The website and API are served at [http://localhost:3000](http://localhost:3000). Keep `.env` private and never put the NVIDIA key in Android or website JavaScript. If analysis is not configured or the AI service is unavailable, TrustLatch reports that the message is **unverified** rather than saying it is safe.

### Android connection to the local server

- **USB-connected phone:** run `adb reverse tcp:3000 tcp:3000`; the debug app can use `http://127.0.0.1:3000`.
- **Android Studio emulator:** set the backend URL in TrustLatch Settings to `http://10.0.2.2:3000`.
- **Hosted backend:** use the HTTPS URL in TrustLatch Settings.

## Build and try the Android app

Requirements: Android Studio, Android SDK Platform 35, and JDK 17 for the Gradle build daemon.

From the `android-app` directory:

```powershell
.\gradlew.bat :app:assembleDebug
adb install -r app\build\outputs\apk\debug\app-debug.apk
adb shell am start -n com.trustlatch.app/.MainActivity
```

In the app, choose **Enable Automatic Protection** and enable TrustLatch in Android’s **Notification Access** settings. You can pause monitoring or revoke access at any time. The **Test Protection** page runs sample scenarios through the same backend analysis flow used for notifications.

## Deployments and API

The website and API are deployed on Vercel:

- Website: [https://trustlatch.vercel.app](https://trustlatch.vercel.app)
- `POST /api/analyze`: extracts scam evidence and returns a risk level, reasons, and recommended action.
- `POST /api/analyze-sequence`: checks whether recent event details form a concerning pattern.

The Vercel production environment uses `NVIDIA_API_KEY`, `NVIDIA_MODEL`, and optionally `NVIDIA_BASE_URL`. These are server-side settings; the key is not sent to the browser. The project was deployed from the repository with the Vercel CLI. Git pushes are not currently connected to automatic deployments.

## Privacy and limits

- Enabling Notification Access allows TrustLatch to check visible previews from apps that post notifications. Each non-empty preview is sent to the configured backend for analysis.
- Analysis is limited to the preview text; obvious 4–8 digit codes and email addresses are redacted before model analysis.
- TrustLatch stores up to 40 redacted previews and results locally on the phone. Clear the history in Settings to remove them.
- TrustLatch does not read hidden messages, inspect private app databases, use Accessibility, monitor call audio, reply to messages, or make payments.
- Scam signals can be missed or misread. Verify urgent requests independently using contact information you find yourself.
- The website’s interactive examples are sample messages, not live phone monitoring.

## Project map

```text
index.html, styles.css, script.js   Website and sample-message demo
api/analyze.ts                      AI evidence extraction and risk rules
api/analyze-sequence.ts             Related-event safety check
android-app/                        Android app and notification listener
local-server.mjs                    Local website/API development server
.env.example                        Names of the backend settings to configure
```

## Current checks

- Android debug APK builds successfully with Gradle.
- Production website responds successfully and links to the preview APK.
- Android notification tests on a connected device confirmed quiet saving for low risk and an alert for a high-risk bank-code scam.
