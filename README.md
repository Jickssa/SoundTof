# SoundTof

**SoundTof Ω** is an offline-first experimental image-to-sound laboratory. It explores spatial, spectral and musical mappings from still images into reproducible audio.

> Project status: experimental research software. The browser standalone is the primary immediately runnable deliverable. The Android project is a build target; the APK is produced by GitHub Actions after the workflow completes.

## Features

- Image import by file picker, drag-and-drop and clipboard paste.
- Progressive sonification with spatial sweep (X → time, Y → pitch, luminance → energy).
- Six mapping profiles: spectral fusion, vertical spectrum, RGB chromatic, contour resonator, vOICe-inspired and EyeMusic-inspired.
- Configurable frequency geometry (linear, logarithmic, Mel, ERB, Bark and hybrid) and musical quantizers.
- Image A/B blending and morphing.
- Signal controls: gain, pitch transposition, pan and synthetic spatialization.
- Audio analysis with multi-resolution STFT (256/1024/4096).
- Analysis exports: WAV, PNG energy map, CSV matrix and JSON project.
- Standalone HTML with no runtime CDN dependency.

## Quick start

1. Download `dist/SoundTof-Standalone.html` from this repository or the Actions artifact.
2. Open it in a current desktop or mobile browser.
3. Load an image and select a mapping.
4. Start generation, then play or export the result.

No server is required for the standalone HTML.

## Repository layout

- `dist/`: runnable standalone release.
- `docs/`: user guide, scientific notes, architecture and release notes.
- `android/`: Android WebView host and build configuration.
- `.github/workflows/`: verification and Android build workflow.
- `scripts/`: local build/verification helpers.

## Android build

The Android Gradle project targets API 36 / min API 26, with ARM64 and x86_64 variants. GitHub Actions provisions Java, Android SDK and NDK, runs the checks, and builds a debug APK. A release APK requires a private signing keystore configured by the repository owner; never commit signing keys.

See [Android build instructions](docs/ANDROID_BUILD.md).

## Validation and scientific scope

See [QA report](docs/QA.md), [scientific notes](docs/SCIENTIFIC_NOTES.md), [architecture](docs/ARCHITECTURE.md) and [third-party notices](THIRD_PARTY_NOTICES.md).

The vOICe and EyeMusic modes are inspired by published sensory-substitution mappings; this software is not a medical device and does not claim to reproduce the original systems. The binaural mode uses simplified ITD/ILD cues, not individualized measured HRTFs. Neural mapping is a small local MLP trained from user-supplied anchors, not a pretrained AI model.

## License

MIT for the original project code. Third-party components retain their own licenses; see [THIRD_PARTY_NOTICES.md].