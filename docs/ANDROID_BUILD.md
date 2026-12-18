# Android build

## Prerequisites (local)

- JDK 17
- Android SDK Platform 35 (workflow currently installs 35; update to 36 after confirming plugin/toolchain compatibility)
- Android Build Tools 35.0.0
- Android Gradle Plugin and Gradle wrapper as pinned in `android/build.gradle` and `android/gradle/wrapper/gradle-wrapper.properties`

## Build debug APK

```bash
cd android
./gradlew --no-daemon --stacktrace assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`.

## GitHub Actions

Push to this branch or start the **Android CI** workflow manually. It verifies the HTML and Node tests, then builds the Android debug APK and uploads it as an artifact.

## Release signing

Do not commit a keystore or passwords. A release-signing workflow must be configured by the repository owner using GitHub Actions secrets. Until then, only the debug APK is produced.

## Device validation

Test on at least one ARM64 device and verify:
- cold start with airplane mode enabled;
- image selection via SAF;
- audio focus and interruption behavior;
- playback on speaker and headphones;
- export destination and filename;
- back navigation and process recreation;
- memory behavior with large image dimensions.

An Actions build is not a substitute for physical-device testing.