# Architecture

## Current branch baseline

The current release branch starts with a single-file browser app in `dist/SoundTof-Standalone.html`. This is intentional: it can run directly from local disk, without a package manager, server, CDN or account.

### Main data path

1. File API loads an image.
2. Canvas downsamples it to a sonification grid.
3. The selected mapping converts pixel features into oscillator amplitudes and frequencies.
4. A deterministic offline rendering loop produces left/right Float32 PCM arrays.
5. The same PCM arrays feed waveform display, Web Audio playback and WAV export.
6. Optional STFT analysis reads the rendered PCM and creates spectrogram/CSV/PNG outputs.

### Mapping model

The default spatial idea is X → time, Y → frequency and luminance → amplitude. RGB, contour and quantized musical variants change the feature extraction/mapping. Frequency geometry can be linear, logarithmic, Mel or an approximate Bark conversion.

### Stereo and binaural caveat

Stereo pan and orbit use simple channel weighting. The binaural option uses a deliberately simplified interaural time/level cue, not measured individualized HRTF convolution.

### Scientific boundaries

The initial repository bootstrap is not the previous multi-workspace Ω7.1 package. It does not claim to include its MLP anchor trainer, full HPSS implementation, federation of legacy editors or native Oboe DSP engine. Those features should only be merged when their actual source files are available and their tests can run in this repository.

## Android architecture

The Android module is a thin native WebView wrapper around the offline standalone asset, served by AndroidX WebViewAssetLoader on a local HTTPS origin. SAF provides user-mediated file selection, with a 32 MiB import guard. The web app remains the source of truth for the audio pipeline. This bootstrap Android wrapper is not a native Oboe implementation.