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

1. Keep `SoundTof-Standalone.html` and `SoundTof-DSP.js` in the same folder (the repository `dist/` folder already contains both).
2. Open [the standalone application](dist/SoundTof-Standalone.html) in a current browser.
3. Load an image or use the demo image.
3. Adjust the mapping and synthesis controls.
4. Generate, listen, analyze or export.

No server or CDN is required. Do not separate the HTML file from its DSP companion JavaScript file.

## Repository layout

- `dist/`: standalone HTML plus the required local `SoundTof-DSP.js` companion runtime.
- `docs/`: user guide, scientific notes, architecture, QA and Android instructions.
- `android/`: Android WebView host and Gradle configuration.
- `.github/workflows/`: verification and Android debug build.
- `scripts/`: asset preparation and validation.
- `tests/`: automated tests against the production DSP implementation.

## Android build

The Android project uses compile/target SDK 35, min SDK 26, Java 17 and Gradle 8.9 with Android Gradle Plugin 8.7.3. GitHub Actions builds a debug APK and publishes it as a workflow artifact. The APK is a WebView shell around the standalone HTML; it does not contain a native Oboe/C++ audio engine.

A debug APK is not a Play Store release. A production release requires release signing, dependency-license review and physical-device validation. See [Android build instructions](docs/ANDROID_BUILD.md).

## Scientific scope and limitations

The frequency mapping and binaural cues are simplified implementations. The binaural mode does not use individualized HRTFs. This bootstrap does not claim to include the former Ω7.1 native DSP engine, MLP anchor training, HPSS, multi-workspace federation or A/B image blending. Those features must be ported and independently tested before being advertised as present.

This is experimental creative/research software, not a medical device and not a validated sensory-substitution aid.

## Validation

The GitHub Actions workflow runs structural checks and DSP tests against the production module, builds the Android debug APK and provisions an API 35 emulator for WebView host instrumentation. The emulator tests cover local runtime loading and bridge exposure; they do not prove SAF provider interoperability, audio-focus behaviour, Bluetooth routing, thermal performance or physical-device stability.

## License

MIT for original project code. AndroidX, Kotlin and Android Gradle Plugin retain their upstream licenses; see [THIRD_PARTY_NOTICES.md].
