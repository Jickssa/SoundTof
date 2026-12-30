# Changelog

## Audit corrections

- Applied playback-volume and stereo-width controls to the live audio path.
- Reused decoded Web Audio buffers for playback and stopped stale audio when replacing or clearing an image.
- Made vertical-centroid and spatial-sweep mappings distinct, used all RGB channels in RGB-weighted mode, and clarified five-level luminance quantization.
- Capped pitch-shifted partials below Nyquist and aligned the analysis label with the single-size STFT implementation.
- Restricted Android WebView resources to the local HTTPS asset origin and fixed concurrent export-state handling.
- Added a GitHub-secrets-only signed release workflow and production DSP regression tests.

## 1.0.0 — GitHub bootstrap

- Added an offline single-file image-to-sound application.
- Added six mapping presets, frequency scales, gain and pitch controls.
- Added simple stereo/orbit/synthetic binaural output modes.
- Added WAV, project JSON, STFT CSV and PNG exports.
- Added Node structural checks and unit tests.
- Added Android WebView wrapper and GitHub Actions build pipeline.
- Documented scientific scope and missing features explicitly.