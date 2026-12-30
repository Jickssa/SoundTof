# SoundTof

**SoundTof Ω** is an offline-first experimental image-to-sound laboratory. It maps still-image features to generated audio for creative and exploratory use.

> **Current GitHub bootstrap:** the standalone HTML is the primary application. The Android target is a native WebView host around that HTML, not a native DSP/Oboe port. The currently verified Android output is a debug APK.

## Features in this bootstrap

- Local image loading in the browser; Android image selection through the Storage Access Framework.
- Image-to-audio rendering with configurable duration, frequency limits, contrast, gamma, gain and pitch.
- Linear, logarithmic, Mel and approximate Bark frequency mappings.
- Stereo/orbit and simplified binaural cue modes.
- Playback with pause, resume, stop and seek.
- WAV export; project JSON export and import with embedded image data.
- Post-render spectrogram analysis using a radix-2 FFT, with CSV and PNG export.
- Offline standalone HTML with no runtime CDN dependency.
- Android file export through the system document picker.

## Quick start

1. Open [the standalone application](dist/SoundTof-Standalone.html) in a current browser.
2. Load an image or use the demo image.
3. Adjust the mapping and synthesis controls.
4. Generate, listen, analyze or export.

No server is required for the standalone HTML.

## Repository layout

- `dist/`: runnable standalone application.
- `docs/`: user guide, scientific notes, architecture, QA and Android instructions.
- `android/`: Android WebView host and Gradle configuration.
- `.github/workflows/`: verification and Android debug build.
- `scripts/`: asset preparation and validation.
- `tests/`: automated DSP arithmetic tests.

## Android build

The Android project uses compile/target SDK 35, min SDK 26, Java 17 and Gradle 8.9 with Android Gradle Plugin 8.7.3. GitHub Actions builds a debug APK and publishes it as a workflow artifact. The APK is a WebView shell around the standalone HTML; it does not contain a native Oboe/C++ audio engine.

A debug APK is not a Play Store release. A production release requires release signing, dependency-license review and physical-device validation. See [Android build instructions](docs/ANDROID_BUILD.md).
The repository includes a manually triggered signed-release workflow that requires a real signing keystore and passwords stored only as GitHub Actions secrets; it does not generate keys or fall back to debug signing.

## Scientific scope and limitations

The frequency mapping and binaural cues are simplified implementations. The binaural mode does not use individualized HRTFs. This bootstrap does not claim to include the former Ω7.1 native DSP engine, MLP anchor training, HPSS, multi-workspace federation or A/B image blending. Those features must be ported and independently tested before being advertised as present.

This is experimental creative/research software, not a medical device and not a validated sensory-substitution aid.

## Validation

The GitHub Actions workflow runs the Node structural checks and tests, then builds and uploads the Android debug APK. Automated checks do not replace browser compatibility, audio quality or physical-device testing.

## License

MIT for original project code. AndroidX, Kotlin and Android Gradle Plugin retain their upstream licenses; see [THIRD_PARTY_NOTICES.md].
