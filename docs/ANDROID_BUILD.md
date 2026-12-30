# Android build

## Toolchain

- JDK 17
- Android SDK Platform 35
- Android Build Tools 35.0.0
- Android Gradle Plugin 8.7.3
- Gradle 8.9
- Kotlin plugin 2.0.21

The workflow installs the SDK components and accepts licenses non-interactively.

## Build debug APK locally

From the repository root:

```bash
npm run build
node scripts/prepare-android.mjs
cd android
gradle --no-daemon --stacktrace assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`.

## GitHub Actions

Push to `main` or `release/**`, open a pull request against `main`, or manually dispatch the **CI and Android APK** workflow. It runs the standalone verification/tests, builds the Android debug APK and uploads `soundtof-debug-apk` as an artifact for 30 days.

## Android architecture

The app loads the standalone HTML through AndroidX WebViewAssetLoader at a local HTTPS origin. It disables file/content access and blocks navigation away from the local asset host. The JavaScript bridge supports image selection via Android SAF and exports via the system document picker.

Image import is limited to 32 MiB; each export is limited to 64 MiB. These limits are deliberate safeguards for the WebView bridge.

## Release signing

The `Signed Android release` workflow is manually triggered and targets the GitHub Actions `release` environment. Configure these environment secrets (or repository secrets if the environment does not define them):

- `ANDROID_KEYSTORE_BASE64`: base64 encoding of the project's genuine release keystore;
- `ANDROID_KEYSTORE_PASSWORD`;
- `ANDROID_KEY_ALIAS`;
- `ANDROID_KEY_PASSWORD`.

The workflow decodes the keystore into the ephemeral runner's temporary directory, applies restrictive file permissions, and never writes it to the checkout or artifact. Configure required reviewers and branch restrictions on the `release` environment. Release Gradle tasks fail if a value or keystore file is missing; there is no debug-signing fallback. Do not generate placeholder keys, add keystore material to Git, or print secret values. The repository owner must provision and back up the real signing key through an approved secure process before enabling this workflow.

The workflow does not publish to a store or create a GitHub Release. Dependency notices must be generated from the resolved dependency graph before redistributing a release APK.

## Device validation

Before release, test on at least one ARM64 device:
- cold start with airplane mode enabled;
- image selection via SAF;
- audio focus and interruption behavior;
- playback on speaker and headphones;
- export destination and filename;
- back navigation and process recreation;
- memory behavior with large image dimensions;
- orientation changes and Android process recreation.

An Actions build is not a substitute for physical-device testing.

Orientation changes are handled without recreating the Activity. The current app does not persist the rendered PCM or image workspace after Android kills the process; a process restart returns to the initial page. Verify and accept that limitation before distribution.
